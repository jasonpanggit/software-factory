import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import type { Pool, PoolClient } from "pg";
import { parseFactoryEvent, type FactoryEvent } from "./factory-events.js";

type WithoutLedgerFields<Event> = Event extends FactoryEvent
  ? Omit<Event, "id" | "streamSeq" | "ingestedAt">
  : never;

/** A normalized event before the ledger assigns its identity and sequence. */
export type NewFactoryEvent = WithoutLedgerFields<FactoryEvent>;

/** A committed event and whether its stable source identity was already seen. */
export interface AppendEventResult {
  event: FactoryEvent;
  duplicate: boolean;
}

/** A bounded replay page and its consistent project-stream high-water mark. */
export interface ProjectEventPage {
  projectId: string;
  events: FactoryEvent[];
  afterSeq: string;
  nextCursor: string;
  headSeq: string;
  hasMore: boolean;
}

/** A stable source identity was reused for different normalized event data. */
export class EventIdentityConflictError extends Error {}

/** The ledger cannot safely represent the next project sequence value. */
export class EventLedgerInvariantError extends Error {}

/** A replay cursor or page-size parameter is outside the supported range. */
export class EventLedgerCursorError extends Error {}

const maxPostgresBigint = 9_223_372_036_854_775_807n;
const maxReadPageSize = 500;

function stableContent(event: FactoryEvent): Record<string, unknown> {
  const content: Record<string, unknown> = { ...event };
  delete content.id;
  delete content.streamSeq;
  delete content.ingestedAt;
  return content;
}

function parseCursor(value: string): bigint {
  if (typeof value !== "string" || !/^(0|[1-9][0-9]{0,18})$/.test(value)) {
    throw new EventLedgerCursorError(
      "event cursor must be a non-negative decimal sequence",
    );
  }
  const sequence = BigInt(value);
  if (sequence > maxPostgresBigint) {
    throw new EventLedgerCursorError(
      "event cursor exceeds PostgreSQL bigint capacity",
    );
  }
  return sequence;
}

async function inTransaction<T>(
  pool: Pool,
  beginStatement: string,
  operation: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  let transactionOpen = false;
  try {
    await client.query(beginStatement);
    transactionOpen = true;
    const result = await operation(client);
    await client.query("COMMIT");
    transactionOpen = false;
    return result;
  } catch (error) {
    if (transactionOpen) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        throw new AggregateError(
          [error, rollbackError],
          "ledger operation and transaction rollback both failed",
        );
      }
    }
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Persist normalized events using a caller-owned PostgreSQL pool.
 *
 * The caller must authenticate producers and assign event authority before
 * calling this repository. It is not a network ingestion boundary.
 */
export class PostgresEventLedger {
  constructor(private readonly pool: Pool) {}

  /**
   * Append one event atomically, deduplicating by stable source identity.
   * Replays with changed event content fail instead of silently reusing the
   * original ledger row.
   */
  async append(input: NewFactoryEvent): Promise<AppendEventResult> {
    const candidate = parseFactoryEvent({
      ...input,
      id: "ledger-candidate",
      streamSeq: "1",
      ingestedAt: input.occurredAt,
    });
    return inTransaction(this.pool, "BEGIN", async (client) => {
      await client.query(
        `INSERT INTO factory_project_streams (project_id, last_seq)
         VALUES ($1, 0)
         ON CONFLICT (project_id) DO NOTHING`,
        [candidate.projectId],
      );
      const headResult = await client.query<{ last_seq: string }>(
        `SELECT last_seq
         FROM factory_project_streams
         WHERE project_id = $1
         FOR UPDATE`,
        [candidate.projectId],
      );
      const head = headResult.rows[0];
      if (!head) {
        throw new EventLedgerInvariantError(
          "project stream head disappeared during append",
        );
      }

      const duplicateResult = await client.query<{ event: unknown }>(
        `SELECT event
         FROM factory_events
         WHERE project_id = $1
           AND source = $2
           AND source_stream_id = $3
           AND source_event_id = $4`,
        [
          candidate.projectId,
          candidate.source,
          candidate.sourceStreamId,
          candidate.sourceEventId,
        ],
      );
      const duplicateRow = duplicateResult.rows[0];
      if (duplicateRow) {
        const existingEvent = parseFactoryEvent(duplicateRow.event);
        if (
          !isDeepStrictEqual(
            stableContent(candidate),
            stableContent(existingEvent),
          )
        ) {
          throw new EventIdentityConflictError(
            "source event identity was reused with different content",
          );
        }
        return { event: existingEvent, duplicate: true };
      }

      const nextSequence = BigInt(head.last_seq) + 1n;
      if (nextSequence > maxPostgresBigint) {
        throw new EventLedgerInvariantError(
          "project stream sequence exceeds PostgreSQL bigint capacity",
        );
      }
      const event = parseFactoryEvent({
        ...candidate,
        id: `evt-${randomUUID()}`,
        streamSeq: nextSequence.toString(),
        ingestedAt: new Date().toISOString(),
      });

      await client.query(
        `INSERT INTO factory_events (
           project_id,
           stream_seq,
           id,
           source,
           source_stream_id,
           source_event_id,
           type,
           authority,
           occurred_at,
           ingested_at,
           event
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb)`,
        [
          event.projectId,
          event.streamSeq,
          event.id,
          event.source,
          event.sourceStreamId,
          event.sourceEventId,
          event.type,
          event.authority,
          event.occurredAt,
          event.ingestedAt,
          JSON.stringify(event),
        ],
      );
      await client.query(
        `INSERT INTO factory_event_outbox (project_id, stream_seq)
         VALUES ($1, $2)`,
        [event.projectId, event.streamSeq],
      );
      await client.query(
        `UPDATE factory_project_streams
         SET last_seq = $2
         WHERE project_id = $1`,
        [event.projectId, event.streamSeq],
      );
      return { event, duplicate: false };
    });
  }

  /**
   * Read a contiguous page after a project cursor and return the head observed
   * in the same repeatable-read snapshot.
   */
  async readProjectEventsAfter(
    projectId: string,
    afterSeq: string,
    limit = 100,
  ): Promise<ProjectEventPage> {
    const cursor = parseCursor(afterSeq);
    if (
      typeof projectId !== "string" ||
      projectId.length === 0 ||
      projectId.length > 128
    ) {
      throw new EventLedgerCursorError("projectId is invalid");
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > maxReadPageSize) {
      throw new EventLedgerCursorError(
        `event page size must be between 1 and ${maxReadPageSize}`,
      );
    }

    return inTransaction(
      this.pool,
      "BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY",
      async (client) => {
        const headResult = await client.query<{ last_seq: string }>(
          `SELECT last_seq::text AS last_seq
           FROM factory_project_streams
           WHERE project_id = $1`,
          [projectId],
        );
        const head = headResult.rows[0]
          ? BigInt(headResult.rows[0].last_seq)
          : 0n;
        if (cursor > head) {
          throw new EventLedgerCursorError(
            "event cursor is beyond the project stream head",
          );
        }

        const rowsResult = await client.query<{
          stream_seq: string;
          event: unknown;
        }>(
          `SELECT stream_seq::text AS stream_seq, event
           FROM factory_events
           WHERE project_id = $1
             AND stream_seq > $2::bigint
             AND stream_seq <= $3::bigint
           ORDER BY factory_events.stream_seq
           LIMIT $4`,
          [projectId, afterSeq, head.toString(), limit],
        );
        const expectedCount = Number(
          head - cursor < BigInt(limit) ? head - cursor : BigInt(limit),
        );
        if (rowsResult.rows.length !== expectedCount) {
          throw new EventLedgerInvariantError(
            "project event replay contains a sequence gap",
          );
        }

        let expectedSequence = cursor + 1n;
        const events = rowsResult.rows.map((row) => {
          if (BigInt(row.stream_seq) !== expectedSequence) {
            throw new EventLedgerInvariantError(
              `project event replay expected sequence ${expectedSequence} but found ${row.stream_seq}`,
            );
          }
          const event = parseFactoryEvent(row.event);
          if (
            event.projectId !== projectId ||
            event.streamSeq !== row.stream_seq
          ) {
            throw new EventLedgerInvariantError(
              "stored event does not match its project sequence",
            );
          }
          expectedSequence++;
          return event;
        });
        const nextCursor = events.at(-1)?.streamSeq ?? afterSeq;
        return {
          projectId,
          events,
          afterSeq,
          nextCursor,
          headSeq: head.toString(),
          hasMore: BigInt(nextCursor) < head,
        };
      },
    );
  }
}

import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import type { Pool } from "pg";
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

/** A stable source identity was reused for different normalized event data. */
export class EventIdentityConflictError extends Error {}

/** The ledger cannot safely represent the next project sequence value. */
export class EventLedgerInvariantError extends Error {}

const maxPostgresBigint = 9_223_372_036_854_775_807n;

function stableContent(event: FactoryEvent): Record<string, unknown> {
  const content: Record<string, unknown> = { ...event };
  delete content.id;
  delete content.streamSeq;
  delete content.ingestedAt;
  return content;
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
    const client = await this.pool.connect();
    let transactionOpen = false;

    try {
      await client.query("BEGIN");
      transactionOpen = true;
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
        await client.query("COMMIT");
        transactionOpen = false;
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
      await client.query("COMMIT");
      transactionOpen = false;
      return { event, duplicate: false };
    } catch (error) {
      if (transactionOpen) {
        try {
          await client.query("ROLLBACK");
        } catch (rollbackError) {
          throw new AggregateError(
            [error, rollbackError],
            "event append and transaction rollback both failed",
          );
        }
      }
      throw error;
    } finally {
      client.release();
    }
  }
}

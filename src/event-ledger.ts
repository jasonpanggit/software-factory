import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import type { Pool, PoolClient } from "pg";
import { parseFactoryEvent, type FactoryEvent } from "./factory-events.js";
import {
  maxProjectionEvents,
  ProjectionError,
  projectRunEvents,
  type ProjectionScope,
  type RunProjection,
} from "./event-projection.js";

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

/** A run projection and the project-stream prefix used to build it. */
export interface RunProjectionSnapshot {
  projection: RunProjection;
  watermark: string;
  processedEventCount: number;
}

/** Number of outbox rows whose PostgreSQL wake-up was committed. */
export interface EventOutboxDispatchResult {
  notifiedCount: number;
}

/** A stable source identity was reused for different normalized event data. */
export class EventIdentityConflictError extends Error {}

/** The ledger cannot safely represent the next project sequence value. */
export class EventLedgerInvariantError extends Error {}

/** A replay cursor or page-size parameter is outside the supported range. */
export class EventLedgerCursorError extends Error {}

const maxPostgresBigint = 9_223_372_036_854_775_807n;
const maxReadPageSize = 500;
const maxOutboxDispatchBatchSize = 500;
/** PostgreSQL NOTIFY channel used for advisory event-ledger wake-ups. */
export const factoryEventNotificationChannel = "factory_event_committed";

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

/**
 * Persist deterministic run projections from the append-only event ledger.
 *
 * This store assumes an internal trusted caller and does not authenticate
 * producers or authorize projection access.
 */
export class PostgresRunProjectionStore {
  constructor(private readonly pool: Pool) {}

  /**
   * Rebuild one run from sequence 1 through the current project head and
   * atomically persist the projection with its project-stream watermark.
   */
  async refreshRun(scope: ProjectionScope): Promise<RunProjectionSnapshot> {
    return inTransaction(this.pool, "BEGIN", async (client) => {
      const projectResult = await client.query<{ project_id: string }>(
        `SELECT project_id
         FROM factory_project_streams
         WHERE project_id = $1`,
        [scope.projectId],
      );
      if (!projectResult.rows[0]) {
        throw new ProjectionError("project stream does not exist");
      }
      await client.query(
        `INSERT INTO factory_run_projections (
           project_id,
           run_id,
           last_seq,
           projection
         )
         VALUES ($1, $2, 0, NULL)
         ON CONFLICT (project_id, run_id) DO NOTHING`,
        [scope.projectId, scope.runId],
      );
      const watermarkResult = await client.query<{ last_seq: string }>(
        `SELECT last_seq::text AS last_seq
         FROM factory_run_projections
         WHERE project_id = $1 AND run_id = $2
         FOR UPDATE`,
        [scope.projectId, scope.runId],
      );
      const watermarkRow = watermarkResult.rows[0];
      if (!watermarkRow) {
        throw new EventLedgerInvariantError(
          "run projection watermark row is missing",
        );
      }

      const headResult = await client.query<{ last_seq: string }>(
        `SELECT last_seq::text AS last_seq
         FROM factory_project_streams
         WHERE project_id = $1`,
        [scope.projectId],
      );
      const headRow = headResult.rows[0];
      if (!headRow) {
        throw new EventLedgerInvariantError(
          "project stream disappeared during projection refresh",
        );
      }
      const head = BigInt(headRow.last_seq);
      if (head > BigInt(maxProjectionEvents)) {
        throw new ProjectionError(
          `project stream exceeds the ${maxProjectionEvents}-event projection limit`,
        );
      }
      if (BigInt(watermarkRow.last_seq) > head) {
        throw new EventLedgerInvariantError(
          "run projection watermark is beyond the project head",
        );
      }

      const rowsResult = await client.query<{
        stream_seq: string;
        event: unknown;
      }>(
        `SELECT stream_seq::text AS stream_seq, event
         FROM factory_events
         WHERE project_id = $1
           AND stream_seq <= $2::bigint
         ORDER BY factory_events.stream_seq
         LIMIT $3`,
        [scope.projectId, head.toString(), maxProjectionEvents + 1],
      );
      if (rowsResult.rows.length !== Number(head)) {
        throw new EventLedgerInvariantError(
          "project stream is incomplete at the captured head",
        );
      }
      for (let index = 0; index < rowsResult.rows.length; index++) {
        const row = rowsResult.rows[index];
        if (!row || BigInt(row.stream_seq) !== BigInt(index + 1)) {
          throw new EventLedgerInvariantError(
            "project stream is not contiguous from sequence 1",
          );
        }
      }

      const projection = projectRunEvents(
        rowsResult.rows.map(({ event }) => event),
        scope,
      );
      if (projection.lastStreamSeq !== head.toString()) {
        throw new EventLedgerInvariantError(
          "projection watermark does not match the captured project head",
        );
      }

      const updateResult = await client.query(
        `UPDATE factory_run_projections
         SET last_seq = $3,
             projection = $4::jsonb,
             updated_at = clock_timestamp()
         WHERE project_id = $1 AND run_id = $2`,
        [
          scope.projectId,
          scope.runId,
          projection.lastStreamSeq,
          JSON.stringify(projection),
        ],
      );
      if (updateResult.rowCount !== 1) {
        throw new EventLedgerInvariantError(
          "run projection row disappeared during refresh",
        );
      }
      return {
        projection,
        watermark: projection.lastStreamSeq,
        processedEventCount: rowsResult.rows.length,
      };
    });
  }
}

/**
 * Queue advisory PostgreSQL notifications from committed outbox rows.
 *
 * Notifications carry only a project ID and sequence; consumers must replay
 * the durable event ledger and must not treat a notification as the event.
 */
export class PostgresEventOutboxDispatcher {
  constructor(private readonly pool: Pool) {}

  /**
   * Notify listeners for a bounded set of pending rows and mark those rows
   * published in the same transaction. Rolled-back work remains retryable.
   */
  async dispatchPending(limit = 100): Promise<EventOutboxDispatchResult> {
    if (
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > maxOutboxDispatchBatchSize
    ) {
      throw new RangeError(
        `outbox batch size must be between 1 and ${maxOutboxDispatchBatchSize}`,
      );
    }

    return inTransaction(this.pool, "BEGIN", async (client) => {
      const pendingResult = await client.query<{
        project_id: string;
        stream_seq: string;
      }>(
        `SELECT project_id, stream_seq::text AS stream_seq
         FROM factory_event_outbox
         WHERE published_at IS NULL
         ORDER BY created_at, project_id, stream_seq
         LIMIT $1
         FOR UPDATE SKIP LOCKED`,
        [limit],
      );

      for (const row of pendingResult.rows) {
        await client.query("SELECT pg_notify($1, $2)", [
          factoryEventNotificationChannel,
          JSON.stringify({
            projectId: row.project_id,
            streamSeq: row.stream_seq,
          }),
        ]);
        const updateResult = await client.query(
          `UPDATE factory_event_outbox
           SET published_at = clock_timestamp()
           WHERE project_id = $1
             AND stream_seq = $2::bigint
             AND published_at IS NULL`,
          [row.project_id, row.stream_seq],
        );
        if (updateResult.rowCount !== 1) {
          throw new EventLedgerInvariantError(
            "outbox row changed while its notification was being committed",
          );
        }
      }

      return { notifiedCount: pendingResult.rows.length };
    });
  }
}

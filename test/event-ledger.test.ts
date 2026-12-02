import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import test from "node:test";
import { Pool } from "pg";
import {
  EventLedgerCursorError,
  EventLedgerInvariantError,
  EventIdentityConflictError,
  PostgresEventLedger,
  type NewFactoryEvent,
} from "../src/event-ledger.js";

const databaseUrl = process.env.FACTORY_TEST_DATABASE_URL;

function gapEvent(
  projectId: string,
  sourceEventId: string,
  reason = "synthetic telemetry gap",
): NewFactoryEvent {
  return {
    schemaVersion: 1,
    projectId,
    source: "workflow",
    producerId: "workflow-test",
    authority: "observation",
    sourceStreamId: "stream-test",
    sourceEventId,
    occurredAt: "2026-12-03T00:00:00.000Z",
    type: "telemetry.gap",
    data: { reason },
  };
}

test(
  "PostgreSQL ledger serializes appends, deduplicates replay, and rolls back atomically",
  { skip: databaseUrl === undefined },
  async (t) => {
    assert.ok(databaseUrl);
    const adminPool = new Pool({ connectionString: databaseUrl });
    let scopedPool: Pool | undefined;
    let schemaName: string | undefined;
    let schemaCreated = false;

    try {
      const identity = await adminPool.query<{
        database_name: string;
        server_address: string | null;
      }>(
        `SELECT current_database() AS database_name,
                host(inet_server_addr()) AS server_address`,
      );
      const database = identity.rows[0];
      assert.ok(database);
      assert.match(database.database_name, /^factory_test_[a-z0-9_]+$/);
      assert.ok(
        database.server_address === null ||
          database.server_address === "127.0.0.1" ||
          database.server_address === "::1",
        "PostgreSQL integration tests must use a loopback server",
      );

      schemaName = `ledger_test_${randomUUID().replaceAll("-", "")}`;
      await adminPool.query(`CREATE SCHEMA "${schemaName}"`);
      schemaCreated = true;
      const testPool = new Pool({
        connectionString: databaseUrl,
        options: `-c search_path=${schemaName}`,
      });
      scopedPool = testPool;
      const migration = await readFile(
        resolve(process.cwd(), "migrations/001_factory_event_ledger.sql"),
        "utf8",
      );
      await testPool.query(migration);
      const ledger = new PostgresEventLedger(testPool);

      await t.test(
        "concurrent appends have contiguous project sequences",
        async () => {
          const results = await Promise.all(
            Array.from({ length: 12 }, (_, index) =>
              ledger.append(
                gapEvent(
                  "concurrent-project",
                  `source-${index}`,
                  `gap-${index}`,
                ),
              ),
            ),
          );
          assert.ok(results.every((result) => !result.duplicate));
          assert.deepEqual(
            results
              .map(({ event }) => BigInt(event.streamSeq))
              .sort((left, right) =>
                left < right ? -1 : left > right ? 1 : 0,
              ),
            Array.from({ length: 12 }, (_, index) => BigInt(index + 1)),
          );
          const counts = await testPool.query<{
            event_count: string;
            outbox_count: string;
            last_seq: string;
          }>(
            `SELECT
             (SELECT count(*)::text FROM factory_events
              WHERE project_id = $1) AS event_count,
             (SELECT count(*)::text FROM factory_event_outbox
              WHERE project_id = $1) AS outbox_count,
             (SELECT last_seq::text FROM factory_project_streams
              WHERE project_id = $1) AS last_seq`,
            ["concurrent-project"],
          );
          assert.deepEqual(counts.rows[0], {
            event_count: "12",
            outbox_count: "12",
            last_seq: "12",
          });
        },
      );

      await t.test(
        "replay pages stay bounded and expose their snapshot head",
        async () => {
          const first = await ledger.readProjectEventsAfter(
            "concurrent-project",
            "0",
            5,
          );
          const second = await ledger.readProjectEventsAfter(
            "concurrent-project",
            first.nextCursor,
            5,
          );
          const third = await ledger.readProjectEventsAfter(
            "concurrent-project",
            second.nextCursor,
            5,
          );
          assert.deepEqual(
            [first, second, third].map((page) => ({
              afterSeq: page.afterSeq,
              nextCursor: page.nextCursor,
              headSeq: page.headSeq,
              hasMore: page.hasMore,
              count: page.events.length,
            })),
            [
              {
                afterSeq: "0",
                nextCursor: "5",
                headSeq: "12",
                hasMore: true,
                count: 5,
              },
              {
                afterSeq: "5",
                nextCursor: "10",
                headSeq: "12",
                hasMore: true,
                count: 5,
              },
              {
                afterSeq: "10",
                nextCursor: "12",
                headSeq: "12",
                hasMore: false,
                count: 2,
              },
            ],
          );
          assert.deepEqual(
            [...first.events, ...second.events, ...third.events].map(
              (event) => event.streamSeq,
            ),
            Array.from({ length: 12 }, (_, index) => String(index + 1)),
          );
        },
      );

      await t.test(
        "invalid cursors and sequence gaps fail closed",
        async () => {
          await assert.rejects(
            ledger.readProjectEventsAfter("concurrent-project", "01"),
            EventLedgerCursorError,
          );
          await assert.rejects(
            ledger.readProjectEventsAfter("concurrent-project", "13"),
            EventLedgerCursorError,
          );
          await assert.rejects(
            ledger.readProjectEventsAfter("concurrent-project", "0", 501),
            EventLedgerCursorError,
          );
          await assert.rejects(
            ledger.readProjectEventsAfter("concurrent-project", "0", 0),
            EventLedgerCursorError,
          );

          await ledger.append(gapEvent("gap-project", "only-event"));
          await testPool.query(
            `UPDATE factory_project_streams
           SET last_seq = 2
           WHERE project_id = $1`,
            ["gap-project"],
          );
          await assert.rejects(
            ledger.readProjectEventsAfter("gap-project", "0"),
            EventLedgerInvariantError,
          );
        },
      );

      await t.test(
        "committed event rows reject mutation and truncation",
        async () => {
          await assert.rejects(
            testPool.query(
              `UPDATE factory_events SET event = event
             WHERE project_id = $1`,
              ["concurrent-project"],
            ),
            /factory event rows are append-only/,
          );
          await assert.rejects(
            testPool.query(`DELETE FROM factory_events WHERE project_id = $1`, [
              "concurrent-project",
            ]),
            /factory event rows are append-only/,
          );
          await assert.rejects(
            testPool.query("TRUNCATE factory_events, factory_event_outbox"),
            /factory event rows are append-only/,
          );
        },
      );

      await t.test(
        "replays are idempotent and changed content conflicts",
        async () => {
          const original = gapEvent("dedupe-project", "stable-source-event");
          const first = await ledger.append(original);
          const replay = await ledger.append(original);
          assert.equal(first.duplicate, false);
          assert.equal(replay.duplicate, true);
          assert.equal(replay.event.id, first.event.id);
          assert.equal(replay.event.streamSeq, first.event.streamSeq);
          await assert.rejects(
            ledger.append(
              gapEvent(
                "dedupe-project",
                "stable-source-event",
                "different content",
              ),
            ),
            EventIdentityConflictError,
          );
          const counts = await testPool.query<{
            event_count: string;
            outbox_count: string;
          }>(
            `SELECT
             (SELECT count(*)::text FROM factory_events
              WHERE project_id = $1) AS event_count,
             (SELECT count(*)::text FROM factory_event_outbox
              WHERE project_id = $1) AS outbox_count`,
            ["dedupe-project"],
          );
          assert.deepEqual(counts.rows[0], {
            event_count: "1",
            outbox_count: "1",
          });
        },
      );

      await t.test(
        "event, outbox, and sequence head roll back together",
        async () => {
          await testPool.query(`
          CREATE FUNCTION reject_test_outbox() RETURNS trigger
          LANGUAGE plpgsql AS $$
          BEGIN
            RAISE EXCEPTION 'synthetic outbox failure';
          END;
          $$;
          CREATE TRIGGER reject_test_outbox
          BEFORE INSERT ON factory_event_outbox
          FOR EACH ROW EXECUTE FUNCTION reject_test_outbox();
        `);
          await assert.rejects(
            ledger.append(gapEvent("rollback-project", "rollback-event")),
            /synthetic outbox failure/,
          );
          const result = await testPool.query<{
            event_count: string;
            outbox_count: string;
            stream_count: string;
          }>(
            `SELECT
             (SELECT count(*)::text FROM factory_events
              WHERE project_id = $1) AS event_count,
             (SELECT count(*)::text FROM factory_event_outbox
              WHERE project_id = $1) AS outbox_count,
             (SELECT count(*)::text FROM factory_project_streams
              WHERE project_id = $1) AS stream_count`,
            ["rollback-project"],
          );
          assert.deepEqual(result.rows[0], {
            event_count: "0",
            outbox_count: "0",
            stream_count: "0",
          });
        },
      );
    } finally {
      await scopedPool?.end();
      if (schemaName && schemaCreated) {
        await adminPool.query(`DROP SCHEMA "${schemaName}" CASCADE`);
      }
      await adminPool.end();
    }
  },
);

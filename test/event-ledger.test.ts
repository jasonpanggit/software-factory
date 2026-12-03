import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import test from "node:test";
import { Pool, type Notification, type PoolClient } from "pg";
import {
  EventLedgerCursorError,
  EventLedgerInvariantError,
  EventIdentityConflictError,
  factoryEventNotificationChannel,
  PostgresEventLedger,
  PostgresEventOutboxDispatcher,
  PostgresRunProjectionStore,
  type NewFactoryEvent,
} from "../src/event-ledger.js";
import { ProjectionError } from "../src/event-projection.js";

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

function domainEnvelope(projectId: string, sourceEventId: string) {
  return {
    schemaVersion: 1 as const,
    projectId,
    source: "workflow",
    producerId: "workflow-test",
    authority: "domain_transition" as const,
    sourceStreamId: "workflow-stream",
    sourceEventId,
    occurredAt: "2026-12-03T00:00:00.000Z",
  };
}

function waitForNotifications(
  client: PoolClient,
  count: number,
): Promise<Notification[]> {
  return new Promise((resolve, reject) => {
    const messages: Notification[] = [];
    const onNotification = (message: Notification) => {
      messages.push(message);
      if (messages.length === count) {
        clearTimeout(timeout);
        client.off("notification", onNotification);
        resolve(messages);
      }
    };
    const timeout = setTimeout(() => {
      client.off("notification", onNotification);
      reject(
        new Error(`timed out waiting for ${count} PostgreSQL notifications`),
      );
    }, 3_000);
    client.on("notification", onNotification);
  });
}

function runCreatedEvent(projectId: string, runId: string): NewFactoryEvent {
  return {
    ...domainEnvelope(projectId, "run-created"),
    runId,
    type: "run.created",
    data: {
      objectiveDigest: "a".repeat(64),
      specDigest: "b".repeat(64),
    },
  };
}

function taskCreatedEvent(
  projectId: string,
  runId: string,
  taskId: string,
): NewFactoryEvent {
  return {
    ...domainEnvelope(projectId, "task-created"),
    runId,
    taskId,
    type: "task.created",
    data: { title: "Synthetic task", dependsOn: [] },
  };
}

function taskStartedEvent(
  projectId: string,
  runId: string,
  taskId: string,
): NewFactoryEvent {
  return {
    ...domainEnvelope(projectId, "task-started"),
    runId,
    taskId,
    attemptId: "attempt-1",
    agentId: "agent-1",
    type: "task.started",
    data: { role: "implementer" },
  };
}

function taskAwaitingVerificationEvent(
  projectId: string,
  runId: string,
  taskId: string,
): NewFactoryEvent {
  return {
    ...domainEnvelope(projectId, "task-awaiting-verification"),
    runId,
    taskId,
    attemptId: "attempt-1",
    type: "task.awaiting_verification",
    data: { candidateDigest: "c".repeat(64) },
  };
}

function taskCompletedEvent(
  projectId: string,
  runId: string,
  taskId: string,
): NewFactoryEvent {
  return {
    ...domainEnvelope(projectId, "task-completed"),
    runId,
    taskId,
    attemptId: "attempt-1",
    type: "task.completed",
    data: {
      candidateDigest: "c".repeat(64),
      verificationId: "verification-1",
    },
  };
}

function runStateChangedEvent(
  projectId: string,
  runId: string,
  state: "completed",
): NewFactoryEvent {
  return {
    ...domainEnvelope(projectId, "run-state-changed"),
    runId,
    type: "run.state.changed",
    data: { state },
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
      for (const migrationName of [
        "001_factory_event_ledger.sql",
        "002_factory_run_projections.sql",
      ]) {
        const migration = await readFile(
          resolve(process.cwd(), "migrations", migrationName),
          "utf8",
        );
        await testPool.query(migration);
      }
      const ledger = new PostgresEventLedger(testPool);
      const outboxDispatcher = new PostgresEventOutboxDispatcher(testPool);
      const projectionStore = new PostgresRunProjectionStore(testPool);

      await t.test(
        "outbox dispatch sends bounded wake-ups and leaves the ledger authoritative",
        async () => {
          await assert.rejects(outboxDispatcher.dispatchPending(0), RangeError);
          await assert.rejects(
            outboxDispatcher.dispatchPending(501),
            RangeError,
          );
          const projectId = "outbox-project";
          const listener = await testPool.connect();
          try {
            await listener.query(`LISTEN ${factoryEventNotificationChannel}`);
            for (let index = 1; index <= 3; index++) {
              await ledger.append(gapEvent(projectId, `outbox-event-${index}`));
            }

            const firstBatchNotifications = waitForNotifications(listener, 2);
            const firstBatch = await outboxDispatcher.dispatchPending(2);
            assert.equal(firstBatch.notifiedCount, 2);
            const firstMessages = await firstBatchNotifications;
            assert.deepEqual(
              firstMessages.map(({ channel, payload }) => ({
                channel,
                payload: JSON.parse(payload ?? ""),
              })),
              [
                {
                  channel: factoryEventNotificationChannel,
                  payload: { projectId, streamSeq: "1" },
                },
                {
                  channel: factoryEventNotificationChannel,
                  payload: { projectId, streamSeq: "2" },
                },
              ],
            );

            const secondBatchNotifications = waitForNotifications(listener, 1);
            const secondBatch = await outboxDispatcher.dispatchPending(2);
            assert.equal(secondBatch.notifiedCount, 1);
            const secondMessages = await secondBatchNotifications;
            assert.deepEqual(JSON.parse(secondMessages[0]?.payload ?? ""), {
              projectId,
              streamSeq: "3",
            });
            assert.equal(
              (await outboxDispatcher.dispatchPending()).notifiedCount,
              0,
            );

            const counts = await testPool.query<{
              published_count: string;
              pending_count: string;
            }>(
              `SELECT
                 count(*) FILTER (WHERE published_at IS NOT NULL)::text
                   AS published_count,
                 count(*) FILTER (WHERE published_at IS NULL)::text
                   AS pending_count
               FROM factory_event_outbox
               WHERE project_id = $1`,
              [projectId],
            );
            assert.deepEqual(counts.rows[0], {
              published_count: "3",
              pending_count: "0",
            });
          } finally {
            await listener.query(`UNLISTEN ${factoryEventNotificationChannel}`);
            listener.release();
          }
        },
      );

      await t.test(
        "outbox marker failure rolls back and leaves the row retryable",
        async () => {
          const projectId = "outbox-rollback-project";
          await ledger.append(gapEvent(projectId, "outbox-rollback-event"));
          await testPool.query(`
            CREATE FUNCTION reject_outbox_publish() RETURNS trigger
            LANGUAGE plpgsql AS $$
            BEGIN
              RAISE EXCEPTION 'synthetic outbox publish failure';
            END;
            $$;
            CREATE TRIGGER reject_outbox_publish
            BEFORE UPDATE OF published_at ON factory_event_outbox
            FOR EACH ROW EXECUTE FUNCTION reject_outbox_publish();
          `);
          try {
            await assert.rejects(
              outboxDispatcher.dispatchPending(),
              /synthetic outbox publish failure/,
            );
            const pending = await testPool.query<{ published_at: Date | null }>(
              `SELECT published_at
               FROM factory_event_outbox
               WHERE project_id = $1 AND stream_seq = 1`,
              [projectId],
            );
            assert.equal(pending.rows[0]?.published_at, null);
          } finally {
            await testPool.query(`
              DROP TRIGGER reject_outbox_publish ON factory_event_outbox;
              DROP FUNCTION reject_outbox_publish();
            `);
          }

          const listener = await testPool.connect();
          try {
            await listener.query(`LISTEN ${factoryEventNotificationChannel}`);
            const notificationPromise = waitForNotifications(listener, 1);
            const retried = await outboxDispatcher.dispatchPending();
            assert.equal(retried.notifiedCount, 1);
            const [notification] = await notificationPromise;
            assert.equal(
              notification?.channel,
              factoryEventNotificationChannel,
            );
            assert.deepEqual(JSON.parse(notification?.payload ?? ""), {
              projectId,
              streamSeq: "1",
            });
          } finally {
            await listener.query(`UNLISTEN ${factoryEventNotificationChannel}`);
            listener.release();
          }
        },
      );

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
        "run projections persist and advance their stream watermark",
        async () => {
          const projectId = "projection-project";
          const runId = "projection-run";
          await ledger.append(runCreatedEvent(projectId, runId));
          await ledger.append(taskCreatedEvent(projectId, runId, "task-1"));
          await ledger.append(taskStartedEvent(projectId, runId, "task-1"));
          await ledger.append(
            taskAwaitingVerificationEvent(projectId, runId, "task-1"),
          );
          await ledger.append(taskCompletedEvent(projectId, runId, "task-1"));

          const initial = await projectionStore.refreshRun({
            projectId,
            runId,
          });
          assert.equal(initial.watermark, "5");
          assert.equal(initial.processedEventCount, 5);
          assert.equal(initial.projection.lastStreamSeq, "5");
          assert.equal(initial.projection.tasks[0]?.state, "completed");
          const stored = await testPool.query<{
            last_seq: string;
            projection: unknown;
          }>(
            `SELECT last_seq::text AS last_seq, projection
             FROM factory_run_projections
             WHERE project_id = $1 AND run_id = $2`,
            [projectId, runId],
          );
          assert.equal(stored.rows[0]?.last_seq, "5");
          assert.deepEqual(stored.rows[0]?.projection, initial.projection);

          await ledger.append(
            runStateChangedEvent(projectId, runId, "completed"),
          );
          const refreshed = await projectionStore.refreshRun({
            projectId,
            runId,
          });
          assert.equal(refreshed.watermark, "6");
          assert.equal(refreshed.processedEventCount, 6);
          assert.equal(refreshed.projection.state, "completed");
        },
      );

      await t.test(
        "invalid lifecycle projection rolls back without advancing its watermark",
        async () => {
          const projectId = "invalid-projection-project";
          const runId = "invalid-projection-run";
          await ledger.append(runCreatedEvent(projectId, runId));
          const initial = await projectionStore.refreshRun({
            projectId,
            runId,
          });
          assert.equal(initial.watermark, "1");
          await ledger.append(
            taskStartedEvent(projectId, runId, "missing-task"),
          );

          await assert.rejects(
            projectionStore.refreshRun({ projectId, runId }),
            ProjectionError,
          );
          const stored = await testPool.query<{
            last_seq: string;
            projection: unknown;
          }>(
            `SELECT last_seq::text AS last_seq, projection
             FROM factory_run_projections
             WHERE project_id = $1 AND run_id = $2`,
            [projectId, runId],
          );
          assert.equal(stored.rows[0]?.last_seq, "1");
          assert.deepEqual(stored.rows[0]?.projection, initial.projection);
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

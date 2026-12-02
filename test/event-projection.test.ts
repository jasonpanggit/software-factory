import assert from "node:assert/strict";
import test from "node:test";
import { projectRunEvents, ProjectionError } from "../src/event-projection.js";

const digestA = "a".repeat(64);
const digestB = "b".repeat(64);

function event(
  streamSeq: number,
  type: string,
  data: unknown,
  fields: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    schemaVersion: 1,
    id: `evt-${streamSeq}`,
    projectId: "project-1",
    streamSeq: String(streamSeq),
    runId: "run-1",
    source: "workflow",
    producerId: "workflow-1",
    authority: "domain_transition",
    sourceStreamId: "run-1",
    sourceEventId: `source-${streamSeq}`,
    occurredAt: "2026-12-03T00:00:00.000Z",
    ingestedAt: "2026-12-03T00:00:00.001Z",
    type,
    data,
    ...fields,
  };
}

function successfulRunEvents(): unknown[] {
  return [
    event(1, "run.created", {
      objectiveDigest: digestA,
      specDigest: digestB,
    }),
    event(
      2,
      "task.created",
      { title: "Implement event stream", dependsOn: [] },
      { taskId: "task-1" },
    ),
    event(
      3,
      "task.created",
      { title: "Verify event stream", dependsOn: ["task-1"] },
      { taskId: "task-2" },
    ),
    event(
      4,
      "task.started",
      { role: "implementer", modelBindingId: "synthetic-model" },
      { taskId: "task-1", attemptId: "attempt-1", agentId: "agent-1" },
    ),
    event(
      5,
      "task.awaiting_verification",
      { candidateDigest: digestB },
      { taskId: "task-1", attemptId: "attempt-1" },
    ),
    event(
      6,
      "task.completed",
      { candidateDigest: digestB, verificationId: "verification-1" },
      { taskId: "task-1", attemptId: "attempt-1" },
    ),
    event(7, "run.state.changed", { state: "running" }),
  ];
}

test("projects run, dependency, attempt, and verification state in stream order", () => {
  const projection = projectRunEvents(successfulRunEvents(), {
    projectId: "project-1",
    runId: "run-1",
  });

  assert.equal(projection.state, "running");
  assert.equal(projection.lastStreamSeq, "7");
  assert.deepEqual(
    projection.tasks.map(({ id, state, dependsOn, verificationId }) => ({
      id,
      state,
      dependsOn,
      verificationId,
    })),
    [
      {
        id: "task-1",
        state: "completed",
        dependsOn: [],
        verificationId: "verification-1",
      },
      {
        id: "task-2",
        state: "planned",
        dependsOn: ["task-1"],
        verificationId: undefined,
      },
    ],
  );
});

test("advances the project cursor across unrelated runs and surfaces telemetry gaps", () => {
  const projectWideGap = event(3, "telemetry.gap", {
    reason: "source history unavailable",
  });
  delete projectWideGap.runId;
  projectWideGap.authority = "observation";
  const events = [
    ...successfulRunEvents().slice(0, 1),
    event(
      2,
      "run.created",
      { objectiveDigest: digestA, specDigest: digestB },
      { runId: "run-2" },
    ),
    projectWideGap,
    ...successfulRunEvents()
      .slice(1)
      .map((value, index) => {
        const parsed = value as Record<string, unknown>;
        return {
          ...parsed,
          streamSeq: String(index + 4),
          id: `evt-${index + 4}`,
          sourceEventId: `source-${index + 4}`,
        };
      }),
  ];
  const projection = projectRunEvents(events, {
    projectId: "project-1",
    runId: "run-1",
  });

  assert.equal(projection.lastStreamSeq, "9");
  assert.deepEqual(projection.telemetryGaps, [
    {
      streamSeq: "3",
      source: "workflow",
      reason: "source history unavailable",
    },
  ]);
});

test("fails closed on missing, reordered, cross-project, or absent target-run events", () => {
  const gap = successfulRunEvents();
  gap[2] = { ...(gap[2] as Record<string, unknown>), streamSeq: "4" };
  assert.throws(
    () => projectRunEvents(gap, { projectId: "project-1", runId: "run-1" }),
    ProjectionError,
  );

  assert.throws(
    () =>
      projectRunEvents(successfulRunEvents(), {
        projectId: "another-project",
        runId: "run-1",
      }),
    ProjectionError,
  );
  assert.throws(
    () => projectRunEvents([], { projectId: "project-1", runId: "run-1" }),
    ProjectionError,
  );
  assert.throws(
    () =>
      projectRunEvents(successfulRunEvents(), {
        projectId: "project-1",
        runId: "missing-run",
      }),
    ProjectionError,
  );
});

test("rejects completion without matching verification evidence", () => {
  const events = successfulRunEvents();
  const completed = events[5] as Record<string, unknown>;
  events[5] = {
    ...completed,
    data: { candidateDigest: digestA, verificationId: "verification-1" },
  };
  assert.throws(
    () => projectRunEvents(events, { projectId: "project-1", runId: "run-1" }),
    ProjectionError,
  );
});

test("allows a failed task to retry with a new attempt identity", () => {
  const events = [
    event(1, "run.created", { objectiveDigest: digestA, specDigest: digestB }),
    event(
      2,
      "task.created",
      { title: "Implement feature", dependsOn: [] },
      { taskId: "task-1" },
    ),
    event(
      3,
      "task.started",
      { role: "implementer" },
      { taskId: "task-1", attemptId: "attempt-1", agentId: "agent-1" },
    ),
    event(
      4,
      "task.failed",
      { failureCode: "transient-error" },
      { taskId: "task-1", attemptId: "attempt-1" },
    ),
    event(
      5,
      "task.started",
      { role: "implementer" },
      { taskId: "task-1", attemptId: "attempt-2", agentId: "agent-1" },
    ),
    event(
      6,
      "task.awaiting_verification",
      { candidateDigest: digestB },
      { taskId: "task-1", attemptId: "attempt-2" },
    ),
  ];
  const projection = projectRunEvents(events, {
    projectId: "project-1",
    runId: "run-1",
  });
  assert.equal(projection.tasks[0]?.state, "awaiting_verification");
  assert.equal(projection.tasks[0]?.attemptId, "attempt-2");
});

test("rejects task lifecycle violations and cyclic or dangling dependencies", () => {
  const startedBeforeCreate = successfulRunEvents()
    .slice(0, 1)
    .concat([
      event(
        2,
        "task.started",
        { role: "implementer" },
        { taskId: "task-1", attemptId: "attempt-1", agentId: "agent-1" },
      ),
    ]);
  assert.throws(
    () =>
      projectRunEvents(startedBeforeCreate, {
        projectId: "project-1",
        runId: "run-1",
      }),
    ProjectionError,
  );

  const cyclic = [
    event(1, "run.created", { objectiveDigest: digestA, specDigest: digestB }),
    event(
      2,
      "task.created",
      { title: "Task A", dependsOn: ["task-b"] },
      { taskId: "task-a" },
    ),
    event(
      3,
      "task.created",
      { title: "Task B", dependsOn: ["task-a"] },
      { taskId: "task-b" },
    ),
  ];
  assert.throws(
    () => projectRunEvents(cyclic, { projectId: "project-1", runId: "run-1" }),
    ProjectionError,
  );

  const dangling = [
    event(1, "run.created", { objectiveDigest: digestA, specDigest: digestB }),
    event(
      2,
      "task.created",
      { title: "Task A", dependsOn: ["missing-task"] },
      { taskId: "task-a" },
    ),
  ];
  assert.throws(
    () =>
      projectRunEvents(dangling, { projectId: "project-1", runId: "run-1" }),
    ProjectionError,
  );
});

test("rejects duplicate event identities and over-limit project streams", () => {
  const duplicateId = successfulRunEvents();
  duplicateId[1] = {
    ...(duplicateId[1] as Record<string, unknown>),
    id: "evt-1",
  };
  assert.throws(
    () =>
      projectRunEvents(duplicateId, {
        projectId: "project-1",
        runId: "run-1",
      }),
    ProjectionError,
  );

  assert.throws(
    () =>
      projectRunEvents(new Array(10_001).fill(null), {
        projectId: "project-1",
        runId: "run-1",
      }),
    ProjectionError,
  );
});

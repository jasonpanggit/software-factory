import assert from "node:assert/strict";
import test from "node:test";
import {
  EventFormatError,
  parseFactoryEvent,
  type FactoryEvent,
} from "../src/factory-events.js";

const digest = "a".repeat(64);

function taskCompletedEvent(): FactoryEvent {
  return {
    schemaVersion: 1,
    id: "evt-1",
    projectId: "proj-1",
    streamSeq: "42",
    runId: "run-1",
    taskId: "task-1",
    attemptId: "attempt-1",
    source: "workflow",
    producerId: "workflow-1",
    authority: "domain_transition",
    sourceStreamId: "run-1",
    sourceEventId: "task-1-completed",
    occurredAt: "2026-12-02T15:00:00.000Z",
    ingestedAt: "2026-12-02T15:00:00.025Z",
    type: "task.completed",
    data: { candidateDigest: digest, verificationId: "verification-1" },
  };
}

test("parses a supported task completion without losing its correlation data", () => {
  const input = taskCompletedEvent();
  const parsed = parseFactoryEvent(input);
  assert.deepEqual(parsed, input);
});

test("rejects state transitions whose authority is only observational", () => {
  const input = taskCompletedEvent();
  const untrusted = { ...input, authority: "observation" };
  assert.throws(() => parseFactoryEvent(untrusted), EventFormatError);

  const gap = {
    ...input,
    type: "telemetry.gap",
    authority: "domain_transition",
    data: { reason: "source history unavailable" },
  };
  assert.throws(() => parseFactoryEvent(gap), EventFormatError);
});

test("rejects unsupported schema versions and unknown event types", () => {
  assert.throws(
    () => parseFactoryEvent({ ...taskCompletedEvent(), schemaVersion: 2 }),
    EventFormatError,
  );
  assert.throws(
    () => parseFactoryEvent({ ...taskCompletedEvent(), type: "task.retry" }),
    EventFormatError,
  );
});

test("rejects unknown fields without echoing their contents", () => {
  const withPrompt = {
    ...taskCompletedEvent(),
    data: {
      candidateDigest: digest,
      verificationId: "verification-1",
      prompt: "synthetic prompt",
    },
  };
  assert.throws(
    () => parseFactoryEvent(withPrompt),
    (error: unknown) =>
      error instanceof EventFormatError &&
      !error.message.includes("synthetic prompt"),
  );

  const withToken = { ...taskCompletedEvent(), accessToken: "secret" };
  assert.throws(
    () => parseFactoryEvent(withToken),
    (error: unknown) =>
      error instanceof EventFormatError && !error.message.includes("secret"),
  );
});

test("requires valid cursor, timestamps, digests, and task-attempt context", () => {
  assert.throws(
    () => parseFactoryEvent({ ...taskCompletedEvent(), streamSeq: "01" }),
    EventFormatError,
  );
  assert.throws(
    () =>
      parseFactoryEvent({
        ...taskCompletedEvent(),
        occurredAt: "2026-12-02T15:00:00-08:00",
      }),
    EventFormatError,
  );
  assert.throws(
    () =>
      parseFactoryEvent({
        ...taskCompletedEvent(),
        occurredAt: "2026-02-31T15:00:00.000Z",
      }),
    EventFormatError,
  );
  assert.throws(
    () =>
      parseFactoryEvent({
        ...taskCompletedEvent(),
        data: {
          candidateDigest: "not-a-digest",
          verificationId: "verification-1",
        },
      }),
    EventFormatError,
  );
  const missingAttempt = { ...taskCompletedEvent() };
  delete missingAttempt.attemptId;
  assert.throws(() => parseFactoryEvent(missingAttempt), EventFormatError);
});

test("validates task dependencies and bounded text fields", () => {
  const event = {
    ...taskCompletedEvent(),
    type: "task.created",
    data: {
      title: "Implement event contract",
      dependsOn: ["task-a", "task-a"],
    },
  };
  assert.throws(() => parseFactoryEvent(event), EventFormatError);

  const tooLongReason = {
    ...taskCompletedEvent(),
    type: "run.state.changed",
    data: { state: "blocked", reason: "x".repeat(201) },
  };
  assert.throws(() => parseFactoryEvent(tooLongReason), EventFormatError);
});

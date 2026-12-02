import {
  parseFactoryEvent,
  type FactoryEvent,
  type RunState,
} from "./factory-events.js";

/** Project and run identifiers used to scope a read-only event projection. */
export interface ProjectionScope {
  projectId: string;
  runId: string;
}

/** Lifecycle state shown for a task in the initial dashboard projection. */
export type ProjectedTaskState =
  "planned" | "running" | "awaiting_verification" | "completed" | "failed";

/** Current task state and the evidence references available from its events. */
export interface TaskProjection {
  id: string;
  title: string;
  dependsOn: string[];
  state: ProjectedTaskState;
  attemptId?: string;
  agentId?: string;
  role?: string;
  candidateDigest?: string;
  verificationId?: string;
  failureCode?: string;
}

/** An explicit telemetry gap surfaced in the projected project stream. */
export interface ProjectedTelemetryGap {
  streamSeq: string;
  source: string;
  reason: string;
}

/** Read model for one run derived from a complete, contiguous project stream. */
export interface RunProjection {
  projectId: string;
  runId: string;
  state: "created" | RunState;
  objectiveDigest: string;
  specDigest: string;
  lastStreamSeq: string;
  tasks: TaskProjection[];
  telemetryGaps: ProjectedTelemetryGap[];
}

/** Event order, scope, or lifecycle invariants are invalid for projection. */
export class ProjectionError extends Error {}

type MutableTaskProjection = TaskProjection;

const identifierPattern = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
/** Maximum event count accepted by the initial full-stream projector. */
export const maxProjectionEvents = 10_000;

function assertScope(scope: ProjectionScope): void {
  if (
    typeof scope !== "object" ||
    scope === null ||
    typeof scope.projectId !== "string" ||
    !identifierPattern.test(scope.projectId) ||
    typeof scope.runId !== "string" ||
    !identifierPattern.test(scope.runId)
  ) {
    throw new ProjectionError(
      "projection scope must include projectId and runId",
    );
  }
}

function requiredId(value: string | undefined, field: string): string {
  if (value === undefined) {
    throw new ProjectionError(`event requires ${field}`);
  }
  return value;
}

function eventRunId(event: FactoryEvent): string | undefined {
  return "runId" in event ? event.runId : undefined;
}

function requireRunCreated(
  projection: RunProjection | undefined,
): asserts projection is RunProjection {
  if (!projection) {
    throw new ProjectionError("run event appeared before run.created");
  }
}

function requireTask(
  tasks: Map<string, MutableTaskProjection>,
  taskId: string,
): MutableTaskProjection {
  const task = tasks.get(taskId);
  if (!task)
    throw new ProjectionError("task event appeared before task.created");
  return task;
}

function assertDependencies(tasks: Map<string, MutableTaskProjection>): void {
  const remainingDependencies = new Map<string, number>();
  const dependents = new Map<string, string[]>();

  for (const task of tasks.values()) {
    remainingDependencies.set(task.id, task.dependsOn.length);
    for (const dependencyId of task.dependsOn) {
      if (!tasks.has(dependencyId)) {
        throw new ProjectionError("task dependency does not exist");
      }
      const currentDependents = dependents.get(dependencyId) ?? [];
      currentDependents.push(task.id);
      dependents.set(dependencyId, currentDependents);
    }
  }

  const ready = [...remainingDependencies]
    .filter(([, count]) => count === 0)
    .map(([taskId]) => taskId);
  let processed = 0;
  for (let index = 0; index < ready.length; index++) {
    const completedTaskId = ready[index];
    if (completedTaskId === undefined) continue;
    processed++;
    for (const dependentId of dependents.get(completedTaskId) ?? []) {
      const next = (remainingDependencies.get(dependentId) ?? 0) - 1;
      remainingDependencies.set(dependentId, next);
      if (next === 0) ready.push(dependentId);
    }
  }
  if (processed !== tasks.size) {
    throw new ProjectionError("task dependencies contain a cycle");
  }
}

function applyRunEvent(
  event: Exclude<FactoryEvent, { type: "telemetry.gap" }>,
  projection: RunProjection | undefined,
  tasks: Map<string, MutableTaskProjection>,
): RunProjection | undefined {
  switch (event.type) {
    case "run.created":
      if (projection) throw new ProjectionError("run.created was repeated");
      if (event.authority !== "domain_transition") {
        throw new ProjectionError("run creation is not authoritative");
      }
      return {
        projectId: event.projectId,
        runId: requiredId(event.runId, "runId"),
        state: "created",
        objectiveDigest: event.data.objectiveDigest,
        specDigest: event.data.specDigest,
        lastStreamSeq: event.streamSeq,
        tasks: [],
        telemetryGaps: [],
      };
    case "run.state.changed": {
      requireRunCreated(projection);
      projection.state = event.data.state;
      return projection;
    }
    case "task.created": {
      requireRunCreated(projection);
      const taskId = requiredId(event.taskId, "taskId");
      if (tasks.has(taskId)) {
        throw new ProjectionError("task.created was repeated");
      }
      tasks.set(taskId, {
        id: taskId,
        title: event.data.title,
        dependsOn: [...event.data.dependsOn],
        state: "planned",
      });
      return projection;
    }
    case "task.started": {
      requireRunCreated(projection);
      const task = requireTask(tasks, requiredId(event.taskId, "taskId"));
      const attemptId = requiredId(event.attemptId, "attemptId");
      const agentId = requiredId(event.agentId, "agentId");
      if (task.state !== "planned" && task.state !== "failed") {
        throw new ProjectionError(
          "task.started is invalid for the current task state",
        );
      }
      if (task.attemptId === attemptId) {
        throw new ProjectionError("task retry must use a new attemptId");
      }
      task.state = "running";
      task.attemptId = attemptId;
      task.agentId = agentId;
      task.role = event.data.role;
      delete task.candidateDigest;
      delete task.verificationId;
      delete task.failureCode;
      return projection;
    }
    case "task.awaiting_verification": {
      requireRunCreated(projection);
      const task = requireTask(tasks, requiredId(event.taskId, "taskId"));
      const attemptId = requiredId(event.attemptId, "attemptId");
      if (task.state !== "running" || task.attemptId !== attemptId) {
        throw new ProjectionError(
          "verification event does not match the running task attempt",
        );
      }
      task.state = "awaiting_verification";
      task.candidateDigest = event.data.candidateDigest;
      return projection;
    }
    case "task.completed": {
      requireRunCreated(projection);
      const task = requireTask(tasks, requiredId(event.taskId, "taskId"));
      const attemptId = requiredId(event.attemptId, "attemptId");
      if (
        task.state !== "awaiting_verification" ||
        task.attemptId !== attemptId ||
        task.candidateDigest !== event.data.candidateDigest
      ) {
        throw new ProjectionError(
          "completion does not match the verified candidate and attempt",
        );
      }
      task.state = "completed";
      task.verificationId = event.data.verificationId;
      return projection;
    }
    case "task.failed": {
      requireRunCreated(projection);
      const task = requireTask(tasks, requiredId(event.taskId, "taskId"));
      const attemptId = requiredId(event.attemptId, "attemptId");
      if (
        (task.state !== "running" && task.state !== "awaiting_verification") ||
        task.attemptId !== attemptId
      ) {
        throw new ProjectionError(
          "failure event does not match an active task attempt",
        );
      }
      task.state = "failed";
      task.failureCode = event.data.failureCode;
      return projection;
    }
  }
}

/**
 * Replay a complete, contiguous project event stream into one run read model.
 * The caller must authenticate event producers and verify authority before
 * using this structural projection for workflow decisions or quality gates.
 */
export function projectRunEvents(
  values: readonly unknown[],
  scope: ProjectionScope,
): RunProjection {
  assertScope(scope);
  if (!Array.isArray(values)) {
    throw new ProjectionError("project event stream must be an array");
  }
  if (values.length > maxProjectionEvents) {
    throw new ProjectionError(
      "project event stream exceeds the projection limit",
    );
  }
  let expectedSeq = 1n;
  let lastStreamSeq: string | undefined;
  let projection: RunProjection | undefined;
  const tasks = new Map<string, MutableTaskProjection>();
  const telemetryGaps: ProjectedTelemetryGap[] = [];
  const eventIds = new Set<string>();

  for (const value of values) {
    const event = parseFactoryEvent(value);
    if (event.projectId !== scope.projectId) {
      throw new ProjectionError("event belongs to a different project");
    }
    if (BigInt(event.streamSeq) !== expectedSeq) {
      throw new ProjectionError(
        "project event stream is not contiguous from sequence 1",
      );
    }
    if (eventIds.has(event.id)) {
      throw new ProjectionError(
        "project event stream contains a duplicate event id",
      );
    }
    eventIds.add(event.id);
    expectedSeq += 1n;
    lastStreamSeq = event.streamSeq;

    if (event.type === "telemetry.gap") {
      if (event.runId === undefined || event.runId === scope.runId) {
        telemetryGaps.push({
          streamSeq: event.streamSeq,
          source: event.source,
          reason: event.data.reason,
        });
      }
      continue;
    }
    if (eventRunId(event) !== scope.runId) continue;

    projection = applyRunEvent(event, projection, tasks);
    if (projection) projection.lastStreamSeq = event.streamSeq;
  }

  requireRunCreated(projection);
  assertDependencies(tasks);
  projection.tasks = [...tasks.values()].map((task) => ({ ...task }));
  projection.telemetryGaps = telemetryGaps;
  projection.lastStreamSeq = requiredId(lastStreamSeq, "streamSeq");
  return projection;
}

/** Authority assigned by the authenticated factory event-ingestion service. */
export type EventAuthority = "observation" | "receipt" | "domain_transition";

/** Run states represented by the initial dashboard event contract. */
export type RunState =
  | "queued"
  | "running"
  | "waiting_for_input"
  | "waiting_for_approval"
  | "paused"
  | "recovering"
  | "blocked"
  | "completed"
  | "failed"
  | "cancelled";

interface EventEnvelope {
  schemaVersion: 1;
  id: string;
  projectId: string;
  streamSeq: string;
  runId?: string;
  taskId?: string;
  attemptId?: string;
  agentId?: string;
  source: string;
  producerId: string;
  authority: EventAuthority;
  sourceStreamId: string;
  sourceEventId: string;
  occurredAt: string;
  ingestedAt: string;
  traceId?: string;
  spanId?: string;
  causationId?: string;
  correlationId?: string;
}

type DomainEvent<T extends string, D> = EventEnvelope & {
  type: T;
  authority: "domain_transition";
  data: D;
};

/** Supported normalized events for the initial supervised dashboard slice. */
export type FactoryEvent =
  | DomainEvent<"run.created", { objectiveDigest: string; specDigest: string }>
  | DomainEvent<"run.state.changed", { state: RunState; reason?: string }>
  | DomainEvent<"task.created", { title: string; dependsOn: string[] }>
  | DomainEvent<"task.started", { role: string; modelBindingId?: string }>
  | DomainEvent<"task.awaiting_verification", { candidateDigest: string }>
  | DomainEvent<
      "task.completed",
      { candidateDigest: string; verificationId: string }
    >
  | DomainEvent<"task.failed", { failureCode: string }>
  | (EventEnvelope & {
      type: "telemetry.gap";
      authority: "observation";
      data: { reason: string };
    });

/** A serialized event is structurally invalid or outside the supported schema. */
export class EventFormatError extends Error {}

const identifierPattern = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const sequencePattern = /^[1-9][0-9]{0,29}$/;
const digestPattern = /^[a-f0-9]{64}$/i;
const timestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
const runStates = new Set<RunState>([
  "queued",
  "running",
  "waiting_for_input",
  "waiting_for_approval",
  "paused",
  "recovering",
  "blocked",
  "completed",
  "failed",
  "cancelled",
]);

function object(value: unknown, location: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new EventFormatError(`${location} must be an object`);
  }
  return value as Record<string, unknown>;
}

function exactKeys(
  value: Record<string, unknown>,
  required: readonly string[],
  optional: readonly string[],
  location: string,
): void {
  const allowed = new Set([...required, ...optional]);
  if (
    required.some((key) => !Object.hasOwn(value, key)) ||
    Object.keys(value).some((key) => !allowed.has(key))
  ) {
    throw new EventFormatError(`${location} has missing or unexpected fields`);
  }
}

function identifier(value: unknown, location: string): string {
  if (typeof value !== "string" || !identifierPattern.test(value)) {
    throw new EventFormatError(`${location} must be an opaque identifier`);
  }
  return value;
}

function shortText(
  value: unknown,
  location: string,
  maxLength: number,
): string {
  if (
    typeof value !== "string" ||
    value.trim().length === 0 ||
    value.length > maxLength
  ) {
    throw new EventFormatError(`${location} must be non-empty bounded text`);
  }
  return value;
}

function digest(value: unknown, location: string): string {
  if (typeof value !== "string" || !digestPattern.test(value)) {
    throw new EventFormatError(`${location} must be a SHA-256 digest`);
  }
  return value.toLowerCase();
}

function timestamp(value: unknown, location: string): string {
  if (typeof value !== "string" || !timestampPattern.test(value)) {
    throw new EventFormatError(`${location} must be a UTC timestamp`);
  }
  const parsed = new Date(value);
  const canonical = value.includes(".")
    ? value.replace(
        /\.(\d{1,3})Z$/,
        (_, fraction: string) => `.${fraction.padEnd(3, "0")}Z`,
      )
    : value.replace(/Z$/, ".000Z");
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString() !== canonical) {
    throw new EventFormatError(`${location} must be a valid UTC timestamp`);
  }
  return value;
}

function runState(value: unknown): RunState {
  if (typeof value !== "string" || !runStates.has(value as RunState)) {
    throw new EventFormatError("data.state is unsupported");
  }
  return value as RunState;
}

function requireContext(
  envelope: EventEnvelope,
  fields: readonly (keyof EventEnvelope)[],
): void {
  for (const field of fields) {
    if (envelope[field] === undefined) {
      throw new EventFormatError(`event requires ${field}`);
    }
  }
}

function parseEnvelope(value: unknown): EventEnvelope & {
  type: string;
  data: unknown;
} {
  const input = object(value, "event");
  exactKeys(
    input,
    [
      "schemaVersion",
      "id",
      "projectId",
      "streamSeq",
      "source",
      "producerId",
      "authority",
      "sourceStreamId",
      "sourceEventId",
      "occurredAt",
      "ingestedAt",
      "type",
      "data",
    ],
    [
      "runId",
      "taskId",
      "attemptId",
      "agentId",
      "traceId",
      "spanId",
      "causationId",
      "correlationId",
    ],
    "event",
  );
  if (input.schemaVersion !== 1) {
    throw new EventFormatError("event.schemaVersion is unsupported");
  }
  if (
    typeof input.streamSeq !== "string" ||
    !sequencePattern.test(input.streamSeq)
  ) {
    throw new EventFormatError("event.streamSeq must be a positive decimal");
  }
  if (
    input.authority !== "observation" &&
    input.authority !== "receipt" &&
    input.authority !== "domain_transition"
  ) {
    throw new EventFormatError("event.authority is unsupported");
  }

  const envelope: EventEnvelope = {
    schemaVersion: 1,
    id: identifier(input.id, "event.id"),
    projectId: identifier(input.projectId, "event.projectId"),
    streamSeq: input.streamSeq,
    source: identifier(input.source, "event.source"),
    producerId: identifier(input.producerId, "event.producerId"),
    authority: input.authority,
    sourceStreamId: identifier(input.sourceStreamId, "event.sourceStreamId"),
    sourceEventId: identifier(input.sourceEventId, "event.sourceEventId"),
    occurredAt: timestamp(input.occurredAt, "event.occurredAt"),
    ingestedAt: timestamp(input.ingestedAt, "event.ingestedAt"),
    ...(input.runId === undefined
      ? {}
      : { runId: identifier(input.runId, "event.runId") }),
    ...(input.taskId === undefined
      ? {}
      : { taskId: identifier(input.taskId, "event.taskId") }),
    ...(input.attemptId === undefined
      ? {}
      : { attemptId: identifier(input.attemptId, "event.attemptId") }),
    ...(input.agentId === undefined
      ? {}
      : { agentId: identifier(input.agentId, "event.agentId") }),
    ...(input.traceId === undefined
      ? {}
      : { traceId: identifier(input.traceId, "event.traceId") }),
    ...(input.spanId === undefined
      ? {}
      : { spanId: identifier(input.spanId, "event.spanId") }),
    ...(input.causationId === undefined
      ? {}
      : { causationId: identifier(input.causationId, "event.causationId") }),
    ...(input.correlationId === undefined
      ? {}
      : {
          correlationId: identifier(input.correlationId, "event.correlationId"),
        }),
  };
  return {
    ...envelope,
    type: identifier(input.type, "event.type"),
    data: input.data,
  };
}

/**
 * Validate a persisted normalized event against the initial event contract.
 * This checks structure only; ingestion must authenticate producers and assign
 * authority before an event can influence workflow state or verification.
 */
export function parseFactoryEvent(value: unknown): FactoryEvent {
  const event = parseEnvelope(value);
  const data = object(event.data, "event.data");
  switch (event.type) {
    case "run.created": {
      exactKeys(data, ["objectiveDigest", "specDigest"], [], "event.data");
      requireContext(event, ["runId"]);
      if (event.authority !== "domain_transition") {
        throw new EventFormatError("run.created requires domain_transition");
      }
      return {
        ...event,
        type: "run.created",
        authority: "domain_transition",
        data: {
          objectiveDigest: digest(data.objectiveDigest, "data.objectiveDigest"),
          specDigest: digest(data.specDigest, "data.specDigest"),
        },
      };
    }
    case "run.state.changed": {
      exactKeys(data, ["state"], ["reason"], "event.data");
      requireContext(event, ["runId"]);
      if (event.authority !== "domain_transition") {
        throw new EventFormatError(
          "run.state.changed requires domain_transition",
        );
      }
      return {
        ...event,
        type: "run.state.changed",
        authority: "domain_transition",
        data: {
          state: runState(data.state),
          ...(data.reason === undefined
            ? {}
            : { reason: shortText(data.reason, "data.reason", 200) }),
        },
      };
    }
    case "task.created": {
      exactKeys(data, ["title", "dependsOn"], [], "event.data");
      requireContext(event, ["runId", "taskId"]);
      if (!Array.isArray(data.dependsOn) || data.dependsOn.length > 100) {
        throw new EventFormatError("data.dependsOn must be a bounded array");
      }
      const dependsOn = data.dependsOn.map((item, index) =>
        identifier(item, `data.dependsOn[${index}]`),
      );
      if (new Set(dependsOn).size !== dependsOn.length) {
        throw new EventFormatError("data.dependsOn must be unique");
      }
      if (event.authority !== "domain_transition") {
        throw new EventFormatError("task.created requires domain_transition");
      }
      return {
        ...event,
        type: "task.created",
        authority: "domain_transition",
        data: {
          title: shortText(data.title, "data.title", 160),
          dependsOn,
        },
      };
    }
    case "task.started": {
      exactKeys(data, ["role"], ["modelBindingId"], "event.data");
      requireContext(event, ["runId", "taskId", "attemptId", "agentId"]);
      if (event.authority !== "domain_transition") {
        throw new EventFormatError("task.started requires domain_transition");
      }
      return {
        ...event,
        type: "task.started",
        authority: "domain_transition",
        data: {
          role: identifier(data.role, "data.role"),
          ...(data.modelBindingId === undefined
            ? {}
            : {
                modelBindingId: identifier(
                  data.modelBindingId,
                  "data.modelBindingId",
                ),
              }),
        },
      };
    }
    case "task.awaiting_verification": {
      exactKeys(data, ["candidateDigest"], [], "event.data");
      requireContext(event, ["runId", "taskId", "attemptId"]);
      if (event.authority !== "domain_transition") {
        throw new EventFormatError(
          "task.awaiting_verification requires domain_transition",
        );
      }
      return {
        ...event,
        type: "task.awaiting_verification",
        authority: "domain_transition",
        data: {
          candidateDigest: digest(data.candidateDigest, "data.candidateDigest"),
        },
      };
    }
    case "task.completed": {
      exactKeys(data, ["candidateDigest", "verificationId"], [], "event.data");
      requireContext(event, ["runId", "taskId", "attemptId"]);
      if (event.authority !== "domain_transition") {
        throw new EventFormatError("task.completed requires domain_transition");
      }
      return {
        ...event,
        type: "task.completed",
        authority: "domain_transition",
        data: {
          candidateDigest: digest(data.candidateDigest, "data.candidateDigest"),
          verificationId: identifier(
            data.verificationId,
            "data.verificationId",
          ),
        },
      };
    }
    case "task.failed": {
      exactKeys(data, ["failureCode"], [], "event.data");
      requireContext(event, ["runId", "taskId", "attemptId"]);
      if (event.authority !== "domain_transition") {
        throw new EventFormatError("task.failed requires domain_transition");
      }
      return {
        ...event,
        type: "task.failed",
        authority: "domain_transition",
        data: {
          failureCode: identifier(data.failureCode, "data.failureCode"),
        },
      };
    }
    case "telemetry.gap": {
      exactKeys(data, ["reason"], [], "event.data");
      if (event.authority !== "observation") {
        throw new EventFormatError("telemetry.gap requires observation");
      }
      return {
        ...event,
        type: "telemetry.gap",
        authority: "observation",
        data: { reason: shortText(data.reason, "data.reason", 200) },
      };
    }
    default:
      throw new EventFormatError("event.type is unsupported");
  }
}

/** A sanitized record of one physical upstream request on a single monotonic clock. */
export interface RequestObservation {
  id: string;
  project: string;
  round: number;
  startNs: string;
  endNs: string | null;
  outcome: "success" | "error" | "unknown";
}

/** Untrusted observations for one baseline and ten two-project rounds. */
export interface OverlapEvidence {
  clock: string;
  projects: [string, string];
  requests: RequestObservation[];
}

/** The overlap finding only; this does not authorize or enable parallel model calls. */
export interface OverlapReport {
  status: "overlap_observed" | "inconclusive";
  physicalRequests: number;
  overlappingRounds: number;
  reasons: string[];
  authorization: "not_evaluated";
  isolation: "not_evaluated";
  usageReconciliation: "not_evaluated";
}

/** Indicates that the input does not match the sanitized evidence schema. */
export class EvidenceFormatError extends Error {}

function objectWithKeys(
  value: unknown,
  keys: readonly string[],
  location: string,
): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new EvidenceFormatError(`${location} must be an object`);
  }
  const object = value as Record<string, unknown>;
  const actual = Object.keys(object);
  if (
    actual.length !== keys.length ||
    keys.some((key) => !Object.hasOwn(object, key))
  ) {
    throw new EvidenceFormatError(
      `${location} has missing or unexpected fields`,
    );
  }
  return object;
}

function identifier(value: unknown, location: string): string {
  if (typeof value !== "string" || !/^[A-Za-z0-9._:-]{1,128}$/.test(value)) {
    throw new EvidenceFormatError(`${location} must be an opaque identifier`);
  }
  return value;
}

function timestamp(value: unknown, location: string): string {
  if (typeof value !== "string" || !/^(0|[1-9][0-9]{0,29})$/.test(value)) {
    throw new EvidenceFormatError(
      `${location} must be a nonnegative integer nanosecond string`,
    );
  }
  return value;
}

/**
 * Validate and parse untrusted, sanitized physical-request observations.
 * The parser never verifies the provenance or completeness of the observations.
 */
export function parseOverlapEvidence(value: unknown): OverlapEvidence {
  const root = objectWithKeys(
    value,
    ["clock", "projects", "requests"],
    "input",
  );
  const clock = identifier(root.clock, "clock");
  if (!Array.isArray(root.projects) || root.projects.length !== 2) {
    throw new EvidenceFormatError(
      "projects must contain exactly two identifiers",
    );
  }
  const projects: [string, string] = [
    identifier(root.projects[0], "projects[0]"),
    identifier(root.projects[1], "projects[1]"),
  ];
  if (projects[0] === projects[1]) {
    throw new EvidenceFormatError("projects must be distinct");
  }
  if (!Array.isArray(root.requests)) {
    throw new EvidenceFormatError("requests must be an array");
  }

  const requests = root.requests.map(
    (value: unknown, index: number): RequestObservation => {
      const location = `requests[${index}]`;
      const request = objectWithKeys(
        value,
        ["id", "project", "round", "startNs", "endNs", "outcome"],
        location,
      );
      if (
        typeof request.round !== "number" ||
        !Number.isInteger(request.round) ||
        request.round < 0 ||
        request.round > 10
      ) {
        throw new EvidenceFormatError(
          `${location}.round must be an integer from 0 to 10`,
        );
      }
      if (
        request.outcome !== "success" &&
        request.outcome !== "error" &&
        request.outcome !== "unknown"
      ) {
        throw new EvidenceFormatError(`${location}.outcome is invalid`);
      }
      const startNs = timestamp(request.startNs, `${location}.startNs`);
      const endNs =
        request.endNs === null
          ? null
          : timestamp(request.endNs, `${location}.endNs`);
      if (endNs === null && request.outcome !== "unknown") {
        throw new EvidenceFormatError(
          `${location} needs an end time for a known outcome`,
        );
      }
      if (endNs !== null && BigInt(endNs) <= BigInt(startNs)) {
        throw new EvidenceFormatError(`${location} must end after it starts`);
      }
      return {
        id: identifier(request.id, `${location}.id`),
        project: identifier(request.project, `${location}.project`),
        round: request.round,
        startNs,
        endNs,
        outcome: request.outcome,
      };
    },
  );
  return { clock, projects, requests };
}

/**
 * Assess interval overlap in supplied observations, without making network calls.
 * A positive finding is not an entitlement, safety, capacity, or production-go decision.
 */
export function analyzeOverlapEvidence(
  evidence: OverlapEvidence,
): OverlapReport {
  const reasons = new Set<string>();
  const { requests, projects } = evidence;
  if (requests.length !== 21) reasons.add("unexpected_request_count");
  if (new Set(requests.map((request) => request.id)).size !== requests.length) {
    reasons.add("duplicate_request_id");
  }
  if (requests.some((request) => !projects.includes(request.project))) {
    reasons.add("unexpected_project");
  }
  if (requests.some((request) => request.outcome !== "success")) {
    reasons.add("unsuccessful_or_unknown_outcome");
  }

  const baseline = requests.filter((request) => request.round === 0);
  if (baseline.length !== 1) reasons.add("invalid_baseline");

  let overlappingRounds = 0;
  let previousEnd: bigint | null =
    baseline.length === 1 &&
    baseline[0]?.endNs !== null &&
    baseline[0]?.endNs !== undefined
      ? BigInt(baseline[0].endNs)
      : null;
  for (let round = 1; round <= 10; round++) {
    const pair = requests.filter((request) => request.round === round);
    if (pair.length !== 2) {
      reasons.add(`round_${round}_invalid_request_count`);
      previousEnd = null;
      continue;
    }
    const [first, second] = pair;
    if (!first || !second) throw new Error("Unreachable invalid pair");
    if (
      new Set(pair.map((request) => request.project)).size !== 2 ||
      pair.some((request) => !projects.includes(request.project))
    ) {
      reasons.add(`round_${round}_invalid_projects`);
    }
    const firstStart = BigInt(first.startNs);
    const secondStart = BigInt(second.startNs);
    if (
      previousEnd !== null &&
      (firstStart < previousEnd || secondStart < previousEnd)
    ) {
      reasons.add(`round_${round}_out_of_sequence`);
    }
    if (first.endNs === null || second.endNs === null) {
      reasons.add(`round_${round}_missing_end`);
      previousEnd = null;
      continue;
    }
    const firstEnd = BigInt(first.endNs);
    const secondEnd = BigInt(second.endNs);
    if (firstStart < secondEnd && secondStart < firstEnd) {
      overlappingRounds++;
    } else {
      reasons.add(`round_${round}_not_overlapping`);
    }
    previousEnd = firstEnd > secondEnd ? firstEnd : secondEnd;
  }

  return {
    status: reasons.size === 0 ? "overlap_observed" : "inconclusive",
    physicalRequests: requests.length,
    overlappingRounds,
    reasons: [...reasons],
    authorization: "not_evaluated",
    isolation: "not_evaluated",
    usageReconciliation: "not_evaluated",
  };
}

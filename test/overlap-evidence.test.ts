import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  analyzeOverlapEvidence,
  EvidenceFormatError,
  parseOverlapEvidence,
  type OverlapEvidence,
} from "../src/overlap-evidence.js";

function fixture(): OverlapEvidence {
  const requests: OverlapEvidence["requests"] = [
    {
      id: "baseline",
      project: "a",
      round: 0,
      startNs: "0",
      endNs: "10",
      outcome: "success",
    },
  ];
  for (let round = 1; round <= 10; round++) {
    const start = BigInt(round) * 100n + 900719925474099200n;
    requests.push(
      {
        id: `a-${round}`,
        project: "a",
        round,
        startNs: String(start),
        endNs: String(start + 40n),
        outcome: "success",
      },
      {
        id: `b-${round}`,
        project: "b",
        round,
        startNs: String(start + 10n),
        endNs: String(start + 30n),
        outcome: "success",
      },
    );
  }
  return { clock: "gateway-clock", projects: ["a", "b"], requests };
}

function report(value: unknown) {
  return analyzeOverlapEvidence(parseOverlapEvidence(value));
}

test("observes exactly ten sequential overlapping physical request pairs", () => {
  const result = report(fixture());
  assert.deepEqual(result, {
    status: "overlap_observed",
    physicalRequests: 21,
    overlappingRounds: 10,
    reasons: [],
    authorization: "not_evaluated",
    isolation: "not_evaluated",
    usageReconciliation: "not_evaluated",
  });
});

test("touching intervals do not overlap and rounds cannot overlap each other", () => {
  const evidence = fixture();
  const first = evidence.requests[1]!;
  const second = evidence.requests[2]!;
  second.startNs = first.endNs!;
  second.endNs = String(BigInt(second.startNs) + 10n);
  const third = evidence.requests[3]!;
  third.startNs = String(BigInt(second.endNs) - 1n);
  const result = report(evidence);
  assert.equal(result.status, "inconclusive");
  assert.ok(result.reasons.includes("round_1_not_overlapping"));
  assert.ok(result.reasons.includes("round_2_out_of_sequence"));
});

test("incomplete or unexpected physical requests and duplicate IDs cannot pass", () => {
  const missing = fixture();
  missing.requests.pop();
  assert.ok(report(missing).reasons.includes("round_10_invalid_request_count"));
  assert.equal(report(missing).status, "inconclusive");

  const extra = fixture();
  extra.requests.push({ ...extra.requests[1]!, id: "extra" });
  assert.ok(report(extra).reasons.includes("unexpected_request_count"));
  assert.equal(report(extra).status, "inconclusive");

  const duplicate = fixture();
  duplicate.requests[2]!.id = duplicate.requests[1]!.id;
  assert.ok(report(duplicate).reasons.includes("duplicate_request_id"));
  assert.equal(report(duplicate).status, "inconclusive");
});

test("the baseline precedes the rounds and each pair contains both projects", () => {
  const lateBaseline = fixture();
  lateBaseline.requests[0]!.endNs = lateBaseline.requests[1]!.startNs;
  assert.ok(
    report(lateBaseline).reasons.includes("round_1_out_of_sequence") === false,
  );
  lateBaseline.requests[0]!.endNs = String(
    BigInt(lateBaseline.requests[1]!.startNs) + 1n,
  );
  assert.ok(report(lateBaseline).reasons.includes("round_1_out_of_sequence"));
  assert.equal(report(lateBaseline).status, "inconclusive");

  const sameProject = fixture();
  sameProject.requests[2]!.project = sameProject.requests[1]!.project;
  assert.ok(report(sameProject).reasons.includes("round_1_invalid_projects"));
  assert.equal(report(sameProject).status, "inconclusive");
});

test("failed, unknown, and cross-project records cannot establish overlap", () => {
  const evidence = fixture();
  evidence.requests[0]!.outcome = "error";
  evidence.requests[1]!.outcome = "unknown";
  evidence.requests[1]!.endNs = null;
  evidence.requests[2]!.project = "other-project";
  const result = report(evidence);
  assert.equal(result.status, "inconclusive");
  assert.ok(result.reasons.includes("unsuccessful_or_unknown_outcome"));
  assert.ok(result.reasons.includes("round_1_missing_end"));
  assert.ok(result.reasons.includes("unexpected_project"));
  assert.ok(result.reasons.includes("round_1_invalid_projects"));
});

test("rejects malformed, secret-bearing, and imprecise input without echoing its contents", () => {
  assert.throws(
    () => parseOverlapEvidence({ ...fixture(), token: "secret" }),
    EvidenceFormatError,
  );
  const malformed = fixture();
  malformed.requests[0]!.startNs = "1.5";
  assert.throws(() => parseOverlapEvidence(malformed), EvidenceFormatError);
  const backwards = fixture();
  backwards.requests[0]!.endNs = backwards.requests[0]!.startNs;
  assert.throws(() => parseOverlapEvidence(backwards), EvidenceFormatError);
});

test("CLI reports results and fails closed on malformed or inconclusive evidence", () => {
  const cli = fileURLToPath(new URL("../src/overlap-cli.js", import.meta.url));
  const run = (input: string) =>
    spawnSync(process.execPath, [cli], { input, encoding: "utf8" });
  const success = run(JSON.stringify(fixture()));
  assert.equal(success.status, 0);
  assert.equal(JSON.parse(success.stdout).status, "overlap_observed");
  assert.ok(!success.stdout.includes("baseline"));

  const incomplete = fixture();
  incomplete.requests.pop();
  assert.equal(run(JSON.stringify(incomplete)).status, 1);
  const invalid = run('{"token":"private-value"}');
  assert.equal(invalid.status, 2);
  assert.ok(!invalid.stderr.includes("private-value"));
});

# Agent roles and skill system

Status: proposed contracts and initial catalog, not installed or evaluated skills.

## 1. Distinguish the moving parts

| Concept | Meaning | Example |
|---|---|---|
| Workflow | Deterministic lifecycle and policy | Plan -> implement -> verify -> review -> deliver |
| Methodology | Reviewed Spec Kit-compatible artifact and stage conventions shared by both project types | Pinned constitution -> specify -> plan -> tasks |
| Agent role | A bounded invocation with objective and tool scope | Implementer |
| Skill | Versioned instructions, schemas, references, and evaluation cases | `implement-change@1.0.0` |
| Tool | A typed capability enforced outside the model | `sandbox.apply_patch` |
| Project pack | Stack/toolchain/test conventions | `typescript-web@1.0.0` |
| Model profile | Policy resolving to an approved endpoint/model binding | `balanced-code` |

A prompt file does not enforce security, a role does not need a permanent process, and a skill cannot grant itself new permissions. The software-development harness is still to be selected and can execute different roles in separate contexts for user projects or an explicitly admitted factory meta-project; not every role should run for every request. Hermes is reserved for the separate factory-improvement meta-agent and is not the default runtime for these roles.

Load factory-approved `SKILL.md` content through the selected product-agent adapter, with factory-owned manifests for policy/evaluation metadata; prove the actual pinned-version injection/mediation mechanism before use. Define a separate Hermes resource/skill profile for factory-improvement work. Portable skill content and factory policy must not depend on either harness's mutable home directory or automatically discovered repository instructions. Do not invent vendor SDK fields for the factory manifest.

Follow the [Agent Skills format specification](https://agentskills.io/specification) for portable package metadata. Its optional/experimental tool declarations do not replace factory authorization.

## 2. Initial agent roles

| Role | Owns | Allowed capabilities | Completion evidence |
|---|---|---|---|
| Intake analyst | Clarify goal, constraints, risk and acceptance | Read spec/issues, ask scoped questions, publish spec | Acceptance manifest and unresolved assumptions |
| Repository analyst | Map existing behavior and baseline | Read/search code, approved discovery/build tasks | Revision-bound repo map and baseline checks |
| Architect/planner | Choose design and produce task DAG | Read artifacts/code, publish plans | Schema-valid acyclic plan with test obligations |
| Implementer | Make one scoped change | Read/search, patch, approved sandbox commands/tests | Patch/commit, changed files, self-check receipts |
| Verifier | Investigate acceptance and regression evidence | Read candidate and request independently pinned, approved checks; analyze reports | Evidence references at candidate SHA; deterministic controller owns verdict and receipts |
| Reviewer | Challenge correctness and maintainability | Read spec/diff/check artifacts; no code mutation | Findings linked to locations/criteria, or explicit no-findings result |
| Repairer | Resolve specified failed assertions/findings | Same mutation scope as implementer, smaller objective | Fix plus proof the original failure is addressed |
| Integrator | Reconcile task outputs and final tree | Brokered integration branch operations, approved checks | Final commit and verification matrix |
| Delivery writer | Explain exactly what is ready | Read evidence; propose PR metadata and docs | PR/evidence bundle request, not merge authority |
| Operator/release controller | Record human decisions and execute permitted deterministic control actions | Human-authenticated approval broker; no v1 merge or production execution | Audited action receipt |
| Factory-improvement analyst/proposer (Hermes meta-agent) | Ingest governed software-agent telemetry to diagnose improvement opportunities and bugs; propose changes to any software-development agent profile, factory code, skills, or strategy | Read only policy-filtered, sanitized diagnostic views and approved evidence; write quarantined records/staged meta-project candidates; request bounded experiments | Trace/receipt-linked diagnosis, reproducible case where feasible, diff and counterexamples; no user-project implementation, active-profile mutation, promotion, or grader access |

The operator/release controller is a control-plane responsibility, not another LLM agent. The Hermes factory-improvement agent is a distinct meta-agent, not one of the software-development roles. It may prepare revisions for any development role's versioned prompt/profile, while a separately admitted meta-project may use those development roles to implement a future factory or agent version. Only independent evaluation and human promotion can activate it. A model cannot authorize its own merge, spend increase, skill installation, or production access.

For each user request or admitted meta-project change, the durable workflow hands an approved, immutable specification to the software-development roles in lifecycle order: intake/clarification and Spec Kit-compatible specification, planning/decomposition and tasks, consistency analysis, implementation, independent verification/review, bounded repair, integration/reverification, then delivery preparation. Role execution is scheduled by the workflow controller; no single prompt, methodology command or Hermes session owns the SDLC. Every handoff carries the methodology/constitution pins, spec and acceptance-manifest digests, project/base, current role-profile pins and applicable plan/task revisions. Unresolved blocking requirements return to the user through the UI rather than being guessed.

Separate verifier/reviewer context from the implementer. This reduces one failure mode but is not a correctness guarantee: tests and policies remain essential. The non-model verifier controller selects authoritative assertions, executes the checks, and writes hard-gate decisions outside candidate-writable storage; no role can override its verdict.

## 3. Skill package format

Proposed factory layout:

```text
skills/
  implement-change/
    SKILL.md
    factory.skill.json
    schemas/
      input.schema.json
      output.schema.json
    references/
      patch-and-test-policy.md
    evals/
      cases.jsonl
      expected-outcomes.json
```

`SKILL.md` uses compatible name/description metadata and concise procedural guidance. Load supporting references only when needed. The factory manifest is validated before runtime loading and is not executed as code.

Example **factory-owned** manifest:

```json
{
  "schemaVersion": 1,
  "name": "implement-change",
  "version": "1.0.0",
  "description": "Implement one approved task in an isolated workspace.",
  "inputSchema": "schemas/input.schema.json",
  "outputSchema": "schemas/output.schema.json",
  "requiredTools": [
    "repository.read",
    "repository.search",
    "sandbox.apply_patch",
    "project.verify",
    "artifact.publish"
  ],
  "projectPacks": ["typescript-web", "typescript-api", "typescript-cli"],
  "modelProfile": "balanced-code",
  "writeScope": "task-declared-paths",
  "networkPolicy": "project-pack-approved",
  "completionGate": "patch-and-check-receipts",
  "evaluations": "evals/cases.jsonl"
}
```

The registry additionally stores content SHA-256, source URL/commit, author/license metadata, runtime compatibility, evaluation result, and operator approval. Hash the whole file manifest, not just `SKILL.md`. Version numbers alone do not prove content identity.

Tools are admitted by the intersection of operator policy, project policy, role scope, task scope, and runtime capability. A manifest can request capabilities; it cannot grant them.

Skills must not depend on process-local state or their own prose as the sole recovery record. On restart, the factory restores the pinned skill and validated inputs, reconciles checkpoint/effect receipts, and either resumes a proven-safe session or creates a new attempt from a [verified handoff](autonomous-operation.md#verified-fresh-session-handoff). A retried skill cannot authorize an effect merely because an earlier model invocation requested it; the broker and current policy remain authoritative.

## 4. Common input/output contracts

All skills receive:

- Project/run/task/attempt identities and invocation schema version.
- The original objective plus approved acceptance criteria and explicit exclusions.
- Base/candidate commit or specification digest.
- Pinned methodology profile, constitution and applicable spec/plan/task/acceptance-artifact manifest digests, including trust and provenance.
- Input artifact references with content hashes, provenance, and trust classification.
- Model-disclosure policy version and permitted data classes for this hosted inference session; tools must not bypass the policy through returned output.
- Exact file/component scope and project-pack version.
- Available custom tools, model profile, deadline, and remaining repair/spend envelope.
- Prior failed assertions or findings for repair tasks.

All skill outputs contain:

```typescript
interface SkillResult {
  schemaVersion: 1;
  outcome: "completed" | "blocked" | "failed";
  deliverable: "complete" | "partial" | "none";
  summary: string;
  artifacts: ArtifactRef[];
  evidence: EvidenceRef[];
  unresolved: UnresolvedItem[];
}
```

Specialized schemas refine this base. A plan returns tasks/dependencies, a review returns typed findings, and implementation returns patch/tree references. `completed` means the invocation produced its contracted output; it does not mark the entire run successful.

Outputs are schema-validated and checked against actual tool receipts. Invalid output gets at most one bounded format-correction request when safe; persistent invalidity fails the invocation visibly. Do not scrape a freeform "done" sentence to update state.

`deliverable` describes the contracted success output, not whether the diagnostic report itself was produced. Require `complete` for `completed` and `partial` or `none` for `blocked`/`failed`. A deadline, cancellation, exhausted attempt/usage budget, lost runtime, or invalid output may prevent a skill result entirely; the factory, not the model, records the attempt's actual disposition and reason. Preserve only independently published, scoped, integrity-checked partial artifacts and receipts, labeling them incomplete in the UI and handoff. Such artifacts cannot satisfy a task dependency, required assertion, approval, or delivery gate; a later authorized retry or repair may inspect them as untrusted context without resetting cumulative budgets. An uncertain writer or external effect must be reconciled or blocked before any continuation.

An evidence reference identifies artifact hash, commit/tree, check/tool invocation, and relevant assertion/location. An unresolved item has a reason, severity, owner/action, and whether it blocks delivery.

## 5. Initial skill catalog

### Core lifecycle

| ID / skill | Inputs -> outputs | Key behavior / acceptance |
|---|---|---|
| SK-01 `intake-spec` | Idea/issue -> Spec Kit-compatible scoped specification | Extract observable requirements; ask only blocking questions; record assumptions and source links |
| SK-02 `repo-discovery` | Base SHA -> repo map and baseline | Find real build/test commands and conventions without executing unknown host scripts |
| SK-03 `acceptance-design` | Specification -> proposed criterion/check manifest | Freeze source provenance; required assertions must be operator-supplied/reviewed or produced by an approved deterministic pack transformation of explicit machine-checkable criteria |
| SK-04 `architecture-design` | Spec + repo map -> Spec Kit-compatible plan/design | Minimal justified change; contracts, failure modes, migration and compatibility |
| SK-05 `task-decomposition` | Approved design -> Spec Kit-compatible tasks and proposed DAG | Tasks bounded by scope/evidence; no cycles or hidden prerequisites; deterministic validation controls dispatch |
| SK-06 `project-scaffold` | Greenfield spec + approved pack -> initial tree | Use reviewed template/toolchain; prove build/start/check; no guessed credentials |
| SK-07 `implement-change` | Task -> patch/commit + evidence | Surgical changes; follow repo style; public APIs documented; no policy bypass |
| SK-08 `test-authoring` | Criteria + patch -> focused test changes | For reproducible bug fixes, retain an independently observed failing baseline; valid new checks need not all fail on the base |
| SK-09 `verification` | Candidate SHA + approved manifest/harness -> test/check report | Run pinned required checks against candidate; preserve baseline/new failures and unknown/skipped cases |
| SK-10 `code-review` | Diff + spec + checks -> findings | Prioritize real correctness defects; cite code and expected/actual behavior |
| SK-11 `targeted-repair` | Failed assertions/findings -> corrected candidate | Fix cause; bounded attempts; re-run original failure and affected checks |
| SK-12 `branch-integration` | Approved task commits -> integrated tree | Detect conflicts and changed base; final-tree verification required |
| SK-13 `documentation` | Accepted change/evidence -> docs | Update directly relevant usage/API/migration docs without unsupported claims |
| SK-14 `pr-delivery` | Final tree + evidence -> PR proposal/bundle | Explain acceptance/checks/limitations; no merge or deployment capability |

### Quality, operations, and expansion

| ID / skill | Initial phase | Purpose / boundaries |
|---|---|---|
| SK-15 `dependency-risk-review` | Phase 4 | Interpret approved dependency/license/secret scanner reports; deterministic scanner is not an LLM |
| SK-16 `browser-validation` | Phase 6 | Check real web flows with Playwright, screenshots, accessibility; isolate preview origin/network |
| SK-17 `database-migration-review` | Phase 7 | Review migration plan, compatibility, rollback/forward fix; never run production migrations |
| SK-18 `performance-investigation` | Phase 7 | Measure a defined workload and compare baseline; no unmeasured optimization claims |
| SK-19 `release-plan` | Phase 7 | Produce rollout/rollback/checklist proposal only; human-authorized future execution |
| SK-20 `incident-triage` | Phase 7 | Interpret factory run failures/telemetry and propose bounded recovery; cannot modify control policy |
| SK-21 `outcome-reflection` | Phase 4 | Approved objective/check receipts -> observed facts versus hypotheses with source/contradicting evidence; no self-rating as verdict |
| SK-22 `learning-proposal` | Phase 6 | Scoped experience cluster -> evidence-backed meta-project request and optional staged skill/prompt/strategy delta; no live skill edit, holdout answer, policy/grader mutation or self-promotion |
| SK-23 `methodology-analysis` | Phase 3 | Pinned spec/plan/tasks/criteria -> typed consistency and convergence findings with provenance; deterministic checks and independent review remain authoritative |

Phase 7 entries are deferred expansions, not required for the initial PR-ready release. Specialized security review must be scoped, authorized, and treated as an additional assurance layer; generic agent review does not certify security.

## 6. Project packs: making "generic" practical

Each pack contains deterministic stack detection, supported toolchain versions, sandbox image digest, named commands, artifact parsers, template references, authorized criterion-to-assertion transformations, and acceptance capabilities. It also declares its approved lockfile/integrity-verified dependency artifact broker and offline installation procedure. Project packs may invoke reviewed scaffolding tools, but cannot fetch and execute arbitrary user-supplied scripts on the host; lifecycle scripts are disabled by default and any specifically reviewed exception remains inside the egress-denied sandbox.

| Pack | First supported targets | Checks and artifacts |
|---|---|---|
| TypeScript web | React/Vite; approved framework variants later | Strict typecheck, lint, unit tests, production build, Playwright flows |
| TypeScript API | Node API service | Typecheck, lint, unit/integration tests, API contract checks |
| TypeScript CLI | Node command-line utility | Typecheck, unit tests, exit/stdout/stderr contract tests |
| Python API | Approved ASGI API template/existing layout | Formatting/lint/type checks configured by pack, unit/API tests, dependency lock validation |
| Python CLI | Packaged Python CLI | Unit tests, installability, CLI arguments/exit behavior |

Existing repositories may have nonstandard commands. Discovery proposes an execution manifest; the factory validates its location, resource/network requirements, and policy before first execution. Unknown stacks do not silently inherit Node commands.

Do not install every language runtime on the control plane. Select immutable execution images by pack and version; build/test output includes image/toolchain identity.

## 7. Example end-to-end handoff

Request: "Add rate limiting to this API and return a clear error when the limit is exceeded."

1. Intake records scope, tenant/key behavior, response semantics, and unanswered policy choices.
2. Repo discovery finds middleware/test patterns at a pinned SHA.
3. Acceptance design defines allowed requests, first rejected request, reset behavior, isolation between keys, and regression cases.
4. Planner creates the Spec Kit-compatible plan and tasks with explicit dependencies; consistency checks and independent plan review precede dispatch.
5. Implementer changes only the relevant middleware/config/tests; tool broker enforces scope.
6. Verifier executes the approved manifest against the candidate tree, including a deterministic clock or controlled time source where needed.
7. Reviewer checks bypass paths, concurrency semantics, compatibility, and acceptance evidence.
8. Repairer handles real findings within the attempt budget.
9. Integrator runs final checks; delivery creates the PR/evidence bundle.
10. Human reviews and merges through an explicit action; no skill has merge authority.

The model must not invent the rate-limit policy if multiple business interpretations matter. A scoped clarification is a valid autonomous outcome, not a system failure.

## 8. Skill selection and context discipline

Select skills from validated task metadata and project pack, not by exposing the entire catalog in every prompt. Keep role contexts short and supply only relevant artifacts/code. Use deterministic retrieval before adding an LLM summarization call.

Factory scheduling owns concurrency for both agent systems. Disable untracked built-in subagents, cron/scheduled jobs, listeners, automatic context-file injection and progressive discovery initially; enumerate all such paths in each pinned runtime, including Hermes for the meta-agent. If nested delegation is added later, every child inherits or narrows capabilities, shares the real account-wide budget, receives a trace identity, and registers a lease. A child runtime's local turn budget is not a global budget.

Initially all model profiles resolve through the trusted broker and proposed Pi direct Copilot provider, independently of the chosen agent harness. Models are swappable through validated bindings; skills refer to capabilities/profiles, not hardcoded vendor IDs. No skill adds a private provider client, embedding provider, credential, or hidden model request.

## 9. Installation and version policy

1. An operator proposes a skill package from an identified source/commit.
2. Validate schema, license, manifest hashes, paths/symlinks, size limits, and tool declarations.
3. Review prompt/reference content for privilege escalation and data-exfiltration instructions.
4. Evaluate on fixtures before enabling.
5. Approve an immutable digest and publish it to the local registry.
6. Pin that digest in each run; preserve the old version for recovery.

A repository's `.github/skills` or similar files may be useful context but are not automatically trusted factory skills. Runtime installation by a model is disabled. Upgrading a skill cannot modify an in-flight run without an explicit migration decision and audit record.

## 10. Evaluation and promotion gates

Plan to assemble 30 small, replayable factory tasks: 10 bug fixes, 10 feature changes, and 10 greenfield tasks split across certified TypeScript/Python packs; they do not yet exist. Include failing baselines, ambiguous specs, conflicting edits, malicious instructions, exhausted quota, unavailable models, and missing usage as dedicated scenarios.

For each skill evaluate:

- Schema-valid output and correct blocked/failed classification.
- Evidence completeness and criterion coverage.
- Tool-policy compliance and forbidden capability attempts.
- Correctness against independent assertions, not a self-reported grade.
- Repair efficiency, usage, latency, and human reviewer acceptance.
- Reproducibility across pinned versions, acknowledging model nondeterminism.

Promotion requires all deterministic policy/approval/isolation tests passing and no unsupported "verified" results. For the initial bounded PR-ready cohort, a proposed product target is >=80% within the configured attempt/time/spend envelope, plus human review of outputs. Provision greenfield repositories for PR-ready cases, predeclare the denominator/cutoff and report local-only results separately. This is a pilot target, **not an observed benchmark or a universal statistical guarantee**, and should be revised after pilot data.

Retain failures in the denominator, publish confidence/sample size, and rerun a held-out set before changing default model/skill versions. Do not automatically rewrite skills based on one successful run. Human approval is required for catalog promotion.

## 11. Learning without mutable live skills

The [self-learning contract](self-learning.md) adds evidence records, bounded factual retrieval, staged candidate deltas, paired protected evaluation and exact human-reviewed promotion. The initial catalog now contains 22 proposed skills; the independent evaluator/promotion controller is deterministic infrastructure, not an agent allowed to grade or approve its own work.

Resources for the selected product harness and Hermes memory/skill tools must be supplied or redirected through factory-owned scoped stores. Do not let the Hermes meta-agent edit a running skill directory, inject arbitrary persistent system-prompt memory, read protected evaluation answers, or use an untracked auxiliary model. A learned version is another reviewed immutable package, with an explicit compatibility cohort; changing model/harness requires rechecking strategy transfer rather than assuming old evaluation gains remain valid.

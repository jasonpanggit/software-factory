# Whole-factory design critique

> **Route update:** LiteLLM was removed from the factory design after this review. The [current model contract](../model-runtime.md) replaces the gateway-specific route described below; the review's safety findings remain historical evidence.

## Scope and verdict

This critique covers the complete proposed factory: product boundaries, agent roles and skills, architecture, Hermes/model access, durable execution, workspace coordination, verification, GitHub delivery, observability and management, self-learning, operations, requirements, and the delivery plan. It combines a direct review with a separate-context reviewer and selected public platform documentation; it is **not a new independently specified external-model review, implementation test, security audit, or benchmark**. The two earlier independent reviews and the narrower [Hermes critique](hermes-design-critique.md) remain historical records. The review predates the user's clarification that Hermes improves the factory, while a separate product-agent runtime develops user software; the current model/runtime document records that correction.

**Verdict at review time:** the architecture had a coherent foundation, but was not ready to be represented as an implementable unattended factory without tighter contracts in several cross-component seams. The then-current interpretation treated Hermes as the general harness and LiteLLM as a candidate gateway. Hermes is now the dedicated factory-improvement agent, the product software-development runtime is a separate open choice, model bindings remain swappable, and humans retain merge and production-deployment authority. Copilot authorization for each runtime, mediated execution, recovery, independent verification, and the actual GitHub enforcement posture remain **unproven go/no-go gates**.

The strongest parts of the design are its distinction between workflow state and agent conversation, explicit uncertain-effect and budget holds, external tool/sandbox boundaries, source-aware telemetry, governed learning, and refusal to equate a green model response with a verified result. These are sound directions, not demonstrated guarantees.

## Findings and accepted dispositions

Priority denotes when the issue blocks the proposed release, not evidence that an exploit or production failure has occurred.

### W1. GitHub does not inherently bind a check to the claimed PR/base

Evidence: [GitHub admission and CI](../architecture.md#github-admission-and-ci-safety); [delivery requirements](../requirements.md#v1-requirements).

**Priority: blocker for unattended PR delivery.** The previous design required a current independently produced check for the exact head and base, but did not identify a separately credentialed publisher or establish that GitHub enforces that binding. A GitHub App check run is created for a commit `head_sha`, not a PR/base pair; fork associations can be absent. GitHub can accept `success`, `skipped`, or `neutral` as satisfying required checks, and may evaluate a test merge commit instead of the head. An asynchronously updated green check or a dashboard freshness label cannot by itself prevent reuse after retargeting or another relevant change.

**Disposition:** use a separately credentialed, trusted verification/check-publishing identity that consumes immutable external verifier receipts; never expose its credential to candidate code, the agent, or the branch-publishing broker. The local receipt can bind candidate/base/tree before a PR exists; after creation, a separate delivery attestation binds the live PR and exact check commit to that receipt. Independently reverify a distinct test-merge tree and bind that verification receipt to the attestation. The publisher reports success only for complete supported verification, not skipped/neutral substitutes. The operator-approved repository posture must select the expected check source and demonstrate an enforceable merge-time binding for the actual head, base and applicable policy, including protection before a new attestation exists. Test shared-head PRs, retargeting, base changes, check-source spoofing, skipped/neutral results, test-merge behavior, and publisher outage. **If the target cannot enforce the invariant, block PR delivery and offer only an explicitly chosen local result; polling or webhook timing is not a substitute.** A single operator's Copilot subscription does not prove that the repository supports the required App, reviewers, or protections.

### W2. Independent verdict execution does not establish independent acceptance criteria

Evidence: [independent verification](../architecture.md#independent-verification); [skill contracts](../agent-skills.md#4-common-inputoutput-contracts).

**Priority: blocker for claiming verified behavior.** External execution of assertions prevents candidate code from directly declaring its own success, but an implementer or other model could still propose an incomplete or incorrect task-specific assertion set. Freezing and running those assertions independently does not prove that they cover what the operator requested.

**Disposition:** version and freeze the original acceptance manifest and its provenance before implementation. Each required atomic criterion needs an independently authoritative assertion, with a recorded criterion-to-check mapping: an operator-supplied/reviewed assertion or an approved pack's deterministic, validated transformation of an explicit machine-checkable criterion. Model-proposed assertions and reviews are supplemental until that authority exists. A non-model verifier controller writes the verdict and receipt to storage candidate code cannot access; a role named "verifier" cannot override it. Ambiguous requirements and unsupported assertion mappings block a verified/PR-ready result, rather than inventing acceptance or counting an associated but inadequate check as coverage. Changes to criteria or assertion versions invalidate affected evidence. This preserves unattended execution for criteria supported by reviewed packs; it does not pretend arbitrary prose has a complete automatic oracle.

The separate-context reviewer suggested requiring every new assertion to fail on the base. **Rejected as a universal rule:** some valid regression, compatibility, security, and new-feature checks can already pass on the base. A bug fix still needs independently reproduced baseline failure when applicable; each check must be meaningful for its criterion.

### W3. The selected runtime, request accounting, and credential boundary conflict

Evidence: [model/runtime contracts](../model-runtime.md#3-contracts-and-ownership); [recovery protocol](../autonomous-operation.md#4-restart-and-reconciliation); [Copilot SDK reference](../copilot-integration.md).

**Priority: blocker for live model work.** Several current-design sections still instructed the factory to start Copilot SDK sessions, use SDK-specific recovery flags, load SDK skills, or treat a managed runtime as a fallback, despite the explicit Hermes decision. A role profile also described a budget lease as immutable configuration. Moreover, a single gateway request can create multiple upstream calls through retries or fallback; LiteLLM documents both mechanisms, including request-level options. A worker able to reach the raw gateway directly could bypass factory admission or disclosure checks.

**Disposition at review time:** use a trusted model-access admission broker between the selected agent runtime and an authorized gateway. The broker enforces the pinned binding, payload disclosure, lease/stop state, and an individual reservation for each physical upstream request. Disable unobservable gateway/client retries, automatic routing and fallback, and reject per-request overrides that could restore them; an authorized retry is a newly admitted and accounted request. If individual physical calls or their bounds cannot be established, retain uncertainty and block policies that require a hard cap. Profiles pin a **budget policy**; attempt/request leases and reservations are runtime ledger records. Credentials remain inside the gateway; the agent runtime has only narrowly authenticated broker access. The current design now has two separate adapters: one for the user-project development runtime, and one for Hermes factory-improvement work. Each must pass the route and mediation gates independently.

LiteLLM's current Copilot documentation also warns that an App deployment with a missing credential may use a shared device login unless its App authentication type is pinned per deployment. Require an explicit, verified auth mode and a fail-closed missing-credential test for the actual pinned version. Include any gateway persistence and independently protected encryption-key references in the recovery inventory; do not assume every configuration needs a separate gateway database.

### W4. Dependent DAG tasks need a defined input tree and invalidation rule

Evidence: [task decomposition](../architecture.md#task-decomposition-and-bounded-autonomy); [repository integration](../architecture.md#8-repository-and-integration-strategy).

**Priority: blocker for correct multi-task implementation.** A dependency edge orders tasks but does not by itself ensure a dependent task sees its prerequisite's accepted code. Materializing every task from the original base can make a correctly ordered downstream task implement against files that do not yet exist or overwrite upstream work.

**Disposition:** assemble each attempt's immutable input tree from the pinned run base plus accepted transitive prerequisite deltas, in deterministic topological order, with each delta applied once relative to its recorded input tree. Record the ordered prerequisite receipts/artifact digests and resulting tree hash. Detect conflicts instead of silently choosing a side. When an upstream output or required input changes, invalidate affected descendants and their evidence; re-run or block as appropriate. The single integration writer still combines independent branches and reverifies the final tree.

### W5. A stop check is not an atomic admission boundary

Evidence: [leases and effects](../autonomous-operation.md#5-leases-retries-and-external-effects); [dashboard controls](../dashboard.md#5-control-plane-commands-and-approvals).

**Priority: blocker for trustworthy unattended controls.** Checking a stop flag and then dispatching in another step leaves a check-to-dispatch race. A stop cannot recall a request already sent, and a request admitted just before the stop may still cross the network afterward.

**Disposition:** serialize durable stop/cancel changes and new effect/model admissions through a common authoritative transaction or equivalent proven linearization point. After the stop commits, no later admission may succeed; already admitted operations are shown and reconciled as in flight or uncertain, with best-effort suppression/termination. Expose an authenticated audited stop command and a restricted host-local emergency interlock that can stop named processes if the API is unavailable; a local stop does not claim that a disconnected ledger or remote request has been reconciled. Do not promise that physical network traffic or billing stops instantaneously. Race, suspended-worker, process-survival and control-plane-disconnection tests must establish the actual boundary.

### W6. Restoring an old backup can also restore an old deletion journal

Evidence: [learning deletion and recovery](../self-learning.md#9-poisoning-privacy-retention-and-durability); [backup and disaster recovery](../autonomous-operation.md#7-backups-and-disaster-recovery).

**Priority: blocker for enabling restored learning retrieval.** Applying a suppression journal from the same old recovery set cannot suppress a revocation that occurred after that backup. Merely signing an old journal does not prove that it is current or complete.

**Disposition:** before restored memory, derivatives, indexes, or affected artifacts can be served, independently establish a current authenticated suppression history and head/watermark outside the rollback boundary, verify continuity/integrity, and apply all applicable revocations/deletions and lineage. If the current history cannot be proven complete, keep affected retrieval/export/promotion and tainted resumptions disabled; an approved baseline without learning may continue only if it cannot expose the affected content. Exercise post-backup deletion, missing/truncated/unavailable history, derivatives and already-injected contexts.

### W7. Browser recovery and project-stream reset need complete protocols

Evidence: [frontend command and stream contracts](../frontend.md#5-frontend-and-api-architecture); [durable replay](../dashboard.md#4-durable-ingestion-and-replay).

**Priority: blocker for truthful management and observability.** The browser was told to recover a command after reload using a nonsensitive reference, but not how that reference survives losing the original response. Similarly, resetting one project-wide SSE cursor while retaining old cached run/task/usage projections can silently mix old and new state. Weak upstream event IDs also cannot support a blanket exactly-once claim about source events.

**Disposition:** persist an opaque, non-authorizing client intent reference before dispatch, or create an equivalent durable server draft; retain no sensitive form payload in browser storage. Authenticated lookup and reuse of the same key recover ambiguous submissions; if identity cannot be established, do not auto-submit a new operation. On stream reset, invalidate all project-scoped cached projections, fetch a consistent snapshot with its projector watermark, and replay from that watermark; independently refreshed pages must use version checks/invalidation so old replay cannot overwrite newer data. Guarantee once-per-committed-ledger-event presentation, and deduplicate upstream observations only when their source identity supports it; report weak identity and gaps.

### W8. Greenfield delivery has no implicit remote destination

Evidence: [product entry paths](../architecture.md#1-product-and-design-principles); [greenfield phase](../implementation-plan.md#9-phase-6-generic-project-support-and-dashboard-completion).

**Priority: blocker for the promised greenfield PR outcome.** An empty workspace cannot produce a pull request without a supported, initialized target repository and base branch. The factory has no authority to silently create a repository or write the protected base.

**Disposition:** choose the objective at admission. A `pr_ready` greenfield run requires an operator-provisioned, approved target and existing base commit, plus the same GitHub/CI gates as an existing repository. An explicitly selected `local_only` run can produce a verified export without a remote. Missing or unsafe PR prerequisites block that objective; the factory does not silently change the objective or provision a repository.

### W9. Role-level management is implied rather than a concrete product surface

Evidence: [agent roles](../agent-skills.md#2-initial-agent-roles); [frontend navigation](../frontend.md#2-information-architecture).

**Priority: functional gap.** The user asked to configure and observe each agent. Immutable profiles exist, but the management navigation did not expose a clear role-level inventory and editor.

**Disposition:** provide an agent-role inventory and inspector for the ten proposed LLM roles. Each role exposes an editable, versioned prompt/skill binding, entitled model, supported generation settings, context/output ceilings, effective tools, budget policy, and observability; display unsupported settings and actual per-run pins. The human operator/controller is not an eleventh LLM. A role is a bounded invocation, not a promise of ten permanently running agents. Configuration changes follow the existing review/activation and in-flight handoff rules and cannot override safety policy.

### W10. Phase gates and product metrics overstate or misstate proof

Evidence: [implementation plan](../implementation-plan.md); [dashboard targets](../dashboard.md#8-proposed-acceptance-targets); [frontend delivery slices](../frontend.md#8-implementation-slices-and-evidence).

**Priority: planning and measurement gap.** Phase 0 requires real authenticated inference but also said the fixture has no sensitive credentials. The narrow Hermes review demanded a rendered dashboard before the UI exists. Frontend and dashboard latency targets used different start points, and the PR-ready denominator could omit blocked outcomes. Some language called an active-time budget a total deadline even though human waiting is intentionally excluded.

**Disposition:** allow only approved inference credentials in the gateway and a separate disposable-test identity where needed, never production/target repository credentials inside the fixture. Split Phase 0 into an authorization/surface probe and a disposable mediated-task prototype, both within Phase 0; the latter does not require the finished Phase 2 sandbox or Phase 4 verifier. Phase 0 proves normalized source capture and correlation; later phases prove rendering. Include Python worker packaging/tests in the future implementation plan. Use one source-observed-to-render target with explicit observed-event completeness/gap reporting. Define a predeclared PR-ready cohort including failed, cancelled and blocked cases, show active cases separately, and distinguish local-only results. Use an active-time budget plus optional separate absolute expiry. These remain unmeasured targets, not claims.

### W11. Hermes context and scheduling surfaces can bypass ordinary tool controls

Evidence: [Hermes harness contract](../model-runtime.md#3-contracts-and-ownership); [skill selection](../agent-skills.md#8-skill-selection-and-context-discipline).

**Priority: blocker for enabling the Hermes factory-improvement agent.** Current public Hermes documentation describes automatic project instruction files, progressive context injection, personal `SOUL.md`, and scheduled jobs. The earlier factory checklist enumerated several intercepted tools but did not cover all such sources, listeners, or schedulers. A repository instruction loaded as a system instruction, or a scheduler that continues running after the factory stops, would cross both authority and disclosure boundaries. Current upstream documentation is evidence of surfaces to inspect, not proof that the pinned version behaves identically.

**Disposition:** inventory the exact pinned Hermes version's context loaders, progressive injection, tool intercepts, delegation, schedulers and endpoints. Disable or mediate every unapproved path, including any job launcher; a clean, factory-owned Hermes home and working directory are mandatory. Repository instructions may be retrieved only as classified, labeled untrusted content, never as factory authority. The model-access broker must inspect the **complete serialized request** before it reaches the selected gateway (then proposed as LiteLLM), using trusted provenance/classification and a default-deny policy rather than relying on a heuristic scanner. Test root/subdirectory instruction and restricted-data canaries, scheduled-job creation, and auxiliary/compaction requests.

### W12. Offline sandboxes need an actual dependency-supply path

Evidence: [isolation and repository strategy](../architecture.md#8-repository-and-integration-strategy); [sandbox phase](../implementation-plan.md#5-phase-2-sandbox-tool-policy-and-skill-engine).

**Priority: blocker for a useful existing-repository slice.** The design denies sandbox egress and forbids running repository hooks on trusted hosts, but previously described dependency acquisition only as a preference. A normal locked TypeScript project may therefore be unable to install or run tests without bypassing the isolation design.

**Disposition:** define a narrowly brokered, approved dependency artifact path for each certified pack. Resolve from a reviewed lockfile, fetch only authorized integrity-pinned artifacts through a restricted mirror/fetcher, and run no package code on the trusted control plane. Perform offline installation with lifecycle scripts disabled by default; any reviewed necessary script runs only in the credential-free, egress-denied sandbox, with its outputs recorded. Pin the resulting dependency/toolchain identity in verification receipts. Unsupported, unpinned or network-dependent installs block rather than opening arbitrary egress. Test a real locked fixture and a malicious postinstall.

### W13. Model-disclosure policy does not cover other external outputs

Evidence: [model-disclosure boundary](../architecture.md#model-disclosure-boundary); [operator alerts](../autonomous-operation.md#8-operator-experience).

**Priority: blocker before publishing classified evidence externally.** PR bodies, required-check summaries, alerts and exported artifacts can disclose restricted repository or build data even when the hosted-model filter works. Loopback-only artifact links are also not automatically usable by a remote reviewer.

**Disposition:** enforce destination-specific classification and operator consent for every external publication, not just model requests. Render GitHub PR/check summaries from approved sanitized receipt fields; do not publish raw logs or secrets. Supply a clearly labeled local evidence path for the operator and only an explicitly authorized, authenticated external evidence path when configured. Test restricted markers across PR/check summaries, alerts and exports.

## Release implications

1. **Before real inference:** prove the user's actual Copilot authorization/billing path for the selected product-development runtime, including tool mediation, isolated credentials, physical-call accounting, cancellation limits, disclosure and a useful disposable coding task. Prove Hermes's factory-improvement route separately before enabling that meta-agent. An organization App route is a separate organization-eligible, organization-billed choice, not proof of personal subscription access.
2. **Before autonomous mutation or delivery:** prove fencing/checkpoint/stop behavior, prerequisite-tree assembly, independent criterion provenance, and target-specific GitHub/CI protections. If any invariant is unprovable, report the exact blocker rather than weakening the guarantee.
3. **Before learning is enabled or restored:** prove scoped eligibility, independent evaluation and human promotion, plus current suppression-history recovery. Measure learning and model-switch transfer; do not claim improvement in advance.
4. **Before describing the service as reliable:** measure real availability, recovery/restore, event loss, quality, user intervention and resource usage on supported hosts. The current multi-service single-host design is an operational hypothesis; keep the first useful slice small and estimate only after evidence exists.

## Primary platform references

- [GitHub Checks API: check runs and `head_sha`](https://docs.github.com/en/rest/checks/runs#create-a-check-run).
- [GitHub required status checks and expected App source](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches#require-status-checks-before-merging).
- [GitHub required-check success states and test-merge behavior](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks).
- [LiteLLM retry and fallback routing](https://docs.litellm.ai/docs/router/learn/reliability).
- [LiteLLM Copilot credential modes and missing-credential behavior](https://docs.litellm.ai/docs/providers/github_copilot).
- [Hermes context-file discovery](https://hermes-agent.nousresearch.com/docs/user-guide/features/context-files) and [scheduled tasks](https://hermes-agent.nousresearch.com/docs/user-guide/features/cron).

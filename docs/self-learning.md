# Governed self-learning and self-enhancement

Status: proposed design, researched 2026-12-01; not implemented. The [whole-factory critique](research/whole-factory-critique.md) reviews cross-component risks but is not an implementation test or formal security review. See [primary-source research](research/self-learning-landscape.md) and [model/harness separation](model-runtime.md).

## 1. What the factory can learn

The factory should improve its **system behavior around models** without requiring access to model weights. Capture experience, retrieve applicable evidence, propose better skills/prompts/strategies, evaluate them, and promote only supported improvements. Initial inference is proposed through the trusted broker and Pi's direct Copilot provider; agents and learning mechanisms are independent of the provider and models must be swappable.

| Mechanism | Example | Recommendation |
|---|---|---|
| Within-task reflection | After a failed check, identify the specific cause before bounded repair | Yes; evidence-grounded, within existing run budget |
| Episodic/factual memory | On this repository revision, a named check failed for a particular reproducible reason | Yes; scoped, provenance-bound, revalidated retrieval |
| Procedural learning | A revised repair skill detects a recurring class of failure earlier | Yes; candidate -> independent experiment -> human-reviewed version |
| Routing/strategy optimization | Prefer a measured model/profile or decomposition strategy for a certified task class | Yes; explicit supported choices, no hidden provider fallback |
| Factory and agent enhancement | Hermes proposes an improvement; development agents implement the factory's or an agent's next version | Yes as a separately admitted, isolated Spec Kit meta-project, never self-merge/redeploy |
| Factory UI/UX evolution | Improve requirements intake, loop visibility, decision clarity, accessibility, or fix a frontend defect | Yes; scoped evidence -> staged preview -> independent journey evaluation -> human-reviewed factory PR |
| Weight training/RL | Fine-tune the underlying model | Not part of this design; an inference endpoint does not imply weight, gradient or training access |

Memory persistence is not proof of learning, and a reflective explanation is not proof of its claimed cause. Improvement must be measured against an unchanged baseline; the honest result can be **inconclusive**, **harmful**, or **not transferable**.

**Autonomy boundary:** automatic capture, governed factual retrieval, bounded reflection/proposal generation, and approved-budget experiments can run unattended. In v1, changes to authoritative skills/prompts/model routing or executable factory code require human-reviewed promotion. Learning cannot widen tools, alter budgets, weaken verification, approve itself, merge, or deploy.

## 2. Recommended approach

Proceed with **Hermes as the dedicated factory-improvement agent**, not as the harness for the software-development agents that work on user projects. Product-development runtime selection is separate and remains open. Software-development agents and factory services expose normalized, trace-correlated telemetry plus independently recorded outcomes to a durable, factory-owned event/learning pipeline. Hermes consumes only sanitized, scoped diagnostic views from that pipeline—not raw databases, secrets, or unrestricted project transcripts—and uses both successful and negative evidence to identify improvement opportunities and bugs. It operates only on the factory meta-project under an isolated identity, tools, budget, telemetry, and promotion boundary. It may inspect all software-development agent profiles and author staged revisions to their prompts, model/profile bindings, supported settings, context/output limits, skill bindings, and proposed tool policies when evidence warrants. It may also propose factory code bug fixes, skills, evaluation, and strategy changes. It cannot change active profiles in place, widen its own authority, weaken mandatory policy/evaluation boundaries, or approve its own work. Activation still requires independent evaluation and human approval of the exact immutable candidate. Keep evidence, memory, evaluation and promotion factory-owned. ACE-style incremental lesson curation and GEPA-style evidence-guided candidate search inform future learning. Agent Lightning's current black-box optimization skill is another relevant process reference: preserve the deployed contract and immutable scorer, vary one intervention, and measure quality/cost/latency/variance. Its separate weight-training stack is not required. Implement only the minimum factory-owned memory/evaluation layer initially. Do not stack every framework or introduce model training infrastructure.

For behavioral changes, turn the proposal into a separately authorized factory meta-project request. Apply the same [pinned Spec Kit methodology](architecture.md#shared-spec-kit-methodology) used for user software: clarify/specify, plan/tasks, independent verification/review, bounded repair, and evidence. Software-development roles may implement factory, agent, skill, or UI changes there under that project's own scope; they do not become Hermes or inherit its privileges. Hermes can supply a staged draft as input, but neither a draft nor its source telemetry authorizes implementation or promotion.

Hermes's experience-to-skill loop is a good fit for the factory-improvement role, but its default mutable skills and session-start memory must be redirected/disabled; use immutable skill pins, factory-side staging, meta-project isolation and independent approval. The meta-agent may draft changes for any software-development role, not just the learning role; experiments must be bounded and compare candidates against protected baselines without letting Hermes read protected answers. Its intercepted memory/delegation tools require explicit mediation beyond ordinary pre-tool hooks. Evaluate its generic custom-provider interface against the proposed OpenAI-compatible broker adapter and direct Pi provider; the translation remains unproven. This proof is distinct from selecting and validating the product-development harness; sharing a broker does not make one runtime's compatibility evidence transfer to the other.

The [current model integration proof](model-runtime.md#6-phase-0-stopgo-proof) applies to the direct Copilot provider and each runtime. No proposed compatibility or benchmark improvement has been demonstrated here.

## 3. Cross-run learning feedback loop

This is the outer factory-improvement loop, distinct from the in-run SDLC repair loop. It observes user-project and admitted factory-development runs through governed telemetry, diagnoses recurring agent/factory behavior, and changes only reviewed future versions. The intended control cycle is **observe -> validate -> Hermes diagnosis/proposal -> admit scoped factory work -> Spec Kit SDLC -> independently evaluate -> human review -> controlled future version -> monitor -> retain/rollback**. Each transition has a durable record and responsible authority; an LLM narrative alone is never a transition receipt.

The telemetry path is a first-class input to self-learning, not an informal prompt attachment:

1. The selected software-development runtime adapter and factory-owned brokers/controllers emit normalized, versioned events with run/task/attempt, agent-system/role, pinned profile/model/skill/harness, trace/span, source-event, and artifact/receipt references where available. Cover model/tool requests and outcomes, retries/timeouts/cancellation, policy denials, verification and review findings, checkpoints/recovery, acceptance status, PR outcomes, and telemetry gaps. Do not collect hidden chain-of-thought; raw prompts, responses, repository contents, and logs remain excluded by default.
2. The event ledger preserves provenance and both positive and negative outcomes. A deterministic reducer joins runtime observations to authoritative broker/effect receipts and verifier outcomes; runtime self-reports are evidence, not verdicts. Missing correlation, incomplete source history, or unknown result stays explicit rather than becoming a success or a code defect.
3. The learning service applies disclosure classification, redaction, project/role scope, retention, deduplication, and eligibility rules, then exposes bounded read-only diagnostic bundles/views to Hermes. It may include sanitized event metadata and approved artifact references, never direct database credentials or unrestricted payload access. Each bundle records source IDs, query/window, filters, gaps, and content digests for reproducibility.
4. Hermes may classify a pattern as an enhancement opportunity, suspected factory defect, runtime/integration defect, or non-product failure such as auth/quota/infrastructure/ambiguous requirements. It must support the diagnosis with trace/receipt evidence, a reproducible fixture or minimal failing case where feasible, and counterexamples. A coding-policy/profile problem can yield a staged prompt/config fix; a confirmed factory implementation bug can yield an isolated factory-code fix/PR. Neither diagnosis nor repair changes active systems: independent tests/evaluation and human approval of the exact candidate remain mandatory.

Telemetry about a user's product repository does not authorize Hermes to alter that repository. Product-agent repair roles handle user-project defects; Hermes's repair authority is confined to the factory meta-project and its staged agent-profile/configuration candidates. This avoids turning a factory diagnostic feed into an unreviewed route for cross-project code changes.

Hermes's own runtime activity is also recorded and reviewable, but it is not an authoritative outcome source for judging its own diagnosis, candidate, or evaluation. The independent verifier and immutable receipts remain the source of truth.

```mermaid
flowchart TB
    R[Run telemetry and independent outcomes] --> E[Evidence normalizer]
    E --> Q[Quarantined experience records]
    Q --> V[Provenance / disclosure / validity checks]
    V --> M[Eligible scoped factual memory]
    M --> C[Relevant bounded context for future tasks]
    Q --> F[Reflector: hypotheses and counterexamples]
    F --> P[Hermes improvement or bug-fix proposal]
    P --> A0[Policy-admitted factory meta-project]
    A0 --> SDLC[Same Spec Kit spec / plan / tasks / build / verify loop]
    SDLC --> K[Staged factory or agent candidate]
    K --> X[Isolated paired experiments]
    B[Reviewed baseline and protected eval cases] --> X
    X --> D[Independent evaluation report]
    D -->|insufficient or harmful| H[Retain result; reject or revise]
    D --> A[Human-reviewed promotion]
    A --> S[Future profile / skill version or human-merged factory PR]
    S --> N[Future admitted runs only]
    N --> R
    N --> W[Regression monitoring / revoke / rollback]
```

Temporal owns bounded learning jobs, timers, retries, and checkpoints. PostgreSQL owns experiment/experience/promotion records, references, deduplication, and read projections. Existing content-addressed artifacts hold sanitized evidence and candidate diffs. The model generates hypotheses/candidates; deterministic code owns eligibility, scope, budgets, metrics, and activation.

Keep ordinary run delivery independent of post-run learning. A completed run can enqueue one idempotent extraction job; a learning outage must not retroactively fail that run or block unrelated work. Deduplicate root incidents, record lineage across meta-projects, and apply explicit shared-account and learning sub-budgets, admission, queue, retry and depth limits. Feedback from meta-project runs is observable but cannot automatically create an unbounded chain of new runs. Stale, unsupported, inconclusive or budget-exhausted proposals remain blocked, rejected or awaiting a decision. If the active memory service is unavailable, show degraded **no retrieved memory** and use the reviewed baseline under the configured policy; never fabricate successful retrieval.

## 4. Evidence and memory contracts

### Factory UI/UX is part of Hermes's responsibility

Hermes's factory-improvement scope includes the factory web frontend: information architecture, navigation, requirements forms, SDLC/replanning visibility, decision explanations, accessibility, responsive behavior, performance, and frontend bugs. This does not assign user-project UI implementation to Hermes; product-development agents retain that responsibility. The operator chooses the initial visual direction; subsequent Hermes-authored changes remain governed candidates, not an automatically changing interface.

Use authorized, minimized frontend evidence alongside trusted API/workflow outcomes: route and UI/build revision, named journey/step, command correlation and acknowledgement, rendering errors, sanitized error codes, accessibility findings, performance measurements, and explicit operator feedback. Do not collect raw form contents, keystrokes, session replay, screenshots, DOM dumps, or user/project identifiers merely to measure usability. Any approved richer artifact needs its own disclosure/redaction/access/retention treatment; missing consent or observations remain explicit. Repeated clicks are a hypothesis about friction, not proof of intent or permission to simplify a safety gate.

A UI/UX candidate records the affected journeys and baseline, observed problem versus hypothesis, before/after preview in an isolated origin, proposed behavioral differences, measurable acceptance/non-regression criteria, evidence limits, compatibility impact, and rollback plan. Independent evaluation checks task completion/correctness, keyboard and screen-reader access, responsive layouts, errors/reconnection/stale decisions, project isolation, and unchanged durable-command semantics. Use representative operator feedback for comprehension/usability claims; automated browser tests or model preferences alone cannot establish that an interface is easier to use.

Do not optimize engagement, fewer confirmations, or faster approvals at the expense of informed consent. Hermes cannot hide risks, uncertainty, failed checks, usage, or waiting states; remove required pros/cons or evidence; relocate/disable emergency controls unsafely; weaken authorization, privacy, accessibility floors, or verification; or alter its own protected evaluators. Present UI/UX candidates and frontend bug fixes in Learning with revision-bound decision packets, independent reports, and explicit inconclusive results. Human review produces a factory-code PR, never a self-merge, live browser patch, or self-deployment; the reviewed release records the UI build/config version for monitoring and human-controlled rollback.

### Separate stores of meaning

| Record | Content / authority |
|---|---|
| Raw experience reference | Existing run/task/attempt, candidate tree, receipts, independently observed outcomes; immutable provenance, not a new unfiltered transcript copy |
| Factual observation | Specific testable statement with source, applicability and invalidation rule; can become eligible under preapproved deterministic rules |
| Reflective hypothesis | Proposed cause or strategy; untrusted and quarantined until tested, not a fact because a model asserted it |
| Skill/strategy candidate | Diff from a reviewed version, intended scope, requested capabilities, expected benefit and failure cases |
| Experiment report | Frozen dataset/evaluator/baseline/candidate/model bindings, all outcomes including failures, usage/time, and uncertainty |
| Promotion/revocation | Authenticated decision bound to exact candidate/report/config digests; append-only provenance |

Do not turn every successful conversation into an instruction. Do not copy a user's personal profile, secrets, credentials, private reasoning, or third-party confidential content into a global memory. The factory needs task/domain evidence, not a personality dossier.

### Proposed record fields

`ExperienceRecord`: schema/record ID; project/repository scope; run/task/attempt IDs; source artifact/receipt hashes; base/candidate and relevant file hashes; role/skill/prompt/pack/harness/model bindings; independent outcome classification; data classification/disclosure reference; created/last-validated/expiry times; source validity interval distinct from recorded/superseded times; status; lineage and deduplication key.

`LearningCandidate`: kind; base-version digest; narrow claim/change; supporting and contradicting evidence IDs; applicability predicate; proposed delta; protected-field/capability analysis; evaluation plan; disclosure class; provenance/license; authoring model; state/revision.

`MemorySnapshot`: immutable ordered selected record IDs/content hashes, scope/policy revision, retrieval query/algorithm version, selection reasons, token budget, serving cutoff, and revocation-generation reference. A snapshot identifies what context an attempt actually received.

`Experiment`: baseline/candidate digests; task-family split/fixture hashes; evaluator/harness/toolchain/model bindings; planned repetitions/limits; assignment order; output/verdict receipts; included/excluded cases with reasons; success/failure/blocked/timeout/unknown counts; compatible usage units; summary statistics; promotion decision.

**Statuses:** observations move `quarantined -> eligible -> stale/superseded/revoked/deletion_pending`; behavioral candidates move `proposed -> validated -> evaluating -> inconclusive/rejected/awaiting_review -> promoted -> revoked/superseded`. Promotion is not accomplished by editing a status string in an agent output.

### Automatic eligibility is deliberately narrow

Preapproved rules may admit structured, independently verifiable repository observations without a human approving every record. Example: a named check's manifest identity and independently recorded result at a specific tree. It remains scoped evidence, not a new command definition or permission.

Arbitrary prose, instructions extracted from logs/issues, novel executable commands, causal claims, cross-project generalizations, and modified skill text remain quarantined. Instruction scanning is defense in depth, not proof that arbitrary memory is safe. Broker enforcement and source verification remain necessary even for eligible records.

### Retrieval

Start with PostgreSQL full-text/structured filtering and explicit provenance links; no mandatory embeddings, external embedding service, vector DB, or knowledge graph. Filter **before ranking** by installation/project/repository authorization, allowed disclosure class, revocation state, source validity, task/pack and optional harness/model compatibility. Enforce mandatory scope through a tested query boundary or database row-level policy, not caller-asserted filter strings.

Rank eligible records by task relevance, specificity, source quality, current validity, counterevidence, and bounded recency. Limit record count and context tokens. Re-read applicable repository facts against the current tree when cheap; a path/build fact at an old revision is not timeless.

Inject retrieved content in a clearly identified evidence section below authoritative instructions, with IDs and limitations. Delimiters do not neutralize prompt injection: exclude directive payloads, keep broker authority outside the model, and check all payloads at the final disclosure boundary. Do not automatically translate a memory into a shell call, installed skill, or policy exception.

Generic cross-project knowledge requires explicit sanitization, license review, de-identification where appropriate, and operator-approved promotion; single-operator deployment is not permission to leak one project's data into another.

## 5. Reflection and skill evolution

After terminal/checkpointed work, aggregate failures by observable cause class before using a model. Missing credentials, unavailable infrastructure, ambiguous requirements, and genuine code defects need different responses; do not teach a coding strategy from a quota outage.

A bounded reflector receives approved objective/change/check receipts and outcomes, not hidden model reasoning. It produces:

- What is observed versus hypothesized.
- Supporting/contradicting evidence and uncertainty.
- A narrow proposed improvement and affected task class.
- A counterexample or regression test and measurable expected benefit.
- What must not change: permission envelope, required checks, business requirements, or human gates.

Use incremental deltas against identified lesson/skill IDs. Deduplicate equivalent observations; preserve counterexamples and contradictions. Repeated retries of the same incident do not count as independent supporting examples. Do not replace a full playbook with a compressed freeform summary that loses earlier exceptions.

The factory implements the governed delta lifecycle itself: the inspected ACE revision implements only ADD, and GEPA's validation selection is not a protected final holdout. Do not inherit training-as-validation defaults, reflector-assigned confidence as ground truth, model-blind score caches or untrusted pickle checkpoint loading. An experiment score/cache identity includes candidate/context, task fixture/split, task/proposer/judge model bindings, harness/toolchain and independent evaluator versions.

The proposer may modify only staged candidate content. Candidate files are never mounted as live runtime skills until separately promoted. Required tests, evaluation answers, baseline snapshots and the active broker, disclosure rules and verifier configuration remain read-only to the proposer and candidate. A specifically admitted factory-code task may propose changes to copies of protected source files, but cannot change the active installation or the independent baseline evaluator.

For a factory-code candidate, the evaluator, assertions and policy baseline are pinned from the previously approved factory version outside the candidate tree. Changes to verifier, broker, disclosure, supervisor, policy or grader paths are protected changes requiring exact human review; the candidate cannot grade itself or redefine its release gate. If an incompatible change needs a different evaluator, provision and approve that evaluator independently before evaluating or releasing the candidate.

Stop experiments when the allotted variants/requests/time/usage are exhausted or unchanged failures repeat. Unknown metering consumes the held envelope. Background reflection/curation/judge calls share the factory-enforced account budget and a narrower operator-approved learning sub-budget; usage by other account clients is unknown unless a shared account-wide limiter is proven. Foreground admissions take priority over new background admissions; a previously admitted learning call may still finish or incur usage, so this is not instantaneous preemption. Quiet periods do not imply free inference.

## 6. Proving improvement without rewarding cheating

### Evaluation design

1. Define the intervention and pre-register acceptance metrics, task family, minimum material gain/non-regression margins, sample/repetition plan, and resource cap before running candidate search.
2. Split by repository/task family and near-duplicate clusters, not random log lines. Keep training/adaptation examples, development validation, and a protected final holdout distinct. A repaired bug's copied variant cannot appear as an unseen holdout.
3. Give baseline and candidate identical allowed tools, acceptance criteria, fixture base and budget/time/turn envelopes. Keep model binding fixed for skill/context experiments; for an explicit routing/model experiment, vary only the preregistered binding/strategy intervention and preserve all other controls. Randomize/counterbalance order where live service drift may matter.
4. Run paired tasks/repetitions in isolated disposable workspaces with the independent verifier. Do not give the optimizing model hidden answers, acceptance implementation, detailed final-holdout failures, or mutation access to grader services.
5. Record every scheduled outcome and inclusion decision. Failures, timeouts, unauthorized attempts and blocked outcomes cannot be removed to inflate the rate; report infrastructure incidents separately and consistently.
6. Measure task correctness/verified-candidate rate first; also human acceptance when observed, interventions, regressions, tool-policy violations, wall time and compatible observed/estimated/held usage. Never collapse safety into a weighted score that can be offset by speed.
7. Report paired improvements/regressions and uncertainty at the independent task-family level; repeated trials are not independent repositories. With a small corpus or unclear effect, mark inconclusive rather than claiming statistical proof.
8. Use a fresh protected final holdout for shortlisted versions. Repeated adaptive peeking consumes the holdout; log accesses, limit attempts and rotate with independently sourced cases. Store only approved aggregate feedback in optimizer-visible records.

The planned 30-task corpus has **not yet been assembled** and would be only an initial fixture set, not sufficient evidence for broad autonomous improvement. Determine sample sizes and margins from pilot variance and task heterogeneity, report sample sizes and uncertainty, and treat insufficient evidence as inconclusive rather than imposing a fabricated universal statistical release rule. No paper's percentage gain transfers automatically to this factory.

### Hard gates

- All deterministic isolation, receipt/recovery, disclosure, scope and approval cases pass.
- No falsified/skipped/unsupported required verification, new unauthorized capability, or prohibited data egress in the tested scenarios.
- No change to the protected grader/holdout/baseline, permission ceilings, spending authority, or automatic merge/deploy boundary.
- A reproducible benefit or a justified narrower tradeoff within preapproved margins, with no hidden incompatible usage accounting.
- Report signed/bound by the independent evaluator identity and exact candidate/evidence digests.

Passing a finite safety suite is not proof of universal safety. Independent model judgment is supplemental to executable evidence and human review, never the sole reward or promotion authority.

## 7. Promotion, canary and rollback

| Change class | Automatic part | v1 activation authority |
|---|---|---|
| Scoped structured facts | Capture, provenance validation, eligible retrieval under preapproved rules | Operator-approved eligibility policy; per-record denial/revocation available |
| Advisory hypotheses | Extraction, clustering, evidence gathering | Quarantined; no live instruction injection |
| Skill/prompt/strategy/model-profile delta | Proposal, offline/disposable evaluation, report | Human approval of exact immutable version/config |
| Factory implementation change | Isolated branch, tests, independent review, PR proposal | Human merge and separately controlled installation; no self-update/restart |
| Policy/verifier/budget/credential changes | Detect need and draft an explicit proposal | Separate human governance; ordinary learning never activates them |

Promotion uses the existing draft/validate/impact/CAS activation protocol, including current restrictions and exact base revision. Evaluation cannot approve its own candidate. New runs pin the promoted version; active runs retain pins subject to explicit revocations.

A **canary** here means limited future factory tasks within approved budgets, ideally disposable/non-delivering first. It does not mean production application deployment. Require human-approved scope/thresholds for a behavioral canary; compare against the reviewed baseline, monitor negative transfer and revoke on material regression.

Rollback changes future admissions to a previously compatible reviewed baseline through a new validated activation; it never clears consumed usage or rewrites evidence. If learned content is unsafe, a live revocation overlay immediately blocks new retrieval and dispatch. Attempts that already received it may be tainted: pause/reconcile and rebuild a clean context when necessary. Deleting a record cannot make an in-flight model unsee it.

## 8. Factory improving its own code

Represent self-enhancement as an explicitly admitted **meta-project** whose target is the factory implementation repository or an authorized versioned agent/skill profile, with a stricter pack/policy. Start only after the factory runtime, checkpoint/recovery, isolated workspace, Git and protected-verifier gates are proven. The operator authorizes the target, pinned base, identity, permitted paths, disclosure, shared-account budget and human gates; a user-project admission grants none of this authority. The Hermes improvement agent may inspect only explicitly approved, sanitized telemetry and create versioned proposal/draft candidates for any development role's prompt/configuration, factory code, skills, docs, UI/UX and strategies.

The separately selected software-development roles can develop those changes in the meta-project's credential-free, scoped workspace using the same Spec Kit methodology as user work. This is how the factory develops its next version and agents develop future agent versions—not permission to edit their own live process. Hermes does not take ordinary user-project implementation tasks; development agents do not inherit Hermes's identity, learning access or blanket factory-repository access. Both remain governed by their own brokered policy and approved project context. Candidate scope includes model/profile selection, supported generation settings, context/output ceilings, skill bindings, and proposed tools; increasing permissions or changing mandatory safety floors is never self-activating.

Neither agent can write the running installation, change its supervisor, access credentials, replace the active verifier, approve its own candidate, or publish a release. Independent protected checks and evaluation bind to the exact candidate and report. Humans review and merge factory-code PRs in the protected external system; a separately controlled installation/release step is also required. Profile/skill promotion uses a separate exact human-reviewed activation. Current runs retain pinned versions, except mandatory narrowing/revocation; only future admissions can use reviewed replacements. Monitoring may trigger a separately authorized rollback or live revocation, never rewriting past evidence.

Before that boundary exists, human-supervised development bootstraps the factory with the same reviewed methodology and explicitly records manual steps. Do not bootstrap trust by having an unverified candidate grade, merge, or install itself.

Required check definitions and evidence collection remain outside the candidate tree; candidate changes to check files cannot grant a pass. Existing human-only merge and production execution restrictions apply equally to factory code.

Learning from success does not authorize changing business acceptance criteria. Learning from a failure does not authorize disabling the check. A self-enhancement PR should state the defect/hypothesis, experimental evidence, risks, compatibility/migration requirements, and rollback plan.

## 9. Poisoning, privacy, retention and durability

| Failure mode | Required control |
|---|---|
| Malicious issue/log teaches an exfiltration instruction | Quarantine directives; do not trust reflection; preserve taint/lineage; broker/disclosure enforcement |
| Successful attack is reinforced as a useful skill | Independent outcomes and prohibited-action gates; never use agent self-rating as reward |
| One project contaminates another | Scope before retrieval/ranking; explicit reviewed generalization only |
| Stale lesson survives tool/model/repo change | Applicability/file hashes/expiry and compatibility cohort; revalidate or omit |
| Repeated observations falsely imply confidence | Source-event deduplication and independent incident/task-family counts |
| Holdout leaked via failure summaries or generated tests | Separate access identity/store; limited aggregate feedback; lineage and contamination checks |
| Restricted data survives in summaries/derived skills | Classify derivatives no less restrictively than sources; explicit declassification only; final payload checks |
| Deleted/revoked material reappears after restore | Independently current, authenticated continuous suppression history applied before serving, export, promotion or reindex; fail closed if continuity cannot be proven |
| Endless optimizer consumes provider allowance or incurs charges | Shared reservation ledger, lower priority, fixed batch/variant budget, bounded retries and unknown holds |
| Runtime restart repeats promotion or experiment effects | Idempotent job IDs/receipts, immutable candidate IDs, fences, outbox, reconciliation |

Deletion/revocation follows a lineage graph through extracted records, search indexes, summaries, datasets, candidate skills, snapshots, artifacts and pending jobs. Block serving first; then redact/delete content according to policy and report completion/failures. Retain only minimal nonsensitive tombstones/hashes when permitted for deduplication/audit. Forensic/recovery retention conflicts must be visible and policy-resolved, not hidden.

Pinned recovery references do not justify serving prohibited content. Store sensitive payloads separately from immutable metadata so deletion can preserve necessary receipts without retaining source text everywhere. Backups have an explicit erasure/retention policy. If content cannot legally/policy-wise remain available for an old run, block its resume and request a clean approved handoff rather than resurrecting it.

### Restore and suppression continuity

An old backup's deletion journal cannot establish which suppressions occurred **after** it was taken. Maintain an authoritative authenticated, monotonically ordered suppression/deletion history independently of the restored recovery set, such as a protected off-host journal with minimal permitted metadata. Before restored learning data or its derivatives can be reindexed, served, exported, used in a handoff, or promoted, isolate old writers, obtain and authenticate a **fresh** authoritative watermark, verify continuous history from the backup boundary through that watermark, and apply every applicable suppression throughout lineage. A signed but replayed old head is not proof of freshness; use an authenticated current authority and anti-replay/monotonicity checks. Coordinate subsequent revocations with retrieval/admission so a newly revoked record cannot slip through a stale snapshot.

If the current watermark or continuous history cannot be established, keep affected learning retrieval/export/promotion disabled and show an actionable blocker; do not infer safety from an empty restored journal or a locally cached old watermark. An operator may use a proven clean baseline with learning disabled where policy permits. Test deleting material after backup, restoring the old set, journal gaps or unavailability, and revocation racing with retrieval.

Learning state carried through Temporal rollover is bounded references/watermarks, not the complete memory corpus or experiment history. Preserve unresolved experiment/promotion receipts and account reservations under existing recovery retention rules.

## 10. Web management and observability

Add **Learning** to the control-plane navigation:

| View | Required information/actions |
|---|---|
| `/learning` | Eligible/quarantined/stale/revoked records, pending experiments/promotions, observed benefit versus inconclusive results, budget |
| `/learning/experiences/:id` | Source tree/receipts, facts vs hypotheses, project scope, disclosure class, lineage, validity, revoke/delete workflow |
| `/learning/candidates/:id` | Baseline/candidate semantic diff, affected skills/models/projects, evidence/counterexamples, requested capability changes, originating run and admitted meta-project/spec/task references |
| `/learning/experiments/:id` | Frozen split/evaluator/model identities, baseline/candidate paired results, excluded-case reasons, uncertainty, compatible usage, progress/receipts |
| `/learning/promotions` | Exact approval target/report/base revision, canary scope, regressions, revocation and rollback history |

On each run/task inspector show `memory used` with snapshot/record IDs and selection reasons, pinned skill/config/model, learning opt-out, and any revocation. A chart may compare actual measured outcomes, never fabricate a rising intelligence score.

The models UI separates **model profile** from **agent harness**. A switch previews compatibility, disclosure/accounting changes, affected learned-strategy cohorts, and whether a fresh-session handoff is needed. A memory-writing animation is not evidence that the underlying model trained itself.

Events include `experience.recorded`, `learning.quarantined`, `memory.eligible`, `memory.retrieved`, `memory.revoked`, `learning.diagnostic.bundle.created/classified`, `learning.candidate.proposed`, `experiment.started/completed`, `promotion.requested/decided`, and `learning.regression.detected`. Use existing source deduplication, schema validation, safe payload bounds, per-project SSE replay and audit. Events contain metadata/references, not raw restricted memory or holdout answers.

## 11. Delivery plan

| Existing phase | Learning/model increment | Evidence |
|---|---|---|
| 0 | Select and prove a software-development runtime for one disposable user-project task; establish model-access and isolation contracts | Authorized direct Copilot provider/model, full tool mediation and safe checkpoint proof for the selected product runtime |
| 1-3 | Capture existing source/outcome references and version provenance | No new behavior changes; deterministic fixtures only until independent verdicts exist |
| 4 | Independent outcome ingestion; bounded within-task reflection; candidate/experiment schemas | Self-rated success cannot create eligible behavioral learning |
| 5 | Learning job recovery, budget priority, revocation/deletion and independently current suppression-history foundations | Crash, unknown usage, stale writer, post-backup deletion and missing-history restore cases |
| 6 | Activate the separately proven Hermes improver and the software-development roles for authorized meta-project work; add scoped retrieval, Spec Kit-governed agent/factory candidates, paired evaluation, human promotion, Learning UI and model-switch cohort checks | Separate Hermes/broker/Pi compatibility proof; user/meta-project isolation; provenance -> meta-project SDLC -> protected experiment -> reviewed future version -> monitored run; failed/stale approvals and negative-transfer/rollback scenarios |
| 7 | Optional advanced retrieval, richer search algorithms and separately approved provider additions | Evidence they solve a measured need; no mandatory graph/vector or weight-training stack |

Learning defaults off until eligibility, disclosure, evaluation and shared-budget controls are enabled. Capture approved metadata earlier; do not bootstrap confidence from unverified model reports. Start with one repeated failure class and one candidate delta, not continuous unrestricted rewriting.

Acceptance scenarios: duplicate source event; poisoned log; unsupported model swap; stale fact after base change; contradictory evidence; same-incident duplicates; holdout access attempt; test-deleting candidate; harmless baseline beating a clever candidate; inconclusive small sample; model change invalidating strategy evidence; revoked memory already in context; deletion/restore suppression; interrupted promotion; unknown metering; and self-enhancement unable to change the live factory.

All improvement claims remain pending measurement. The system can become more effective through accumulated verified experience without claiming perpetual autonomous progress or unrestricted self-modification.

# Architecture: observable software factory

Status: implementation proposal. Scope and runtime constraints are confirmed; technology choices and numerical targets are recommendations until Phase 0 proves them.

## 1. Product and design principles

The factory's web UI accepts user requirements, analyzes them, resolves blocking ambiguities, and produces a versioned specification with explicit acceptance criteria. The default development methodology for both the factory itself and software built by the factory is **Spec Kit**, through the same reviewed, version-pinned methodology contract. After the user approves the specification (or uses an explicitly configured auto-handoff policy), software-development agents take it through planning, implementation, verification, review, bounded repair, integration, and delivery evidence. Its normal v1 output is a **ready-for-human-review pull request**, not an automatic merge or production rollout. Hermes separately diagnoses and proposes improvements to the factory using governed telemetry; it does not implement ordinary user projects.

Support two entry paths:

- **Existing repository:** snapshot a base revision, discover conventions and tests, reproduce the requested behavior, then make a minimal change.
- **Greenfield:** turn a specification into acceptance criteria, choose an approved project template, scaffold in a fresh workspace, then use the same implementation/verification pipeline. A `pr_ready` objective first requires an operator-provisioned supported repository and existing base commit. An explicitly selected `local_only` objective may export an evidence bundle without a remote; never create a repository or change the objective silently.

Generic means extensible project packs and tools, not that any language or product can be built reliably from day one. Initially certify TypeScript web/API/CLI and Python API/CLI packs; unsupported projects may be inspected but cannot be reported verified.

Principles:

1. Separate durable orchestration, agent harness, model access, and learning; reuse a suitable harness without locking models to it.
2. Make progress and failures observable from the first vertical slice.
3. Keep approvals, budgets, and permissions in deterministic code, not prompts.
4. Treat generated code, repository instructions, dependencies, and tool output as untrusted.
5. Require executable acceptance evidence, not agent claims of completion.
6. Bound retries, parallelism, tokens/credits, runtime, disk, and network.
7. Prefer a modular monolith with separate execution boundaries over an early microservice mesh.
8. Reuse published patterns with attribution and license review; do not combine ten frameworks.
9. Engineer feedback loops explicitly: each loop has authoritative observations, a bounded intervention, independent exit criteria, recorded outcomes, and a safe stop condition. The in-run SDLC repair loop and cross-run factory-learning loop are separate control loops.
10. Use the same Spec Kit methodology for factory-development work and user-project work. The factory eventually develops its own future versions and development agents as a separately admitted meta-project; the live installation never rewrites or approves itself.

Research rationale and source links are in [the landscape](research/github-landscape.md). Copilot-specific source evidence is retained as [historical research](copilot-integration.md); current model access is specified in [model/runtime contracts](model-runtime.md). The detailed, proposed operating contract is in [autonomous operation and recovery](autonomous-operation.md).

**Build-versus-fork decision:** own the small factory control plane and use replaceable agent/model adapters. Per the user's clarification, **Hermes is the dedicated agent for proposing improvements to the factory itself**, not the harness selected for software-development agents that work on user projects. The latter remains an open runtime decision. Evaluate Pi's direct Copilot provider inside the trusted admission broker for either runtime, subject to separate authorization, compatibility, disclosure, usage and recovery proof. LiteLLM is removed from the factory design. Run Hermes's factory-improvement worker separately from product-development workers and the live control plane. Keep learning evidence/promotion and memory authority in the factory, not Hermes mutable profiles. Do not fork Vibe Kanban as the foundation (explicit sunset notice), depend on SWE-agent as a new core (upstream development shift), or rely on Ruflo's named Copilot adapter package (absent at the inspected revision). OpenHands and ChatDev remain valuable design references, not verified drop-in replacements.

## 2. Logical architecture

```mermaid
flowchart TB
    U[Operator / reviewer] --> UI[React web UI: requirements intake and observability]
    UI -->|auth, commands, queries, SSE| WAPI[Fastify API]
    WAPI -->|authorized account connection| CS[Trusted credential service]
    CS --> SEC[(OS-protected secret store)]
    GH[Optional GitHub webhooks] -.-> WAPI
    WAPI --> DB[(PostgreSQL: domain records, event ledger, outbox)]
    DB --> I[Command outbox dispatcher]
    I --> T[Temporal: durable run workflows]
    T --> W[Workflow and activity workers]
    W --> METH[Reviewed Spec Kit methodology adapter and pinned artifacts]
    METH --> ART[Artifact service]
    W --> AH[Product-agent host]
    AH --> HAR[Software-development harness adapter: selection pending]
    HAR --> MA[Trusted model-admission broker]
    MA -->|authorized provider credential read| CS
    MA --> PI[Pi Copilot provider: proposed broker integration]
    PI -.->|model-specific protocol| MODEL[Authorized Copilot models: route unproven]
    AH --> TB[Policy and tool broker]
    TB --> SX[Isolated code execution sandbox]
    TB --> ART
    DF[Approved dependency artifact broker] -->|integrity-checked offline inputs| SX
    W --> VC[Independent verifier controller]
    VC -->|candidate invocation| TB
    VC -->|bounded candidate output and observed outcome| AR[Separate isolated assertion runner]
    AR -->|structured assertion results| VC
    W --> GHB[Typed GitHub broker]
    GHB -->|branch, PR and bounded polling| GIT[Branches / pull requests / checks]
    W --> CHK[Separately credentialed check publisher]
    CHK --> GIT
    W --> LW[Governed learning / factory-improvement workflow]
    LW -->|admitted meta-project work| W
    DB -->|policy-filtered telemetry and outcome views| LW
    LW --> HM[Hermes factory-improvement agent: isolated meta-project only]
    HM --> MA
    HM --> TB
    HM -->|staged proposal and candidate references| LW
    AH -->|runtime observations| ING[Authenticated event ingestion]
    LW -->|Hermes observations| ING
    TB -->|sandbox observations and tool receipts| ING
    VC -->|verification receipts| ING
    W -->|workflow state| ING
    ING --> DB
    DB --> PROJ[Projector / SSE replay]
    PROJ --> WAPI
    ART --> FS[(Local content-addressed artifacts)]
    W --> OT[OpenTelemetry collector]
    AH --> OT
    WAPI --> OT
```

**Trust boundaries:** dashboard/API, trusted credential service and secret store, durable orchestration, the selected software-development worker, the separately scoped Hermes factory-improvement worker, trusted model-admission broker, independent verifier controller and assertion runner, check publisher, privileged sandbox manager, and untrusted code sandboxes are distinct. The broker/provider and model arrows are prospective: no route has yet satisfied the required credential and request-mediation boundaries. Diagram arrows denote data flow, not unrestricted network access. Software-development runtimes and factory services emit normalized, trace-correlated lifecycle, model/tool, verification, failure, and outcome telemetry into the durable event ledger. The learning workflow exposes only policy-filtered, project-scoped diagnostic views to Hermes; it must retain negative/blocked/unknown outcomes and explicit telemetry gaps, while excluding secrets, hidden reasoning, and unapproved raw content. Hermes runs only on a factory-improvement meta-project; it does not take ordinary user-project implementation tasks. It can stage a candidate or factory bug-fix proposal under a distinct, narrower policy. The same software-development roles can implement an admitted factory change only in a separately authorized, isolated factory meta-project; they do not inherit Hermes's identity or broad factory access. Neither worker can modify the running installation, live verifier, supervisor, credentials, or active policy. The UI facilitates an explicitly authorized account connection; the trusted service stores provider credentials, and only the broker may read them. Neither agent runtime can reach Copilot directly. The broker enforces runtime/role identity, model binding, stop/fence, final-payload disclosure, and per-physical-request budget admission. Neither sandbox nor preview can reach PostgreSQL, Temporal, the host daemon, agent credentials, or Copilot. Any auxiliary inference path that cannot use the broker is disabled.

## 3. Recommended stack

| Layer | Initial choice | Reason and boundary |
|---|---|---|
| Language | TypeScript strict control plane; isolated workers for the selected product harness and Hermes meta-agent | Shared API/event/schema types; separate runtime/process identities and replaceable adapters |
| Workspace | npm workspaces | Small monorepo; no new package manager needed |
| Web control plane | React + Vite, shadcn primitives, TanStack Router/Query/Table, React Hook Form/Zod | Management/configuration plus monitoring; API owns authority, commands, and SSE |
| API | Fastify + JSON Schema/Zod validation | Typed boundaries, explicit errors, generated OpenAPI |
| Workflow | Temporal TypeScript SDK | Durable timers, dependencies, cancellation, human waiting, restart recovery |
| Development methodology | Spec Kit, via a reviewed and pinned factory methodology adapter | Same spec/plan/task lifecycle for factory and user projects; not the controller, verifier, agent runtime, or a grant of tool authority |
| Persistence | PostgreSQL | Domain data, event ledger, effect ledger, quotas, outbox, search |
| Product software-agent harness | Open decision; select a conforming adapter for the user-project roles | Must pass tool/disclosure mediation, isolation, recovery, observability and model compatibility gates; no assumption that Hermes is selected here |
| Factory-improvement agent | Hermes selected for isolated meta-project work | Separate worker, identity, model profile, tool scope and telemetry; consumes governed product-agent diagnostic telemetry and may stage revisions for any role's prompts/configuration or factory bug fixes, never self-promote, merge, or deploy |
| Model access | Trusted broker embeds Pi's direct Copilot provider; a broker-side adapter may serve Hermes | The factory has not tested account authorization, policy side effects, models, tool fidelity, credentials, disclosure, physical attempts or fallback behavior |
| Learning | Factory-owned evidence, scoped retrieval, bounded experiments; Hermes proposes improvements | No weight training or unreviewed live self-modification; independent promotion |
| Sandboxes | Dedicated Docker/OCI execution pool, rootless where supported | Practical single-host baseline; default task network is none; containers are not hostile multi-tenant isolation |
| Artifacts | Content-addressed local volume behind `ArtifactStore` | Simple installation; replace with S3-compatible/blob storage later |
| Streaming | SSE for server-to-browser events; HTTP for commands | Reconnect/replay naturally; no bidirectional socket needed in v1 |
| Instrumentation | OpenTelemetry; optional collector + Prometheus/Grafana/trace backend | Standards-based operations, not the factory's source of truth |
| Testing | Vitest + Playwright + real PostgreSQL/Temporal integration tests | Contract, recovery, workflow, and UI verification |

Temporal is an intentional operational dependency. A basic database queue is smaller initially but would make the project implement lease renewal, durable waiting, cancellation, DAG recovery, and workflow versioning itself. Do not add LangGraph alongside Temporal at first. LangGraph is a viable alternative for graph-centric Python agents, but the selected harness already owns the inner loop. Record a Phase 0 ADR if actual operations constraints invalidate Temporal. Use PostgreSQL for both Temporal persistence and its required Visibility store initially; monitor query performance instead of assuming this choice scales indefinitely. Temporal documents [PostgreSQL Visibility support](https://docs.temporal.io/self-hosted-guide/visibility/postgresql) and recommends evaluating other stores for higher-volume workloads.

Use the Temporal development server only for development. A sustained self-hosted installation uses supported Temporal Server deployment, matching schema migrations, persistence, backups, and private networking. Its Web UI complements, but does not replace, the agent dashboard. See [Temporal execution](https://docs.temporal.io/workflow-execution), [self-hosted deployment](https://docs.temporal.io/self-hosted-guide/deployment), and [LangGraph persistence](https://docs.langchain.com/oss/python/langgraph/persistence).

### Full management frontend

The [frontend design](frontend.md) extends the monitoring dashboard into onboarding, repository admission, run management, reviewed skill/pack inventory, model profiles, budgets, versioned configuration, and operations. [Frontend source research](research/frontend-landscape.md) motivates a custom SPA rather than a fork of an agent platform or a CRUD framework.

Configuration is a backend domain object: revision-controlled drafts, digest-bound validation/impact reports, immutable bundles, atomic compare-and-swap activation/audit/outbox, and explicit desired/applied service revisions. New admissions pin exact versions; running work retains its pins subject to explicit live narrowing restrictions. Rollback creates a newly validated version, not history rewriting. Neither a form submission nor an activation can override mandatory safety floors or enable factory merge/production deployment.

### Project folders and configuration isolation

Every project has a dedicated factory-managed, non-overlapping folder under an operator-approved installation data root, identified by an opaque project ID rather than a user-supplied path. The logical layout is:

```text
projects/<project-id>/
  config/        immutable, read-only materializations of that project's active/pinned configuration
  runs/<run-id>/ isolated task workspaces and session references
  checkpoints/   project-scoped recovery snapshots
  artifacts/     project-scoped evidence and outputs
```

PostgreSQL remains the authoritative source for configuration revisions, activation, policy and audit; `config/` holds generated snapshots/references, never independently writable configuration. Edits go through the project's draft/validation/activation workflow. Each project can select its own repository/base, prompts, model profiles, skills, disclosure rules, budgets and resource limits within installation-wide safety floors and factory-shared account limits. Account-wide enforcement is claimed only with a proven shared limiter or exclusive reservation. A change affects only that project's future admissions unless a separately authorized global restriction applies. No credentials or secret values are written to project configuration files.

Allocate project roots without path traversal, symlink escape, overlapping roots or shared writable mounts. A task sandbox receives only its own task workspace and explicitly authorized inputs, never the projects root or another project's files. Product-agent sessions, homes, checkpoints, logs, artifacts and learning retrieval are project-scoped. The Hermes factory-improvement agent has a separate factory meta-project and cannot access user-project workspaces unless explicitly granted sanitized evidence through a scoped interface. The API, database, model broker and scheduler may be shared only with enforced runtime/project identity and authorization. Immutable shared dependencies must not expose another project's content. Git access uses a separate trusted checkout, not a mount of a user's original repository. Same-repository projects still use separate workspaces and serialize shared remote-ref effects. Folder separation is an isolation requirement for the single-operator installation, not a claim of hostile multi-tenant security.

Keep the browser a typed client of the existing API. It never directly accesses the SDK, Temporal, PostgreSQL, or sandbox manager. These frontend additions are unimplemented and were not part of the earlier independent reviews.

### Self-learning and model independence

The [model/runtime design](model-runtime.md) leaves the user-project software-agent harness open and selects Hermes only for the separate factory-improvement agent. Pi's direct Copilot provider is the model-access candidate inside the factory broker, pending separate compatibility and authorization proof. New runs pin their agent-system, model/profile, harness/provider versions. Each role profile pins prompt and skill revisions, model capability limits, context/output ceilings, tools, and budget. Every primary and auxiliary inference call must pass the broker, approved provider route, disclosure check, budget reservation, and telemetry correlation. An in-run model change pauses and reconciles work, then uses a provider-neutral fresh-session handoff and a new attempt without resetting budgets or effect history.

The [self-learning subsystem](self-learning.md) consumes normalized, trace-correlated telemetry and independently recorded outcomes from software-development agents, including failures, retries, verification findings, and delivery results. Hermes analyzes this governed evidence for both improvement opportunities and factory defects, then stages evidence-linked revisions to any software-development agent's prompt/configuration or a factory-code bug fix. It reads sanitized, scoped telemetry through the learning service, not raw runtime stores or secrets. Approved deterministic rules may admit verified factual observations for retrieval; behavioral/configuration/code changes require independent evaluation and human-reviewed immutable promotion. Factory-code fixes use isolated branches and human-reviewable PRs, never self-merge or live self-update. Learning models/judges share the same factory-enforced account budget; other-client consumption remains unknown unless a shared limiter is proven.

Add experience/candidate/experiment/memory-snapshot/promotion records to PostgreSQL and bounded learning jobs to Temporal; reuse existing artifacts, policy, audit, event, and effect services. Do not adopt a separate memory product/database or RL stack unless a measured need justifies it. Memory is independent of harness-private session files. Scope, disclosure, provenance, validity, revocation/deletion lineage, protected holdouts, and model-transfer uncertainty are explicit contracts.

These are new unimplemented proposals and have not undergone the earlier independent reviews.

## 4. Component responsibilities

| Component | Owns | Must not own |
|---|---|---|
| API | Identity, authorization, idempotent commands, queries, SSE, webhook verification | Running repo code or holding a workflow in an HTTP request |
| Credential service | Write-only operator submission, protected versioned secret storage, scoped broker reads and revocation | Returning secrets to the browser or exposing them to agents/sandboxes |
| Workflow coordinator | Stage transitions, task DAG, retry decisions, timers, approvals | Nondeterministic SDK/network/filesystem calls in workflow functions |
| Methodology adapter | Pinned Spec Kit profile, artifact import/export and conformance to factory schemas | Granting tools, running unreviewed scripts/hooks, approving itself, or treating generated task status as a verification verdict |
| Activity worker | Dispatch, supervision, effect reconciliation, evidence collection | Unbounded model loops or unrestricted credentials in child processes |
| Agent host | Harness/model binding lifecycle, role/profile invocation, runtime-to-factory events | Direct repository execution, provider credentials, unreviewed context/skill activation, hidden provider fallback |
| Model-admission broker | Authenticate attempt, enforce stop/fence, classify final payload, pin binding and reserve each physical request | Trusting worker-supplied policy, hidden retries, credential exposure to Hermes |
| Learning service | Evidence eligibility, scoped retrieval, sanitized diagnostic telemetry views, candidate/experiment lifecycle, promotion receipts | Self-grading authority, live policy/code changes, direct merge/deploy |
| Tool broker | Tool schemas, capabilities, path/network policy, execution receipts | Trusting a prompt or tool name as authorization |
| Sandbox manager | Create/stop/inspect a named execution environment | Accepting arbitrary Docker API requests from agents |
| Host supervisor and local interlock | Independently watch owned process/container IDs, stop intent and local lease deadlines; stop or isolate expired writers and report uncertain quiescence | New admissions, changing policy or treating a signal as proof that remote effects stopped |
| Verifier controller | Launch pinned black-box assertions, own verdicts and publish digest-bound receipts outside candidate control | Running candidate code with verifier authority or accepting candidate-authored verdicts |
| Dependency artifact broker | Fetch only authorized integrity-pinned inputs and stage them for offline use | Arbitrary package scripts, unbounded destinations or sandbox credentials |
| GitHub broker | Fixed repository operations, webhook reconciliation, PR effects | A generic authenticated HTTP or shell tool |
| Check publisher | Publish approved receipt-bound checks with a separate identity | Branch writes, model-selected verdicts or bypass of remote rules |
| Event ingestion | Authenticate trusted producer identity, validate event permissions/provenance and preserve observations | Accepting sandbox/runtime claims as authoritative workflow, verification or effect state |
| Projector | Read models, event cursor, dashboard aggregates | Inventing progress from log text |
| Artifact service | Upload validation, hashing, authorization, safe downloads | Executing generated HTML or trusting filenames as paths |

All components can be packages in one repository. API, workers, agent host, and sandbox manager run separately for failure/credential isolation, not because each needs a public service API.

## 5. Requirements-to-SDLC lifecycle

The UI preserves the user's submitted requirements separately from agent-authored analysis/specification. Intake analysis may ask durable clarification questions; the resulting spec is versioned, linked to source requirements and proposed acceptance evidence, and reviewed before an explicit handoff. The handoff pins the exact specification, acceptance manifest, project constitution and methodology-profile digests to one durable run. The software-development agent roles then execute the SDLC; Hermes does not work on the user's project. Policy-configured auto-handoff, if enabled, is explicit and auditable rather than implicit.

### Shared Spec Kit methodology

The user-selected default is the same [Spec Kit](https://github.com/github/spec-kit) spec-driven process for developing the factory and for projects developed by the factory. One factory-owned `MethodologyProfile` and adapter contract maps its reviewed constitution, specification, clarification, plan, tasks, consistency analysis, implementation and convergence practices to the durable workflow. A project may have its own domain constitution and requirements, but it does not get a different safety floor or an implicit alternate workflow. Other methodologies or importing a non-Spec Kit project are future explicit, reviewed adapter choices; never silently fall back if the default is unavailable. The upstream toolkit offers Copilot integration and customizable processes; actual adapter compatibility and safe automation remain **unproven** here.

| Stage | Shared artifacts and gates |
|---|---|
| Constitution and intake | Bind an operator-reviewed project constitution to immutable installation-wide safety floors; preserve original request and source provenance. Constitutions are guidance, not enforcement. |
| Specify and clarify | Produce a versioned Spec Kit-compatible spec with scoped requirements, assumptions and traceable acceptance criteria. Blocking ambiguities go to the human decision inbox. Approval binds the exact spec, acceptance manifest, constitution and methodology profile. |
| Plan and tasks | Propose a versioned plan and dependency-ordered Spec Kit-compatible task artifact, including testing obligations. A separate reviewer and deterministic schema/DAG/scope checks validate the mapping before dispatch. |
| Analyze and implement | Compare the spec, plan and tasks for inconsistencies; address findings through bounded revision. Execute admitted tasks through factory brokers; preserve evidence and checkpoints. |
| Converge and verify | Produce a factory-owned Spec Kit-compatible consistency/convergence report as advisory evidence for gaps, then independently verify the approved acceptance manifest, review findings, integrate and reverify the final tree. A completed task, clean analysis, or model-reported convergence never establishes a passing verdict by itself. |

The factory owns typed, versioned domain records and an artifact manifest; Spec Kit files are content-addressed, reviewable **projections/imports**, not an independent authority. Track request/decision -> requirement -> criterion -> plan/task -> authoritative check -> receipt. Each criterion needs a source or explicit reviewed decision; tasks must map to criteria or have a justified enabling purpose; each required criterion needs an authorized assertion or validated pack transformation. Imports and user edits become staged revisions, with provenance, schema validation and human review when intent or scope changes. A change to a spec, constitution, plan or task invalidates affected approvals, descendants and verification evidence; a plan revision cannot change an approved spec or reset cumulative budgets.

The handoff pins an initial acceptance-manifest revision containing the approved criterion IDs, provenance, intended evidence and an explicit assertion-binding status for each criterion. Bindings may still be `pending` at handoff, so planning can identify a suitable check; this is not permission to implement. Before any code-mutating task, every criterion relevant to that task must have an operator-supplied/reviewed assertion or an approved pack's deterministic transformation of an explicit machine-checkable criterion, with its exact digest and authorized execution policy. Add or change bindings only through an authorized, immutable manifest revision; it cannot change the approved criteria or weaken an existing gate. Missing or ambiguous bindings remain `needs_input`/`blocked`. Freeze all required bindings before final acceptance; later changes invalidate affected evidence.

For the selected upstream profile, map the conventional `.specify/memory/constitution.md` and `specs/<feature>/{spec,plan,tasks}.md` files, plus applicable checklists and analysis/convergence output, into this manifest. Preserve exact original bytes and source locations; derive the authoritative typed graph only after validation. The default durable copy is the factory's project-scoped artifact store and ledger. Committing approved projections into a user repository is an explicit, scoped delivery choice, not a second authority or an unapproved write. Upstream describes multiple persistence patterns and [does not select a default](https://github.com/github/spec-kit/blob/12e58928163c65c714f830e203cf5e37b6a35c55/docs/how-to/persisting-specs.md).

Each run pins the selected Spec Kit release/source identity and reviewed template content digests, adapter and schema version, project constitution, original input, spec and acceptance manifest. Any instruction, script, extension or hook later enabled also needs its own reviewed digest. Plans and task artifacts are pinned as independently reviewed revisions when they become available; they need not exist at spec handoff. PostgreSQL owns accepted revisions and approval/command state; content-addressed storage owns artifact bytes and digests, and Temporal owns ordering. Publication uses the existing idempotent staged-artifact/ledger protocol with reconciliation on crash; missing bytes, mismatched hashes, stale approvals or an unknown outcome block dispatch. Project-authored files, checkboxes and model summaries cannot silently authorize a run.

Spec Kit is a methodology layer, **not** an autonomous runtime, security boundary, independent verifier, or source of Copilot entitlement. For v1, use reviewed, hash-locked upstream templates as data with factory-owned, reviewed instructions and artifact I/O; apply the same profile to human-supervised bootstrap and factory-built projects. Do **not** execute the upstream CLI, scripts, workflow runner, Copilot dispatcher, hooks, extensions, presets, catalogs or MCP server, or inherit their permission grants. Adapt command instructions deliberately rather than feeding unreviewed upstream executable directives to an agent. Retain the upstream MIT license notice with any vendored files. This is a Spec Kit-compatible methodology adapter, not a claim that upstream tooling ran. Enabling any executable upstream component later requires a separate reviewed decision and proof of broker/sandbox mediation; no dynamic install, arbitrary host shell, untracked subagents or bypass of disclosure, budgets, human decisions or required tests.

**Selected source baseline, not yet installed or proven:** stable Spec Kit [`v1.4.5` at commit `6ba8beefff8d6408cadd62038e92d459093e33a8`](https://github.com/github/spec-kit/tree/6ba8beefff8d6408cadd62038e92d459093e33a8), published 2026-11-25. The inspected tag is unsigned and the GitHub release is not immutable; neither the tag nor source review substitutes for capturing and checking per-file digests and retaining the reviewed bytes. The upstream [task template](https://github.com/github/spec-kit/blob/6ba8beefff8d6408cadd62038e92d459093e33a8/templates/tasks-template.md) calls tests optional unless requested; that conflicts with the factory's mandatory independent acceptance checks. The reviewed factory adaptation must explicitly override and test this instruction, rather than passing it through as an agent directive. The [bundled workflow](https://github.com/github/spec-kit/blob/6ba8beefff8d6408cadd62038e92d459093e33a8/workflows/speckit/workflow.yml) covers specify, review gates, plan, tasks and implement, but does not supply the factory's complete clarification, consistency, convergence or independent-verification loop. Its [Copilot integration](https://github.com/github/spec-kit/blob/6ba8beefff8d6408cadd62038e92d459093e33a8/docs/integrations/copilot.md#runtime-events-and-workflow-permissions) documents `--yolo` by default for headless dispatch. The [core documentation](https://github.com/github/spec-kit/blob/6ba8beefff8d6408cadd62038e92d459093e33a8/docs/overview/core.md#environment-variables) explicitly allows feature-directory overrides outside the project root and describes a shared current-feature pointer that concurrent work can overwrite. The v1 adapter must allocate run-scoped feature identities itself, reject escapes, symlinks and special-file destinations, and never rely on that pointer. Use descriptor-relative no-follow operations **and** prevent untrusted relocation, replacement or mounting of the opened tree through trusted parent ownership or verified writer quiescence. An already opened directory can be moved outside the root; descriptors alone do not prevent that or establish hard-link provenance. Reject unsupported hard links and mount crossings, and operate on an authorized immutable snapshot when those invariants cannot otherwise be maintained. Git initialization/branching is an optional upstream extension; all factory Git operations remain brokered. Source inspection is not proof of installed or safe integration.

**Bootstrap:** the factory cannot develop itself before its runtime exists. Human-supervised coding uses the same reviewed Spec Kit methodology and the existing design/requirements as authoritative input, recording any manual or unsupported steps explicitly. After the isolated meta-project, independent verifier, controlled Git path, and recovery/promotion gates are proven, a prior reviewed factory version can execute future factory and agent changes as a normal Spec Kit-governed meta-project. Neither the toolkit nor that self-hosting loop is installed or proven in this planning workspace.

### Loop-engineered factory workflow

The overall factory is a feedback system composed of two deliberately separated control loops:

- **Per-request SDLC loop:** user requirements -> analysis/clarification -> versioned spec and acceptance criteria -> approved handoff -> plan/decompose -> implement -> independent verify/review -> repair against the original failing evidence when warranted -> verify/review again. Iteration is limited by the run's approved attempt, time, and usage budgets. Passing gates lead to final-tree integration/reverification and PR-ready evidence; exhausted, unsafe, ambiguous, or unverified work stops visibly with evidence.
- **Cross-run factory-learning loop:** normalized runtime/broker/verifier/delivery telemetry -> provenance, scope, disclosure, and outcome checks -> Hermes diagnosis -> enhancement or bug-fix proposal -> policy-admitted factory meta-project using the same Spec Kit SDLC -> staged profile/skill/agent-code/factory-code candidate -> isolated, protected evaluation -> independent report -> exact human approval -> versioned future configuration or human-reviewed factory PR and separately controlled release -> regression monitoring and rollback/revocation. It changes future admissions only; it cannot change the active run or approve itself.

Telemetry is the feedback channel between these loops, not a bypass around them: the SDLC loop emits observations and independently verified outcomes; Hermes proposes a systemic fix; an admitted meta-project runs the same methodology and may use development agents to implement future factory or agent changes; only a verified, reviewed, promoted future version feeds back into later SDLC runs. Hermes owns diagnosis and proposal, not self-approval. Each meta-project has an origin/lineage, independent scope and budget; deduplicate incidents and bound queued candidates, retries and depth so feedback cannot create an uncontrolled recursive swarm. No candidate, no evidence, insufficient budget or a failed gate is a valid stop.

```mermaid
flowchart TB
    U[User requirement or admitted factory improvement] --> A[Analyze and clarify]
    A --> S[Spec Kit compatible spec and acceptance criteria]
    S -->|approved spec and methodology pins| D[Discover or scaffold]
    D --> P[Spec Kit plan and tasks / validated DAG]
    P --> CA[Analyze consistency]
    CA -->|gaps| P
    CA -->|validated| I
    I[Implement in isolated workspace]
    I --> V[Independent verification]
    V --> R[Independent review]
    R --> G{Required gates pass?}
    G -->|No; safe repair remains| F[Bounded repair from finding / failing receipt]
    F --> I
    G -->|Exhausted, ambiguous or unsafe| B[Block with evidence and next action]
    G -->|Yes| T[Integrate and reverify final tree]
    T --> DELIV[PR-ready evidence]
    DELIV -->|user project| H[Human merge decision / separately controlled release]

    I --> E[Durable normalized telemetry]
    V --> E
    R --> E
    T --> E
    DELIV --> E
    E --> Q[Learning service: validate, scope, redact, reconcile gaps]
    Q --> X[Hermes diagnoses trends, defects and opportunities]
    X --> C[Propose agent or factory improvement]
    C --> ADMIT{Meta-project admission within policy and budget?}
    ADMIT -->|yes: shared methodology| A
    ADMIT -->|no| B
    DELIV -->|meta-project candidate| Z[Isolated independent evaluation]
    Z -->|Fail, regress or inconclusive| N[Record result; retain baseline]
    Z -->|Pass| M[Exact human review and approval]
    M -->|Profile / skill| W[Immutable version for future runs]
    M -->|Factory code| PR[Human-reviewed factory PR and separately controlled release]
    W --> U
    PR --> U
```

The diagram is a target workflow, not an assertion that telemetry, Hermes, evaluation, or UI integration is implemented. An outcome without authoritative receipts remains unknown; an unknown outcome cannot trigger an automatic repair, learning admission, or success transition.

```mermaid
flowchart LR
    A[UI: user requirements] --> B[Analyze and clarify]
    B --> C[Versioned spec and acceptance criteria]
    C -->|approved exact digest| D[Discover or scaffold]
    D --> E[Software-agent planner / task DAG]
    E --> F[Isolated implementation]
    F --> G[Deterministic verification]
    G --> H[Independent review]
    H --> I{Gate passed?}
    I -->|No, repair budget remains| F
    I -->|Yes| J[Integrate and reverify final tree]
    I -->|No, exhausted or unsafe| K[Blocked / failed with evidence]
    J --> L[PR and evidence bundle]
    L --> M[Human merge decision]
    M --> N[Separate release/deploy decision]
```

### Run, task, and approval states

Use state and stage as separate fields:

- Run state: `queued | running | recovering | paused | waiting_input | blocked | succeeded | failed | cancelled`.
- Intake/spec state: `draft | analyzing | waiting_input | spec_ready | approved | handed_off | rejected`.
- Run stage: `intake | discovery | specification | planning | implementation | verification | review | integration | delivery`.
- Task state: `pending | ready | running | awaiting_verification | recovering | retry_wait | waiting_input | blocked | succeeded | failed | cancelled | superseded`.
- Run/task control: `none | pause_requested | cancel_requested`; local writer quiescence: `active | unknown | confirmed`. These are independent of workflow stage and external-effect reconciliation.
- Approval state: `pending | approved | rejected | expired | superseded`.
- Worker liveness: `healthy | stale | lost`; never infer completion from a lost heartbeat.

`waiting_input` references a versioned question or sensitive-operation request. `blocked` includes structured reasons such as authentication, quota, unsupported stack, ambiguity, infrastructure outage, or exhausted repair attempts.

`recovering` prevents new effects until storage, ownership, harness state, and external outcomes are reconciled. A run may return to its interrupted stage only after policy and prerequisites are revalidated; otherwise it becomes blocked with a specific recovery condition. A cancellation request with an active or unknown writer is not `cancelled`: show the request and quiescence separately, keep the work nonterminal and block replacement writers. Do not mark a task `failed`, `cancelled` or `superseded` as stopped while its writer is active or unknown; keep it recovering or blocked with its pending outcome. Mark cancellation terminal only after required local quiescence and effect reconciliation; retain any separately authorized unresolved usage hold.

Persist intake source/revision, clarification questions/answers, specification revisions, criterion-to-source links, approval/auto-handoff decision, and the final handoff receipt. After handoff, the run reads its immutable spec snapshot; an edit creates a new revision and cannot silently rewrite the active agent context.

For the default `pr_ready` objective, run success means the required acceptance gates passed and a PR/evidence bundle was produced at a recorded head SHA. Pending merge approval is a **separate delivery action**; success does not mean merged or deployed. A local-only objective can return an export bundle at a fixed commit without a remote. The dashboard labels both distinctly.

If remote checks later fail or review feedback requires changes, record those observations against the original delivery. A separately authorized, bounded follow-up run may repair and reverify the PR, but it does not rewrite the terminal run's historical result or silently authorize new spend or merge.

Production execution is deferred. Its future release record references an immutable built artifact, commit SHA, environment, approval, and rollout result. A merge decision never implies deployment consent.

### Task decomposition and bounded autonomy

The planner produces a typed acyclic graph containing task objective, dependencies, file/component scope, input artifacts, test obligations, resource class, and completion conditions. Validate graph size, cycles, unsupported skills, privilege requests, and resource estimates before scheduling.

Every task pins a reviewed completion predicate and evidence requirements. A code task that has published an implementation candidate enters `awaiting_verification`; only the trusted controller can set `succeeded` after all required task-specific receipts are complete, current and passing for the exact candidate and predicate. Non-code tasks use their own approved schema/review/evidence predicate. Until a required verifier exists, the task remains waiting or blocked, and no dependent task may treat its candidate as complete. Task success is distinct from final integrated-tree acceptance and PR readiness.

Make the decision to run without human intervention explicit and reproducible. Before a code-mutating task is admitted, the controller records the pinned scope and inputs, effective authority, available independent completion checks, and remaining time/attempt/usage limits. Its deterministic result is `eligible`, `needs_input`, or `blocked`, with reasons and missing evidence. Ambiguous business intent, subjective decisions without an authorized acceptance method, scope changes, and requests for additional authority go to the human; a mandatory policy violation or unknown effect blocks rather than becoming an approvable exception. Model confidence and a passing test alone are not proof that the result satisfies all user intent. Read-only intake/clarification can produce a proposed specification before there is an approved spec, but it cannot mutate code or authorize delivery.

Planning and implementation form a bounded feedback loop. The repository analyst supplies baseline evidence, the architect/planner proposes a versioned DAG, and a separate reviewer challenges it before deterministic validation and dispatch. If the implementer discovers a gap, record the disproved assumption, evidence, affected tasks and options; checkpoint and pause affected work. Independent tasks may continue only if their inputs remain valid. Within approved scope and limits, replan and independently review the revision; invalidate affected descendants and stale verification. Local implementation defects instead use bounded repair and rerun the original check. Replanning shares the run's cumulative budgets and cannot reset attempts or deadlines.

Consult the human when intent or acceptance criteria are ambiguous, a change to approved scope or behavior is required, additional authority or budget is needed, or limits are exhausted. The [decision packet](frontend.md#human-decision-packet) explains the problem and authorized options with pros/cons and a recommendation, or explicitly states insufficient evidence. No response leaves affected work waiting. Unknown effects and mandatory safety violations block rather than become approvable exceptions; Hermes is not a user-project planner or implementer.

Support multiple concurrently developing projects, including simultaneous model-driven tasks once the selected account and product-agent runtime have passed the concurrency gate. Each project has its own queue, runs, product-agent sessions, workspaces, checkpoints, policies, budgets and evidence; a task cannot read another project's context or memory merely because both share a worker or account. The separate Hermes meta-agent has its own factory-project scope, profile, queue and budget. Build/test capacity is controlled separately from model capacity. Avoid spawning a fixed team for every request.

The initial safe setting is one active model task per account. The operator may configure a higher bounded value only after proving the actual authorized route, model/account rate and usage behavior, isolation and recovery under parallel load. There is no assumed GitHub concurrency entitlement or fixed project-count limit. Three repair attempts per task, two plan revisions and a total active-execution time budget with optional separate absolute expiry remain configurable starting points, not service guarantees.

### Cross-project scheduling and admission

Maintain durable per-project ready queues and use work-conserving round-robin among eligible projects; a blocked project must not occupy the scheduling turn. Within a project use deterministic ready order and enforce project/run task ceilings. A long-running task cannot be preempted merely to satisfy fairness: a waiting eligible project advances when a compatible slot becomes available. Do not promise bounded wait during outages, exhausted quotas, blocked effects or unbounded task execution. Learning work remains lower priority and shares the same resource and account limits.

Enforce distinct factory-shared active-task and physical-request concurrency ceilings per account, plus any verified model-specific limits, project/run budgets and host/worker CPU, memory, disk and sandbox caps. Treat the ceilings as account-wide only when all relevant clients share a proven limiter or the account is exclusively reserved; otherwise external-client usage is unknown. Canonicalize account identity across model aliases and broker instances so aliases cannot create extra factory capacity. Atomically admit against the relevant live stop/fence, slots and budget reservation; one physical upstream request has one reservation and tracked request identity. A task may wait for a request slot without holding a workspace mutation lock. Reducing a limit drains existing admissions without falsely claiming in-flight work stopped; no new admission may exceed the new limit.

Slot leases are durable and fenced. On worker failure or restore, reconcile the old session, writer and dispatched requests before reusing capacity. A locally expired lease alone does not prove a remote call has ended: retain an unknown request's capacity and usage hold until authoritative completion or a proven safe bound, otherwise block that capacity. Revalidate admission after recovery. Keep per-run integration writers independent, but serialize writes to the same canonical repository/ref or other shared target, reconcile remote outcomes, and invalidate stale base evidence. A project failure or cancellation releases only its own safely reconciled resources, not another project's.

## 6. Durability, ownership, and effect safety

### Sources of truth

- Temporal history owns execution ordering, timers, and workflow-local state.
- PostgreSQL owns accepted commands, versioned user requirement/specification revisions, approvals, capabilities, budget reservations, effect receipts, and durable application events/normalized telemetry.
- Accepted methodology/constitution pins and artifact-manifest revisions are durable domain records; generated Spec Kit files are content-addressed artifacts, never a competing mutable authority.
- Dashboard rows are rebuildable projections of durable events and reconciled workflow state.
- Published workspace snapshots, Git objects, and artifacts own actual code and verification inputs, addressed by immutable hashes.
- Harness session storage owns recoverable conversation history, not overall workflow truth.

Avoid dual-master execution state: the API does not directly set `task.succeeded`. It accepts a command and returns its ID. The workflow/activity records the eventual result, and the projection follows.

Event ingestion authenticates the *producer service*, not a payload-supplied `source` string. Sandboxes have no ingestion credential or route; the trusted tool broker captures their output as untrusted observations. Agent/Hermes adapters may publish only their permitted observational families, and model, tool and repository text cannot assert a task transition, verification verdict or reconciled effect. The responsible trusted controller commits each authoritative transition together with the domain state and validated receipt; the projector and learning eligibility consume that state, not untrusted claims with a matching event name. Authenticate and authorize service-to-service paths and reject spoofed event types, producer identities and cross-project references.

### Delivery semantics

Assume at-least-once delivery everywhere. An `Idempotency-Key` plus actor/project and payload digest prevents duplicate accepted commands. Persist commands and the workflow-start/signal outbox in one transaction. Retry dispatch with stable workflow/command IDs; workflows deduplicate command IDs. Preserve compact command/effect deduplication tombstones for the project lifetime even if detailed logs expire; retiring a project or restoring an older backup requires explicit reconciliation.

For external effects, store an intent in an effect ledger with a stable key, acquire a lease/fencing token, invoke the broker, then store a receipt. A crash between remote effect and receipt requires reconciliation against the remote system, not blindly repeating the call. Examples:

- PR creation: include a factory run marker; reconcile the exact repository/head/base/marker after timeout. A marker or empty search result alone is not a uniqueness guarantee; ambiguity blocks.
- Push: reconcile remote SHA against the intended commit.
- Patch application: compare expected base/tree hash before applying.
- Test job: retain a named job ID and manifest; reconnect or mark its result unknown.
- Merge: in v1 the human performs the action in GitHub; the factory observes but cannot execute it.

Exactly-once effects are not guaranteed by Temporal, the harness, a database transaction, or an idempotency hint alone.

### Long activities and recovery

Activities supervise a durable agent session/job ID and heartbeat progress. Model/tool network calls live inside activities or the separate agent host, never deterministic workflow code. A worker restart may reattach to a live agent host only after acquiring the session lease; it must not start a second writer. Configure bounded attempts and timeouts explicitly: Temporal's default activity retry policy has unlimited maximum attempts, and an activity heartbeat may be throttled or lost. Long-running TypeScript activities must heartbeat and observe cancellation. For mutating activities, use `WAIT_CANCELLATION_COMPLETED`, but do not infer process termination from an activity timeout or acknowledgment; independently confirm that the sandbox/runtime is quiescent before replacement. The local supervisor watches durable stop/lease state independently of Temporal heartbeats.

For each mutating sandbox operation, record intent, serialize workspace writers, quiesce the process tree, validate all workspace changes against task scope and protected-path policy, and durably publish the verified workspace snapshot and receipt before acknowledging the tool. Bind tool callbacks to the trusted session, attempt, and fence when the handler is created, never to model-supplied identity. An installation incarnation and monotonic lease fence guard local dispatch and publication, but cannot revoke a remote request already sent. After a restore, isolate the prior installation and issue a new incarnation so rolled-back counters do not reactivate old workers. If a host died, reconcile recorded tool effects first, then resume supported Hermes history with tools/permissions/skill policies reattached only if the pinned harness proves safe correlation and continuation. Otherwise use only a verified fresh-session handoff or block. Unknown non-idempotent effects block automatic retry. A logical retry gets a new attempt ID and fence but preserves the external effect's stable logical key. See the [checkpoint protocol](autonomous-operation.md#3-checkpoints-and-consistent-workspace-state) and [recovery procedure](autonomous-operation.md#4-restart-and-reconciliation).

Use bounded exponential retry for transient infrastructure failures. Do not retry failed acceptance assertions as infrastructure errors. Route a real code failure to a new repair task. A broken baseline is recorded separately from newly introduced failures.

Cancellation records intent, stops admission, requests harness/session cancellation, terminates the named sandbox process group after a grace period, and reconciles partial effects. Stop/cancel and new effect admissions share an authoritative linearization point; operations already admitted can still be dispatched or charged and remain in flight or uncertain. Preserve code and evidence; cleanup is not rollback. A pause stops new work and reaches a safe checkpoint; it is not an instantaneous freeze of a running compiler.

Version workflow code with supported Temporal deployment/versioning patterns. Preserve old workflows through upgrades and test replay. Use Continue-As-New before long histories exceed their configured limits. Keep complete command/effect deduplication in the PostgreSQL ledger; carry only a contiguous applied-command watermark, bounded pending command references, and immutable run-state references into the new execution. Assign per-run sequence numbers transactionally, deduplicate by stable command ID in the ledger, and reconcile gaps/out-of-order messages from that ledger before advancing the watermark. Cap serialized rollover payloads. Drain message handlers and test repeated rollover with duplicate/reordered commands. Do not dump model transcripts into workflow history. Harness context compaction is separate and does not guarantee complete recall or unlimited inference.

## 7. Data model

Every installation has a namespace; every query/effect has project ownership, even in a single-user deployment.

| Entity | Important fields and invariants |
|---|---|
| `projects` | ID, repository binding, allowed origins, project-pack version, owner, policy, last verified repository/CI posture |
| `intakes` / `spec_revisions` | Immutable source and revisions, clarification provenance, approved criteria and exact handoff identity |
| `acceptance_criteria` / `acceptance_manifests` / `assertions` | Source-linked criterion IDs; immutable manifest revisions with explicit pending or approved assertion bindings; assertion digests and authorized provenance |
| `runs` | Objective, base SHA/spec digest, state/stage projection, workflow ID, policy/model/skill versions |
| `methodology_profiles` / `artifact_manifests` | Reviewed Spec Kit/tool/template/script/adapter/constitution digests; source and artifact revisions, traceability edges, validation and approval references |
| `tasks` / `task_dependencies` | DAG, scoped paths, attempt budget, immutable input references and evidence predicate; no cycles or completion from untrusted claims |
| `attempts` | Role, session ID, sandbox ID, worker lease/fence, model, start/end, outcome |
| `checkpoints` / `workspace_versions` | Immutable tree/manifest digests, previous version, fence and publication receipt; pointer advances only by fenced compare-and-swap |
| `control_flags` / `installation_incarnations` | Durable stop/cancel and independently checked interlock references; current incarnation and reconciliation state |
| `config_revisions` / `role_profiles` / `model_bindings` | Immutable approved versions, scoped active pointers and compare-and-swap activation; active-run pins do not change silently |
| `commands` / `outbox` | Actor, idempotency key, payload hash, per-run command order, dispatch/ack status |
| `events` | Normalized envelope, durable cursor, source ID, trace linkage, schema version |
| `artifacts` | Content hash, storage key, media type, size, sensitivity, originating attempt/commit |
| `verification_runs` | Commit/tree, image/toolchain digest, command manifest, exit code, test-report references |
| `decision_packets` / `approvals` | Authorized alternatives and evidence, action, immutable payload digest, head/base/artifact/environment, revision, approver and expiry |
| `effects` | Logical effect key, intent, lease, remote reference, receipt, uncertain outcome |
| `usage_observations` | Unit, quantities, billing cohort, model, source, timestamp, confidence |
| `budget_reservations` | Account/project/run scope, reservation state, held/settled envelope, policy version, unknown/late usage |
| `skills` / `skill_versions` | Manifest, content digest, approval state, compatible runtime, evaluation status |
| `worker_leases` | Resource ID, installation incarnation, holder, monotonically increasing fencing token within that incarnation, expiry |
| `repo_locks` | Integration branch/repo resource, holder, fence; only one integration writer |
| `learning_records` / `experiments` / `promotions` | Scoped evidence and suppression lineage, baseline/candidate/evaluator pins, outcomes and exact human decision |
| `audit_log` | Actor, authorization decision, target digest, request/trace ID, result; append-only to application roles |

Use UUIDs for identities, UTC timestamps, integer smallest units or fixed-precision decimals for accounting, and typed JSON only at explicit schema boundaries. Missing metering values stay unknown. Index event cursor/run, task state/dependencies, pending outbox, effect keys, approval target, and artifact ownership.

Application-level append-only permissions do not make an audit log tamper-proof against database or host administrators. Restrict privileged access and retain protected backups; independently tamper-evident audit storage would require a separate design.

## 8. Repository and integration strategy

For each run, snapshot the requested base and create a local integration branch. Each implementation attempt uses a separately materialized source workspace and local branch managed by the trusted Git broker. A worktree prevents accidental concurrent file edits; **it is not a security sandbox**. Do not mount the host's whole repository, Git metadata, or credentials into execution environments. The sandbox runtime is disposable, but its task workspace and published checkpoints must be durable. Reject unsupported Git-dependent project configurations unless a safe solution has been validated. Keep attempt branches local; after remote safety preflight, push only verified integrated candidates. Later changes require re-verification before another push.

Task outputs are commits/patches plus explicit base/tree references. A dependent task's initial workspace is materialized from the run's pinned base plus the accepted deltas of **all transitive prerequisites**, each applied exactly once in a deterministic topological order with a stable task-ID tie-breaker, delta receipts and the resulting input-tree hash recorded before it starts. Each delta is relative to that task's recorded input tree; a diamond dependency must not apply the shared ancestor twice. Conflicting or unavailable prerequisite deltas block or enter a bounded integration task; never choose "ours" or "theirs" silently. The integration worker is the single writer for a run's integration branch. A changed prerequisite or base invalidates dependent task outputs and their evidence; rematerialize and reverify before relying on them.

After integration, rerun required checks on the final tree. If the base advances, rebase or merge according to repository policy and reverify; invalidate approvals tied to old digests. The first supported GitHub posture must enforce current-head/effective-base evidence at merge time, not merely display it. Do not mark the change currently mergeable based only on polling. Merge queues are unsupported until the factory can verify the exact merge-group tree and the queue enforces those checks. Historical `PR ready` remains distinct from current verification freshness. A PR body includes approved, sanitized acceptance coverage, commands/results, known limitations, usable authorized artifact references, and exact head SHA/base.

### GitHub admission and CI safety

Before any branch push and again before PR creation/update, the broker requires a current, operator-approved repository posture. It records the repository, identity and permission snapshot, applicable base rules, required review/check configuration, CI trust boundaries, and evidence freshness. If permissions or rules cannot be inspected or have changed, block until revalidated. An operator can approve a stable policy once; repeated runs do not require new approval unless it changes or expires.

- A GitHub credential with `Contents: write` can also authorize GitHub's merge APIs. Isolate that credential in the typed broker, exclude merge, auto-merge, and base-ref-update operations, and enforce protected-base restrictions against the factory identity even after human approval. Require an authorized human reviewer distinct from the PR author, GitHub-enforced dismissal of stale approvals, required checks from a trusted identity the broker cannot forge, and no factory-identity bypass. Validate the actual rules and identities, including whether the intended human can review, and test denial in a disposable repository. If the target cannot enforce this separation, block unattended delivery; a separately scoped fork writer is one option to evaluate rather than an assumed universal solution.
- Treat narrowly scoped GitHub App installation tokens as distinct from the Apps' long-lived signing keys. Explicitly restrict each token's repositories and permissions; do not rely on omitted permission fields to narrow it. The PR-writing identity must not hold check-publishing or administration authority, and the independent publisher must not hold content-write or review authority. Pull-request write permission can submit reviews, so it is not evidence of human review. Keep auto-merge disabled for this v1 workflow. Inspect both applicable rulesets and classic branch protection, including inherited rules, owner/admin bypass and the actual check source; a metadata-only branch-rules response need not reveal all bypass actors. Where inspection requires broader authority, use a separately controlled posture audit, not a more powerful agent token. Missing visibility, unavailable plan features or an unproven fork arrangement block writes. See [GitHub App tokens](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app), [rules](https://docs.github.com/en/rest/repos/rules#get-rules-for-a-branch), and [branch protection](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches).
- Treat branch pushes and PRs as triggers for remote code execution. A GitHub App token can trigger workflows automatically, and a `pull_request_target` or `workflow_run` job that executes untrusted candidate code may expose base-repository secrets. Review Actions and other connected automations, reusable workflows, secrets, token/OIDC permissions, runner access, and branch/environment protections. No job executing candidate code may access production/publishing credentials or cause an unapproved production deployment; a human merge must not automatically deploy to production without the separate human action required by v1. Disable unsafe triggers or use an isolated, credential-free execution setup; if safety cannot be established, do not push or create the PR. Merely using a fork, denying workflow-file edits, or inspecting an API response is not proof that all external automation is safe.
- Do not grant the branch/PR publishing identity workflow-modification permission without a separately human-reviewed need, and never let it write checks used as independent required evidence. A separate trusted check publisher with its own narrowly scoped GitHub App credential consumes only independently verified immutable receipts; candidate code, Hermes and the branch broker cannot access that credential or choose the verdict. Publish `success` only for complete passing non-model hard gates; publish a non-success state for known failure and avoid success-shaped `neutral` or `skipped` conclusions. Protect workflow, CI/deployment configuration and gate definitions from unreviewed changes; also treat executable scripts and dependencies as untrusted.

Preflight does not create an atomic transaction with GitHub or external CI. Recheck before each permitted effect, require independently enforced rules at execution time, and block on changed or unknown posture. A local verification receipt created **before** the PR exists binds repository, candidate head/tree, effective base and policy/verifier revisions. After PR creation, the trusted publisher resolves the live PR and issues a separate immutable delivery attestation binding its PR identity and actual check commit to that receipt. If GitHub evaluates a different test-merge tree, independently verify that exact tree and bind its verification receipt to the attestation before publishing success. The initial push and PR must also be protected from stale check reuse before this attestation exists; if that cannot be established, do not perform those remote writes.

A GitHub check is attached to a commit, not intrinsically to a PR/base; fork PR associations can be absent, checks may be evaluated on a test merge commit, and GitHub can accept `skipped` or `neutral` as satisfying required checks. A check summary alone cannot enforce the full binding. Strict up-to-date checks and expected-App selection are candidate controls, not proof of an atomic head/base/merge binding. The actual target's non-bypassable rules and publisher design must prove that a stale/reused success cannot satisfy the required gate after retargeting, base changes, shared heads or publisher outage, including any test-merge behavior. Test adversarial races in an equivalent disposable repository and inspect the target posture; if forge-side enforcement cannot be established, **block unattended PR delivery** rather than depend on asynchronous polling or claim merge protection. A merge queue remains unsupported until separately proven. Verify conditional branch-update behavior and use an explicit expected remote SHA for any approved history rewrite; ambiguous remote outcomes block.

### Independent verification

A verifier sees candidate code as an untrusted subject. Preserve the original acceptance manifest and provenance, and pin the fully bound applicable revision before implementing each task. Each required atomic criterion must map to an authoritative operator-supplied/reviewed assertion or an approved pack's deterministic, validated transformation of an explicit machine-checkable criterion. Model-proposed assertions are supplemental until authorized; ambiguous criteria or unsupported mappings block verified delivery. A non-model verifier controller owns the check manifest, assertion selection, hard-gate rules and verdict/receipt generation in storage candidate code cannot write. The model-based verifier/reviewer may investigate but cannot downgrade a failed assertion or a non-negotiable policy boundary; human risk acceptance cannot override such boundaries either. Candidate-written tests add supplemental evidence, not authoritative acceptance. The verifier collects structured per-check receipts and requires explicit completion and success for every required assertion on the exact candidate tree and harness digest. A process exit code or candidate-authored report is not sufficient. For the first certified pack, use factory-owned black-box acceptance checks whose assertions and verdict stay outside the candidate process. If a pack cannot establish that boundary for a check, mark it supplemental or unsupported and block a PR-ready result when it is required. Greenfield packs need the same independent harness. Even an external harness cannot detect every defect, so human review remains necessary.

The verifier controller creates a pinned assertion runner separate from the candidate sandbox and gives it access to verifier-owned assertions and a result channel inaccessible to the candidate. The controller owns verdict and receipt storage. Candidate code runs only in its credential-free sandbox against the fixed, read-only candidate tree; it cannot mount the runner, its result channel or receipt store. For the first CLI pack, the controller invokes the candidate through the sandbox broker and passes bounded stdout, stderr and the independently observed process outcome to the assertion runner as untrusted data; neither candidate output nor a candidate-authored report is a verdict. A later API/web pack needs a separately proven private test channel with controller-bound endpoint identity and no route to control-plane services. The controller accepts a receipt only when it binds the exact tree, runner/assertion digests, invocation, required assertion IDs, complete results and the preceding workspace-quiescence evidence. Candidate files are never imported or executed in the trusted verifier. Test forged receipts, incomplete checks, result-channel overwrite and endpoint/port substitution.

Each project pack identifies protected test, helper, runner, lockfile, CI, and acceptance-manifest paths at the approved baseline. Compare the entire sandbox tree against the prior checkpoint after every mutation, not just patches submitted through a particular tool. Parse structured test results and compare test identities, skips, expected failures, and counts with the baseline; unexplained decreases, new skips, missing reports, or instability require investigation or an explicit approval, not a silent pass. Counts alone are not proof of test integrity. For a reproducible bug fix, retain independent evidence that the original failure is exercised before the fix and the same acceptance assertion passes on the candidate.

Existing repository policies are inputs to analyze; they cannot grant elevated factory capabilities. Never execute package lifecycle hooks or unknown discovery scripts on the control-plane host. For each certified pack, a narrowly scoped artifact broker resolves approved lockfile entries, fetches only authorized integrity-pinned artifacts into a staged cache or mirror, and supplies them for offline installation in the egress-denied sandbox. Disable lifecycle scripts by default; a necessary reviewed script runs only under the sandbox's explicit policy, never on a trusted host. Unsupported unpinned dependencies or required unsafe network access block execution. Record lockfile, resolved artifact hashes, toolchain/image and install policy in verification receipts.

### Model-disclosure boundary

The operator must explicitly authorize the repository's classified content for transmission to the configured model endpoint before a run is admitted, including a hosted provider when used. Repository access, successful local execution, `.gitignore` and dashboard redaction do not by themselves prove that custom factory tools will honor disclosure restrictions. The [trusted admission broker](model-runtime.md#request-admission-and-disclosure) checks the entire assembled payload using operator-approved data classes, trusted provenance/taint and default-deny treatment of unknown content; scanning is defense in depth, not the classifier. This includes specifications, source, tool output, context files, memory, compaction and recovery handoffs. If restricted material is required for local verification, keep it outside model-visible content and return only the approved structured verdict; if safe separation cannot be proven, block the run. Record policy version and allowed data classes with each request without copying restricted payloads into audit metadata.

Apply destination-specific disclosure authorization to PR bodies, required-check summaries, alerts and exports as well. Publish sanitized, approved fields rather than raw logs; clearly distinguish an operator-local evidence path from an authenticated remote link that reviewers can actually access. Do not claim a loopback-only link is remotely accessible.

V1 uses isolated test services and synthetic credentials where permitted. A check that truly requires production credentials or uncontrolled external access is unsupported or blocked, not silently skipped or reported as passing. Check selection and execution are reproducible and recorded, but arbitrary tests can still be flaky; retries must expose instability rather than silently convert an unknown result into a pass.

## 9. Security and policy model

This section defines design requirements, not a completed security audit.

| Risk | Required control |
|---|---|
| Repository prompt injection | Treat content as data; only operator-approved factory policies grant capabilities |
| Disallowed content reaching hosted inference | Explicit operator-approved model-disclosure policy; classify the complete assembled payload and its provenance immediately before every physical request, including prompts, tool results, excerpts and recovery handoffs |
| Generated code or dependency escape | No host mounts outside the authorized task workspace, and no secrets or daemon socket; non-root process, dropped capabilities, syscall/resource limits |
| Secret exfiltration | Credential-free sandbox; outbound deny by default; narrowly brokered, approved dependency artifacts, not arbitrary requests to an allowlisted domain |
| Shell bypass of a tool-name blocklist | No credentials/control-plane routes in sandbox; typed broker authorization outside the shell |
| SSRF and preview pivots | Destination validation, private/metadata-address blocking, redirect checks, isolated preview network |
| Dangerous artifact rendering | Download or isolated separate-origin preview; restrictive CSP; no control-plane cookies |
| Fake quality evidence | External verifier-owned acceptance assertions and verdict; gate on complete per-check receipts, not candidate prose/reports |
| Self-modification of policy | Factory code/config/skill store outside target repo mounts; changes require operator review |
| Stale approval | Bind to immutable action payload and revision; revalidate before effect |
| Forged webhooks | Signature verification, replay deduplication, installation/repository authorization |
| Runaway cost | Factory-shared admission ledger, turn/time controls, safety margin and explicit stop; account-wide control requires a proven shared limiter or exclusive reservation |
| Supply-chain skill attack | Vendored, reviewed, content-pinned skills; no runtime installation by agents |
| Log/data leakage | Redact before persistence/export; access-scoped artifacts; retention and deletion policies |

A hardened container is a practical baseline only for a trusted operator's selected repositories, not a guarantee against malicious code, other local users, container escapes or kernel vulnerabilities. The initial local Docker Desktop engine runs containers in a shared Linux VM; a non-root container process does not prove a rootless engine, user-namespace remapping, or Docker's separately licensed [Enhanced Container Isolation](https://docs.docker.com/desktop/enterprise/hardened-desktop/enhanced-container-isolation/). Record the actual engine, isolation features and residual risk, and let the operator reject this execution mode. If the repository or environment requires protection against a malicious tenant or shared-kernel escape, this backend is unsupported: use a separately designed and verified dedicated VM/microVM or hardened isolated worker instead. Do not expose the Docker daemon or Temporal directly to the network.

The sandbox manager may have host-level privileges; treat it as a narrow trusted service, authenticated and private. The dashboard never receives its socket. Only the manager can create/stop environments from a fixed image/template policy.

## 10. Artifacts, context, and memory

Persist specs, task graphs, repo maps, patches, diffs, logs, screenshots, test reports, review findings, and PR receipts. Every artifact references run/task/attempt, content hash, commit/tree where relevant, and generating tool versions.

Use three context layers:

1. Current task inputs: bounded code slices, acceptance criteria, dependency outputs.
2. Run context: architecture decisions and verified facts tied to a repository revision.
3. Reviewed project memory: durable conventions with evidence and expiry/invalidation rules.

Do not treat prior agent messages or summaries as trusted instructions. Preserve citations to actual files/commits. A changed base invalidates stale repo-map facts. Full-text search plus symbol/file retrieval is sufficient initially; vector memory and automatic self-training are deferred.

## 11. Deployment and scale path

### Single-host release

Use a reviewed Compose deployment with private network segments and persistent volumes for application PostgreSQL, Temporal persistence and Visibility, artifacts, supported harness sessions, and repository caches. The application, Temporal persistence and Temporal Visibility databases can share one PostgreSQL server initially but use separate logical databases, least-privilege users and migration ownership. Back up or prove a supported rebuild of the Visibility store as part of the coordinated recovery set; do not assume an incomplete workflow inventory proves that no work needs reconciliation. Include broker state and separately protected encryption-key/credential references in the recovery set.

The first host feasibility target is this workspace's macOS ARM64 environment with a verified **local** Docker Desktop engine; the presence of a Docker client does not establish that the engine is running or local. Linux or other hosts are not certified by that observation. Default untrusted build and CLI execution to a pinned, non-root container with no network, Docker socket, host credentials, SSH agent, or mounts except its own approved workspace and bounded inputs. If a web/API check needs networking, admit a separately tested per-task isolated channel between the candidate and an external verifier; never attach candidate code to the control-plane network or publish its ports on the host. A Docker `internal` network alone is not proof that host, IPv4/IPv6, metadata or other services are unreachable. Block the networked check if platform-specific isolation cannot be established.

Docker Desktop runs the engine in a Linux VM and exposes host-connectivity mechanisms such as `host.docker.internal`; default port publishing can listen on all host interfaces. Validate the actual engine, platform, mounts, network and host-access behavior before enabling execution, rather than assuming Linux-host semantics. See [Docker Desktop networking](https://docs.docker.com/desktop/features/networking/), [host connectivity](https://docs.docker.com/desktop/features/networking/networking-how-tos/#connect-a-container-to-a-service-on-the-host), and [Docker Engine security](https://docs.docker.com/engine/security/).

Expected processes: reverse proxy/static UI, API/projector, Temporal Server, workflow/activity worker, product-agent host for the separately selected development harness, dedicated Python Hermes factory-improvement worker (enabled only in the learning phase), model-admission broker with the Pi provider, dependency artifact broker, sandbox manager, PostgreSQL, and execution containers created on demand. The separate check publisher and narrowly scoped GitHub broker run with isolated credentials. Optional telemetry services run under a separate profile. No LiteLLM, Redis, Kafka, vector database, or Kubernetes requirement in the first release.

An OS service manager or equivalent supervisor starts and monitors the stack across process crashes and host reboot; Compose and workflow persistence alone do not provide that supervision. Boot-time daemon availability, persistent mounts, and access to the configured provider credential store are explicit platform-specific checks. If authentication is unavailable, the service must surface a blocked state rather than assume unattended sign-in.

Initial sizing hypothesis: 8 CPU cores, 16-32 GiB RAM, and adequate SSD headroom for two small build sandboxes. This is not a benchmark; measure actual project packs. A remote endpoint may avoid local inference hardware, while a local model can require additional CPU/GPU and memory; size it separately for the selected model. Native runtime support must be proved on the host's architecture.

Bind the UI to loopback by default. LAN/remote access requires HTTPS, authenticated sessions, CSRF/origin protection, and explicit operator configuration. Back up application and Temporal persistence, workspace checkpoints, artifacts, and supported session state as a coordinated set; isolate restores and reconcile external effects before dispatch. Test restore consistency.

The v1 dashboard authenticates only the single authorized operator; other authorized people review or merge in GitHub rather than sharing model-provider credentials. Local HTTP still requires a per-install credential and strict Host/Origin checks. Bounded GitHub API polling is the baseline for remote PR/check state; inbound webhooks are optional acceleration and require a separately secured ingress. A loopback-only installation does not assume GitHub can call it.

### Cloud evolution

Keep the API and stateless projectors horizontally scalable; use managed PostgreSQL and durable object storage, Temporal Cloud or supported self-hosted Temporal, and a private worker/sandbox pool. Queue by trust/resource class; scale CPU build jobs separately from model-account inference capacity.

Before multi-user operation, add per-user model-access attribution, project authorization, tenant-isolated storage and sandboxes, distributed leases/budgets, OIDC, and audited secrets management. Cloud compute scale does not multiply a provider's account limits.

Move persistent session state only through a proven harness storage contract or bind it to a durable host volume with a controlled migration process. Do not resume a session on another node and assume its local files exist.

## 12. Explicit non-goals

- No claim of reliably building arbitrary software without requirements clarification.
- No fully autonomous merge or production release.
- No implicit cross-provider routing or fallback, unrestricted multi-tenant provider-key service, or unofficial subscription proxy.
- No automatic installation of unreviewed internet skills/plugins.
- No omniscient "agent thoughts" feed; show observable actions and concise rationales, not hidden chain-of-thought.
- No unreviewed live self-modifying control plane, uncontrolled swarms, mandatory vector database, or weight fine-tuning loop. Evaluated enhancement proposals and scoped learning follow the governed learning contract.

The [implementation plan](implementation-plan.md) sequences delivery so these boundaries are exercised, not just documented.

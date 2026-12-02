# Factory management frontend

Status: **proposed design, not an implemented application**. Research dated 2026-12-01; [ten primary references and three directly observed Trending supplements](research/frontend-landscape.md). The earlier independent architecture critiques predate this specification; the later [whole-factory critique](research/whole-factory-critique.md) reviews its cross-component contracts but is not an implementation test.

## 1. Product decision

Build a complete **operator control plane**, with monitoring as one capability. It must let the operator configure what the factory may do, submit work, understand execution, act on blocked work, inspect evidence, and maintain the installation.

Use a custom React/Vite SPA, shadcn primitives, TanStack Router/Query/Table, React Hook Form/Zod, and a read-only xyflow task graph. Keep Fastify as the only browser-facing domain API. Do not fork Dify/Langflow, adopt a second agent runtime, combine Refine/react-admin, or use a CRUD update to represent a durable command.

**Product boundaries:** one authenticated, authorized operator; initial inference through Pi's proposed direct Copilot provider inside the trusted broker, independently of the agent harness; the UI facilitates a separately authorized account connection and the trusted service holds credentials; no LiteLLM dependency, separate embedding provider, arbitrary browser tools, remote shell, browser access to Temporal/PostgreSQL/Docker, agent-installed skills, or factory merge/production deploy in v1. Configuration activation below means **factory configuration**, never application deployment.

### Outcomes, not menu count

1. A user can submit requirements, resolve blocking questions, review a versioned specification and acceptance criteria, and explicitly hand it to software-development agents for the SDLC loop.
2. A new operator can establish a secured installation, configure and prove a model binding, admit a repository, set an approved envelope, and start a bounded run.
3. The operator can change a reviewed configuration without silently changing a running task's authority.
4. Every waiting or failed operation exposes its actual reason, durable receipt, and safe next action.
5. A candidate can be reviewed down to exact tree, harness, finding, tool receipt, and usage uncertainty before opening GitHub.
6. An interrupted browser is irrelevant to workflow lifetime; returning to the UI reconstructs state from the backend.

## 2. Information architecture

Use a persistent left navigation, contextual project picker, breadcrumb, search, health/connection indicator, and visible global **Stop dispatch**. Avoid a wall of charts. Default landing page is **Needs attention**, followed by active work and recent outcomes.

| Area / route | Main views | Management/configuration actions |
|---|---|---|
| `/intakes/new`, `/intakes/:id` | Requirements intake, analysis/clarification, versioned specification, acceptance criteria, assumptions and unresolved decisions | Save draft, answer questions, revise/review spec, approve and hand off to a durable SDLC run |
| `/setup` | Install readiness, operator session, model endpoint/binding capability, storage/worker checks | Guided setup; resume incomplete steps; no unauthenticated remote setup |
| `/` | Needs attention, active runs by project, queue/slot usage, usage holds, health, recent delivery | Open the exact blocker; stop new dispatch |
| `/projects` | Repository/project list, posture, pack, active config, archive state | Register/admit, edit reviewed settings, archive after work quiesces |
| `/projects/:id` | Summary, intake, runs, repository, configuration, evaluation, project-scoped progress board | Start spec/issue run; inspect pinned base, rules, and admission failures |
| `/runs` | Cross-project paginated list, status/reason/model/date filters | Open a run; no high-risk bulk mutations in v1 |
| `/runs/:id` | Overview, Kanban board, task list/DAG, timeline, Spec Kit artifacts, changes, verification, usage, audit | Inspect task/blocker/evidence; pause/resume/cancel; constrained recovery actions |
| `/approvals` | Inputs and decisions, expiry and superseded state | Answer/approve/reject exact request; GitHub merge link only |
| `/configuration` | Active bundles, drafts, versions, impact, history | Draft -> validate -> compare -> activate for future admissions |
| `/configure/chat` | Natural-language configuration conversation, reviewed skill selection, typed draft and effective-policy diff | Clarify scope -> validate -> review decision -> activate through the shared configuration command contract |
| `/agents` | Separate product-development roles and Hermes factory-improvement agent; effective profiles, runtime versions and observability status | Edit reviewed profile drafts; inspect Hermes-authored candidate revisions for any development role; compare pinned versus effective restrictions; promotion remains a separate human-reviewed action |
| `/skills` | Reviewed skill digests, role compatibility, tool declarations | Review local import, pin/disable, inspect dependants |
| `/packs` | Certified packs, runtime images, harnesses, templates, support matrix | Select reviewed versions; greenfield enabled only with Phase 6 |
| `/models` | Copilot connection and model/capability observations, profiles, disabled automatic fallback | Assign a configured or discoverable model; inspect host-managed credential-reference status |
| `/usage` | Observed/estimated/held factory usage, reservations, allowance freshness and unknown other-client traffic | Set bounded admission limits; inspect unresolved usage and distinguish factory-only from proven account-wide limits |
| `/operations` | Workers, sandboxes, queue, health, storage, backup metadata, alerts | Drain worker, request safe cleanup/backup, inspect recovery blockers |
| `/audit` | Actor/action/target/revision/decision/receipt and correlation | Filter/export sanitized records; no editing or clearing |
| `/learning` | Evidence memory, hypotheses, candidates, experiments, promotions and regressions | Inspect source/validity/model cohort; authorize experiments within envelope; review exact promotion; revoke/rollback/delete through safe lifecycle |
| `/learning/telemetry` | Governed software-agent event/outcome coverage and diagnostic bundles | Inspect source traces, telemetry gaps, project scope, sanitization and Hermes-accessible read-only evidence |
| `/settings` | Operator session, system/light/dark appearance preference, timezone, retention/alert config, installation/version | Logout/revoke UI session; change supported operational settings |

Nested run routes from [the dashboard](dashboard.md) remain canonical and deep-linkable. Use `/configuration/:id/drafts/:draftId` and `/configuration/:id/versions/:version` for reproducible editing/history links. Global `/runs` is an index over authorized read models, not a connection per run.

**Interaction standard:** ordinary users should immediately see what needs attention, what can continue autonomously, and the next safe action. Pair chat with persistent reviewable artifacts rather than burying decisions in a transcript. Provide guided example requests, editable drafts, contextual skill explanations, direct stage/project drill-downs, and visible accepted/applied/failed outcomes. Offer system, light and dark themes independently of layout; apply the same semantic status and focus tokens in every theme, persist only this nonsensitive UI preference, and verify contrast in each mode. Reveal digests, traces, detailed policy and raw evidence progressively without hiding safety-critical scope, uncertainty, costs or controls. Every control must either perform its documented supported action or explain its unmet prerequisite; no silent or success-shaped placeholders.

Offer a single guided entry point for new work, setup and configuration. It may recommend a reviewed skill from the user's intent, but shows the scope, selected skill and proposed action before the operator confirms; it does not silently grant a skill new authority. Show why a code task is eligible for unattended work or what input/evidence blocks it, including incomplete task artifacts and the relevant limit. This is a presentation of the backend's admission decision, not a model's confidence score.

### Requirements-to-SDLC journey

The primary **New work** journey starts with user-authored requirements, not an already completed technical specification:

1. **Capture:** a guided form records the goal, desired outcomes, constraints/non-goals, target project or repository/base (if known), relevant context/artifacts, data sensitivity, and delivery objective. Preserve the user's original text and attachment provenance as immutable input; edits create a new intake revision.
2. **Analyze:** the software-development intake analyst classifies scope, identifies missing information, risks, affected stack and assumptions, and drafts testable acceptance criteria. It may inspect only the admitted repository/context and approved disclosure scope. It must not pretend ambiguous business decisions are settled.
3. **Clarify:** the UI shows blocking questions as durable pending inputs. The user can answer in the decision inbox; answers are attached to the exact intake revision. Non-blocking assumptions remain visible and editable.
4. **Design the specification:** the software-development architect/acceptance-design roles produce an editable, versioned Spec Kit-compatible spec containing goal, scope/non-goals, requirements, acceptance criteria, technical approach, assumptions, risks, and unresolved decisions. Each criterion links to its source requirement and proposed verification evidence. The UI shows a diff from the user's source and prior spec revisions, plus the project constitution and methodology version/readiness.
5. **Approve and hand off:** an explicit **Approve spec & start** command binds the accepted spec and acceptance-manifest digests, constitution and methodology-profile pins, repository/base, role/policy revisions, and idempotency key to a durable run. An installation may offer auto-handoff only as a separately configured, bounded policy; the UI still records the exact approved-by-policy spec digest. Scope changes after handoff require a new spec revision and authorized new attempt, not silent mutation of a running agent's context.
6. **Run the SDLC:** the durable workflow assigns the approved specification to software-development agents: Spec Kit plan/tasks and consistency analysis -> implement -> independent verify/review -> bounded repair loop -> integrate and reverify -> evidence/PR-ready delivery. The UI shows each role/task, dependencies, attempt, telemetry, findings, and gate; retries and repair limits are explicit. Hermes is only the factory-improvement agent and does not implement the user's project.

The operator can pause before handoff, answer questions, revise the spec, or reject it. Once handed off, the run pins its specification, initial acceptance manifest, constitution and methodology profile. A manifest may show pending executable assertion bindings: planning can continue, but affected code mutation cannot start until the exact bindings are authorized and pinned. Later manifest revisions cannot change the approved criteria or weaken a gate, and invalidate affected evidence. A browser refresh or lost response resumes the same intake/command and cannot create a duplicate run. User requirements are the source of intent; the agent-authored spec is a reviewable interpretation, not permission to broaden scope.

Show the same methodology and artifact inspector for user projects and separately authorized factory meta-projects. Display the immutable constitution, spec, plan, tasks, analysis/convergence outputs when available, their versions/digests, linked criteria and checks, approval decisions, stale dependencies and current versus historical evidence. Label generated or imported files as proposals until accepted by the factory's typed records. Edits create reviewed revisions; incompatible, unavailable or unverified integrations remain explicitly blocked rather than silently switching methodology.

For factory or agent improvements, connect the source telemetry and Hermes proposal to the separately admitted meta-project, its Spec Kit artifacts, software-development tasks, independent experiment, human decision, future activation or human-reviewed PR, and any monitored regression/rollback. Clearly distinguish candidate from live version, and human merge from separately controlled installation/release.

### Kanban progress board

The planned project and run views include an interactive, **read-only Kanban projection** of actual durable task state, alongside the equivalent accessible task list and dependency graph. This is not a second workflow database: columns and counts derive from authorized backend snapshots/events for the selected project, run and plan revision. A project board may filter to a run; a run board shows only that run. Open a card to inspect its task, agent role, attempt, dependencies, blocking reason, linked criteria/checks and evidence; show the current plan revision, update time and stream freshness.

**Updates are automatic:** committed scheduler, workflow, broker and verification events update cards, columns, counts and blockers through the existing project SSE stream, without manual card movement or a page refresh. Reflect admitted task starts, dependency readiness, human waits, failures, retries, repairs and accepted replans as their authoritative transitions occur. Read-only means the user cannot edit workflow state through the board, not that progress is static. Agent prose, a ticking timer or an idle runtime cannot mark work complete; completion requires the task's configured evidence gate. When disconnected, retain the last observed state with an explicit stale indicator, then reconcile snapshot/replay automatically rather than simulate progress.

Map the task states deterministically: **Planned** = `pending`; **Ready** = `ready`; **In progress** = `running`; **Waiting / blocked** = `awaiting_verification`, `recovering`, `retry_wait`, `waiting_input` or `blocked` with distinct reasons; **Completed** = `succeeded`; **Stopped** = terminal `failed`, `cancelled` or `superseded` with distinct labels. Show `pause_requested`/`cancel_requested` and `active`/`unknown`/`confirmed` quiescence as separate badges. A cancellation with a surviving or unknown writer remains nonterminal, not falsely "Stopped". A completed task is not proof that the final tree passed, the PR was merged or the application deployed. Never invent completion percentages, agent activity or a verified state from model prose.

The board is navigable by keyboard, has non-color status labels and an equivalent list for narrow screens and assistive technology. Show empty, loading, unauthorized, stale/reconnecting, incomplete-telemetry and unsupported-schema states; preserve scope across project switches and rebuild from snapshot plus replay after reconnect. Card selection is an inspection action, not approval or a state transition. Drag-and-drop workflow changes are not part of this initial contract.

Navigation appears incrementally as real capabilities ship. Unsupported features show a specific prerequisite where useful; do not render working-looking buttons backed by fake data.

### Natural-language configuration through chat and skills

Provide `/configure/chat` as a first-class configuration workspace alongside the structured editor. The authenticated operator can describe an outcome in natural language, attach an existing authorized configuration reference, and explicitly select a reviewed, immutable configuration skill. A catalog of reviewed skills exposes version, declared inputs/outputs, allowed settings/tools and required permissions. The configuration assistant is a control-plane capability, not a delegation of live administrator access to Hermes or a product-development agent.

The workflow is **request -> clarify -> resolve scope -> select/pin reviewed skill -> propose typed draft -> deterministic validation -> impact/diff -> human decision -> durable activation receipt -> applied-state inspection**. Bind the transcript and draft to installation/project scope, actor, base version and skill digest. Chat history, model text, a skill instruction, or "yes" in an unrelated conversation never authorizes activation. Ambiguous scope, unknown settings or incompatible skills require clarification or an explicit unsupported result, not a guessed edit.

The backend validates an allowlisted configuration schema and intersects operator authorization, skill capability and mandatory policy. It shows the exact changed fields, inherited/effective values, affected future admissions, active-run pins, budget/capacity implications, warnings, and authorized alternatives with pros/cons and a recommendation or insufficient-evidence state. "Run more agents" cannot bypass live account authorization/capacity proof. No secrets go into chat; show safe credential-reference/auth-handoff guidance instead, with submission warnings and server-side redaction before any model disclosure.

Activation uses the same revision/digest-bound human decision, CAS conflict detection, idempotent command identity, receipt/reconciliation and audit as the structured editor. Only validated backend-supported changes may activate; protected floors cannot be overridden through natural language. Reload or lost acknowledgement resumes the existing draft/command. A stale base or material evidence change supersedes the preview and requires renewed review. Show accepted versus applied state explicitly; never claim live agents changed when only future-admission configuration changed. Rollback is a new reviewed configuration version, not mutation of history.

Reviewed configuration skills can propose model/profile mappings, bounded concurrency/budget settings, approved skill bindings, observability/notification settings and appearance preferences where supported. No arbitrary shell, filesystem/network access, generated executable skills, auto-installation, verifier changes, or direct database writes. Configuration suggestions and skill failures remain visible; chat cannot bypass the form/API contract or its refusal states.

### Hermes UI/UX improvement workspace

Hermes also improves this factory frontend under the [governed UI/UX learning contract](self-learning.md#factory-uiux-is-part-of-hermess-responsibility). The `/learning` candidate list distinguishes agent-profile, factory-code and factory-UI/UX changes. A UI/UX detail view shows the affected journey and UI build, privacy-scoped evidence, observed defect versus usability hypothesis, before/after isolated previews, behavior/accessibility changes, independent journey results, operator feedback, uncertainty and rollback plan. Promotion requests use the same revision-bound decision packet; a code candidate ends in a human-reviewable factory PR, not live activation.

Frontend telemetry is minimized and versioned, correlated to trusted command/workflow receipts where applicable. No raw requirements, form input, keystrokes, session replay or screenshot/DOM capture is collected by default. Display coverage and collection/disclosure policy; missing evidence is not proof of usability. UI evolution cannot conceal failures, unknown state, costs, decision tradeoffs or required controls. The ordinary user need not inspect Hermes logs to understand a proposed design change.

### Tiny Software Factory reference: useful patterns, not inherited authority

The public creator description for IndyDevDan's [ZERO to RUNNING Software Factory In 16 Minutes (LIQUID Software)](https://www.youtube.com/watch?v=GRlcm3wmOqs) describes **initialize -> configure -> specialize**, model-generated tool summaries, constrained specialized subagents, and **agentic access parity** between UI actions and agent actions. Reviewed 2026-12-01 from the original video's public title/description, with [secondary transcript-derived notes](https://www.learningatlas.us/learning/video/GRlcm3wmOqs) as supporting context. Playback, implementation, budget enforcement, and the exact selected Bing result were not independently verified; no paid template/source code was inspected. Do not equate this with similarly named GitHub repositories.

The requested [Agent Daily architecture analysis](https://the-agent-daily.org/agentnews-experimental/deep-dives/tiny-software-factories-architecture-under-the-hype) is a secondary account of the same commercial demonstration, not an independent test of its paid implementation. Its useful refinements are explicit partial-result handling for bounded delegates, an independently checkable success condition before unattended work, and a fair comparison with standalone tooling. These are reflected in the skill-result, admission/verification and evaluation contracts, respectively; none is evidence that this factory or the demonstration has passed them.

Apply the reusable-shell/configuration/specialization pattern to project onboarding and reviewed skills/packs, not arbitrary self-rewriting of the running factory. Expose concise tool summaries above inspectable authoritative receipts; summaries are advisory, can fail independently, use the same disclosure/shared-budget controls, and never replace evidence. Give specialized roles explicit profiles, tool scopes and cumulative limits; the video's time/spend descriptions do not prove enforceable provider accounting.

Adopt **command parity, not privilege parity**: supported UI, chat and approved agent operations address the same typed command/query API, current authorization, idempotency, exact version, policy and audit. It does not follow that every agent may execute every operator action. Skills may draft settings or UI changes; protected promotion, human decisions, credential operations, merge and deployment boundaries remain unchanged. Appearance preferences backed by a validated configuration schema are distinct from executable layout/code changes, which remain Hermes factory-code candidates.

The additional [Agent Daily lesson-one analysis](https://the-agent-daily.org/agentnews-experimental/deep-dives/tiny-software-factories-agentic-engineering-done-wrong) and the [creator's original lesson-one description](https://www.youtube.com/watch?v=1v7ldJiyH-Y) reinforce a three-pane pattern: scoped lists on the left, the working artifact in the center, and a contextual assistant on the right. Make context/model/prompt/tools inspectable as effective, versioned permissions, not unrestricted live settings. This reference supports a near-loop interaction model where work proceeds within approved bounds and humans receive actionable decisions; it does not demonstrate our durable recovery, concurrency, disclosure or model-provider authorization guarantees. The creator explicitly calls the one-agent, server-cron, JSON-config, single-box and shell patterns shortcuts that will not scale. Retain the proposed durable controller, typed configuration lifecycle, separate verifier/Hermes roles and external policy enforcement rather than importing those shortcuts. Scheduled prompts, if implemented, must become authenticated, budgeted, idempotent workflow admissions with overlap/catch-up/cancel policy, not unmanaged timers or arbitrary agent-created cron.

### Agent inventory and profile editor

List the ten proposed model-backed roles from the [role catalog](agent-skills.md#2-initial-agent-roles), distinguishing them from the deterministic operator controller and showing whether each is enabled, applicable to a run, and currently active. Selecting a role opens a versioned profile editor for its approved prompt revision/content, model binding and supported parameters, context/output ceilings, skills, tool permissions, budget policy, handoff behavior and observability settings. Show inherited constraints, capability limits, provenance, usage uncertainty and related trace links; viewing or editing prompt content requires appropriate authorization.

Use the existing draft/validate/impact/approval/CAS lifecycle, not a mutable live agent editor. Mandatory logging, disclosure, verifier, tool and human-action safety floors cannot be disabled here. Runs pin immutable profile versions; an active run changes only through an explicitly audited, reconciled replacement attempt.

### Mission-control composition

```text
+----------------------------------------------------------------------------+
| Project / Run / Goal   RUNNING: verification   last observed 2s   Stop dispatch|
| Base / candidate      config v7 / skill digests       Pause   Cancel          |
+------------------+-----------------------------------+---------------------+
| Tasks / DAG      | Timeline / selected evidence      | Context inspector   |
| Stage + reason   | Filter: agent / tool / finding    | Role, model, attempt|
| Dependencies     | Follow live / new events count    | Receipt, checkpoint |
| List alternative | Reconnecting / gap explicitly     | Safe next action    |
+------------------+-----------------------------------+---------------------+
| Overview | Changes | Verification | Artifacts | Usage | Audit                 |
+----------------------------------------------------------------------------+
```

No invented percentage completion, token-as-money conversion, hidden model reasoning, or streaming animation presented as proof of liveness.

## 3. Main user journeys

### A. First installation and repository admission

| Step | Operator sees/does | Backend gate |
|---|---|---|
| Secure installation | Establish local operator credential using host-local bootstrap; open authenticated setup | One-use, short-lived bootstrap bound to local setup; no reusable setup credential in URL/log/storage |
| Check services | API/DB/Temporal/worker/storage status, observed time, failures | Readiness inspection only; UI cannot execute arbitrary host commands |
| Connect model access | Explicitly start Copilot device authorization, show the verification destination and short-lived user code, then choose an observed model | The trusted service owns login and stores the credential; show status, never tokens; unavailable capabilities remain unknown and policy writes remain blocked unless separately approved |
| Authorize probe | Explicit destination, data disclosure, model, maximum approved usage/turn/time, synthetic fixture | No model call, hosted or local, merely because a settings page loaded |
| Bind repository | Choose allowed repository, base, pack, write intent | Canonical identity/path, no arbitrary server path fetch or unrestricted URL proxy |
| Create project | Inspect the factory-managed project folder and project-specific configuration | Allocate a unique non-overlapping root; show an authorized reference, not a generic filesystem picker; never expose secrets |
| Admit | Review rules, CI secrets/OIDC/runners, required-check identity, deploy triggers | GIT-04 posture inspection; unknown/unsafe blocks writes; read access is not model-disclosure consent |
| Set envelope | Disclosure/tool/path/network restrictions, model profile, budgets | Effective policy and mandatory floors checked server-side |
| Start | Review normalized spec, acceptance proposal, base and config digests | Durable idempotent command; explicit queued state until admitted |

Steps can be saved as server-side draft state, but passing setup once is not permanent authorization. Capabilities, target posture, disclosure policy, and budgets are rechecked at the relevant admission/effect boundaries.

Distinguish installed, configured, capability observed, and ready for a specific operation. A copied template or successful startup is not proof of an authorized model, working isolation, or safe delivery. Show each required check's subject/version, observed time, result, expiry and next action; missing, stale or unsupported proof is not a green readiness result.

Unavailable or expired Copilot credentials show the checkpoint and **reconnect, then separately authorize an inference check**, not an empty chat. Connection authorizes the network steps needed for login and its associated catalog lookup, not model invocation or automatic changes to account model policies.

### B. Submit and operate a run

Spec/issue intake previews normalized scope, repository base, acceptance criteria, project pack, skills, disclosure policy, model profiles, and limits. Validation explains unsupported stacks and missing permissions before submission. Starting a run is an explicit action, not pressing Enter in a freeform search box.

After acceptance, show the command receipt and queued/admission status, then actual task activity. Reopening/retrying a failed HTTP request must locate the same command, not create another run. A retry of failed agent work is a separate authorized operation with attempt provenance, not replay of an arbitrary harness invocation.

| Action | User-visible semantics |
|---|---|
| Stop dispatch | Durable installation stop gate linearizes against new admissions; previously admitted work may still dispatch or incur usage, and cancellation/quiescence is shown separately |
| Pause | Request safe checkpoint/quiescence; show `pause requested` until acknowledged |
| Resume | Revalidate checkpoint, writer isolation, auth, policy, budget, and unresolved effects |
| Cancel | Terminal intent; report bounded termination progress and any unknown external effects |
| Retry/recover | Only backend-advertised safe transitions; show checkpoint and what will be repeated or reconciled |
| Open PR | External GitHub navigation with exact head/base and verification freshness; no merge API |

A browser cannot clear an unknown effect, release unknown usage, or reset a Temporal history just to make a run green. Resolution needs supported authoritative evidence; otherwise the UI explains the blocked condition and a reviewed host runbook.

### C. Review a candidate and answer decisions

Tie every required check to candidate/tree/harness digests, completion receipt, required assertion, and independent verdict. Distinguish baseline failures, candidate-authored tests, skipped/unsupported checks, reviewer claims, and authoritative verification.

Show historical `PR ready` separately from **current head/base verification freshness** and remote observation age. A base change invalidates applicable checks and revision-bound decisions. Approval controls bind to request ID, revision/digest, action, scope, expiry, and current authorization, and reject superseded requests. An approval does not grant unavailable capabilities or authorize automatic merge/deploy.

The decisions inbox separates required human decisions, optional suggestions, and factual failures. A blocked safety gate is not presented as an overridable approval unless the backend policy explicitly permits that exact decision.

#### Human decision packet

For **every human approval the factory requests**, including specification handoff, plan changes, configuration, budgets, learning promotion and externally performed merge/deployment decisions, show a decision packet before the user acts:

- Explain the problem or proposed action, why a decision is needed, affected project/run and consequences of waiting or rejecting.
- Present the available authorized options, with benefits, drawbacks, risks, cost/time and scope impacts where known; include a no-change/defer option where meaningful. Do not invent alternatives or claim forbidden actions are approvable.
- Give a recommendation and its rationale, with supporting evidence links, assumptions, uncertainty and missing information. If evidence is insufficient to recommend safely, explicitly say so and explain what is needed rather than fabricate an answer.
- Show the exact action, target and revision/digests, effective permissions, prerequisites and expiry; make clear whether approval authorizes a factory action or only supports a separate human action in an external system.

The packet is advisory, not a safety verdict or permission grant. Store its revision, source references and digest with the decision request; record the selected option, actor and outcome. Changes to material evidence, options or action scope supersede the request and require renewed review and approval. Respect project authorization and disclosure rules, render untrusted content safely, and do not expose secrets or hidden reasoning. If analysis is unavailable, show the known facts, explicitly mark missing analysis and recommend deferral or investigation rather than fabricate pros/cons. A required safety gate remains blocked; emergency stop/cancel must remain immediately available and cannot be delayed by packet generation.

## 4. Configuration as a versioned domain object

### Configuration categories

| Category | Editable settings | Always visible provenance/constraints |
|---|---|---|
| Models | Copilot account connection status, observed model IDs, catalog freshness, capability-profile assignments, concurrency and usage | Show credential status/reference and capability observations with their age; do not promise all Copilot models; automatic fallback is disabled |
| Agent/model binding | Separate product-agent harness selection and Hermes factory-improvement runtime; per-role prompt/skill revisions, model binding, supported parameters, context/output limits, tool policy, and handoff policy | The two agent systems have separate profiles, scopes, and runtime versions; provider credentials remain server-side; limits match observed capabilities; exact immutable profile pinned per run; no silent runtime/provider fallback |
| Learning | Eligibility/scoping, retrieval bounds, experiment budget, promotion/canary policy | Facts versus hypotheses, protected holdouts, shared budget, human behavioral promotion, compatibility cohorts |
| Execution | Active-time budget, optional absolute expiry, bounded attempts, per-project/run parallelism and CPU/memory/disk/output envelopes | Supported runner limits, account/model task and physical-request ceilings, active/held slots and safe drain state |
| Disclosure | Allowed model-visible sources/classes and exclusion rules | Default deny; final adapter enforcement; restricted build-input separation |
| Tools/policy | Role/task/project capabilities, named commands, paths, network destinations | Intersected effective policy; protected paths and hard safety floors |
| Skills/packs | Reviewed immutable versions, role mapping, image/harness/template digests | Review status, content digest, compatibility and dependent runs |
| Repository | Binding/base policy, GitHub broker target, posture expectations | Live remote facts; no UI claim that branch protection was changed |
| Budget | Account/project/run admission ceilings and warning thresholds in observed supported units | Estimates vs actual/unknown held; concurrent reservations and no guaranteed hard cap with incomplete metering |
| Operations | Retention, log bounds, backup schedule metadata, alert references, polling intervals | Recovery pins, minimum polling bounds, private secrets, live service health |

Use a configuration **bundle** to refer atomically to compatible versions across categories. Do not activate model/tool/disclosure fragments independently and momentarily create an unreviewed combination. Resolve inheritance on the server: installation mandatory constraints -> project constraints -> role/task restrictions. Child scopes may narrow authority, never widen parent ceilings. Preview reports the origin of each effective value and conflicting restrictions.

Each project has its own independently versioned configuration and dedicated folder as defined in the [architecture](architecture.md#project-folders-and-configuration-isolation). The project page shows its folder reference, current revision and inherited restrictions. Configuration files in that folder are read-only materializations, not an alternative authority; edits use this UI/API lifecycle and affect only the targeted project.

### Lifecycle

```mermaid
flowchart LR
    A[Active immutable version] --> B[Create draft]
    B --> C[Edit and save draft revision]
    C --> D[Validate and preview impact]
    D -->|changed or stale| C
    D --> E[Review semantic diff and confirm]
    E --> F[Publish immutable version and activate via CAS]
    F --> G[New admissions pin exact bundle]
    A --> H[Rollback: copy old content to new draft]
    H --> C
```

`Validated` is a report bound to a draft digest, schema version, dependency digests, active-pointer revision, capability/posture observations, and expiry. It is not a permanent status and not permission to run arbitrary tests. Pure validation has no model or external-write effects; any compatibility probe is separate, bounded, and explicitly approved.

### Required server protocol

1. Create a draft from an immutable version; track a separate monotonically increasing draft revision. Save with `If-Match`/expected revision; unknown fields/schema versions are rejected.
2. Validate schema and cross-field meaning: skill/tool compatibility, approved model/profile and separately admitted alternatives, supported units, parent ceilings, disclosure, protected paths, runner/harness availability, retention/recovery pins, and remote posture where relevant.
3. Return a semantic diff and impact summary: changed permissions, admitted projects, future runs, affected active/queued runs, warnings, blockers, data exposure changes, and required host changes. A preview is not a guarantee about future remote state.
4. Confirmation includes exact draft digest, expected active revision, validation report ID, reason, and idempotency key. Recheck authorization, mandatory floors, dependencies and fresh relevant external facts. Stale reports require revalidation.
5. In one DB transaction, compare-and-swap the draft/active revisions, create the immutable bundle/version, move the active pointer, record audit/command outcome, and commit any required outbox notification. Never acknowledge half a publication. External observations cannot be transactional; recheck mutable safety facts again at dispatch/effect time.
6. On conflict, show base / local draft / current server version and changed fields. Preserve unsaved input in memory; no silent last-writer-wins, automatic policy merging, or auto-resubmit. Publishing identical retried input returns its original receipt; different input under a reused key is rejected.
7. Rollback copies old content into a **new** draft/version, revalidates current capabilities and floors, and creates a new activation receipt. It never rewrites history or resurrects retired authority.

### Run pinning and live safety gates

Each admitted run pins immutable config/skill/pack/profile/disclosure/harness references. Queued work shows requested and admitted versions; it must not silently inherit changed defaults. If prerequisites changed while queued, require a visible re-admission decision.

Publishing a permissive new version affects future admissions only. Running work does not hot-swap prompts/tools/models from a settings page. A changed execution configuration requires pause/checkpoint plus a separately audited re-admission/replacement attempt; the old pin remains in history.

**Exception: narrowing safety overlays are live and explicit.** Global stop, account suspension, skill revocation, tighter disclosure/permissions, or reduced admission ceilings can block new calls/effects at their next enforcement boundary. Effective authority is the intersection of pinned policy, current mandatory/live restrictions, and operation-specific authorization. The run screen names the restriction and its revision. In-flight remote requests cannot be recalled; display residual uncertainty.

Raising a budget does not release unknown holds; lowering it blocks further admission and does not undo consumed usage. Revoking a secret reference disables dependent dispatch rather than changing past receipts. A UI activation receipt is not evidence every worker has applied operational settings: show desired/applied revision and acknowledgement or blocked reason per affected service.

## 5. Frontend and API architecture

```mermaid
flowchart TB
    R[Typed routes and URL state] --> P[Feature pages]
    P --> Q[TanStack Query read cache]
    P --> F[Local form state]
    P --> C[Typed command client]
    S[Fetch SSE decoder and continuity checks] --> Q
    Q --> API[Same-origin Fastify API]
    C --> API
    API --> DB[(PostgreSQL ledgers / config / projections)]
    API -->|authorized connection command| SC[Trusted credential service]
    SC --> KS[(OS-protected secret store)]
    API --> O[Outbox and durable workers]
    DB --> API
    API --> S
    O --> T[Temporal and brokered execution]
```

The last diagram is logical data flow; browsers read SSE through the API, never directly from PostgreSQL. The browser presents the device-flow user code and approved verification link, but receives no provider token and has no model client. The [model/runtime contract](model-runtime.md) supplies independent harness/model bindings; the [learning contract](self-learning.md) supplies evidence/candidate/experiment/promotion views and memory-used provenance. These additions were not covered by the earlier architecture critiques.

### State ownership

| State | Owner | Rule |
|---|---|---|
| Runs, tasks, effects, configs, decisions, receipts | Backend ledgers/projections | Authoritative; browser cannot invent successful transitions |
| Read snapshots, capabilities, lists | Query cache | Key by installation identity/project/entity/filter; bounded retention |
| Filters, sort, selected tab, task, time range | Typed URL search/path | Validated/bookmarkable; no credentials, prompt bodies, or secret values |
| Unsaved configuration/intake | Form-local memory | Explicit dirty/validation state; server drafts for durable saving |
| Pending command reference | Browser storage or server draft | Persist only an opaque, non-authorizing reference before dispatch; no command body, token, or sensitive query |
| Drawer, theme, density, graph viewport | Local UI state | Persist only nonsensitive preferences; no second domain store |
| Event continuity | Per-active-project stream controller | Cursor and snapshot watermark, generation-bound cancellation |

No Redux/Zustand domain mirror initially; add shared transient state only if justified. Do not persist query cache, logs, source, decisions, or configuration drafts in localStorage/IndexedDB/service workers by default; the minimal opaque pending-command reference is the explicit non-authorizing exception. On logout/auth failure clear sensitive cache, close streams, and replace protected content; a session-expiry screen must not leave source visible.

### Modules, not premature packages

Within future `apps/web/src/`: `app` (router/providers/shell), `features` (setup/projects/runs/configuration/skills/models/operations/audit), `components/ui` (owned primitives), and `lib` (API/command/stream/error helpers). Put wire schemas in existing `packages/contracts`; do not import API persistence or runtime packages into the frontend bundle. Public APIs receive JSDoc; enforce TypeScript strict mode.

Generate a typed HTTP client from the API contract or share browser-safe validated schemas, with one source of truth. Runtime-validate external events/responses at boundaries. Reject unsupported schema versions with an actionable upgrade error, not an empty table.

### Proposed API contracts

These endpoints extend, rather than replace, [existing command and stream contracts](dashboard.md). Exact names remain implementation decisions; the semantics below are required.

| Endpoint family | Purpose / response |
|---|---|
| `GET /api/session`, `/api/capabilities`, `/api/setup` | Operator and readiness metadata; freshness; no secret values |
| `GET /api/projects`, `/api/runs` | Authorized cursor-paginated read models; bounded filters/sorts |
| `POST /api/projects`, `/api/runs` | Validated durable commands; stable command/entity IDs |
| `POST /api/runs/:id/commands` | Typed action, expected revision, exact request reference where needed |
| `GET /api/commands/:id` | Durable accepted/running/succeeded/rejected/failed/unknown result |
| `GET /api/commands/by-reference/:ref` | Authenticated lookup by the opaque client reference, scoped to the current operator/project |
| `POST /api/model-providers/copilot/connections` | Start an explicitly authorized device-flow command; return an opaque reference |
| `GET /api/model-providers/copilot/connections/:id` | Read authorized connection state and transient user-facing verification details, never tokens |
| `POST /api/model-providers/copilot/connections/:id/cancel` | Cancel a pending connection |
| `GET /api/model-providers/copilot/credentials/:id/status` | Read authorized status/version metadata, never the stored value |
| `POST /api/model-providers/copilot/credentials/:id/revoke` | Revoke the factory reference for new admissions |
| `POST /api/operations/stop`, `/api/operations/stop/reset` | Audited global stop and separate authorized reset |
| `GET /api/configurations/:id/versions/:version` | Immutable public config and provenance; secret references only |
| `POST /api/configurations/:id/drafts` | New isolated server draft |
| `PATCH /api/configurations/:id/drafts/:draftId` | Draft save with expected draft revision |
| `POST /api/configurations/:id/drafts/:draftId/validate` | Digest-bound validation and impact report |
| `POST /api/configurations/:id/activate` | CAS publication/activation receipt; never arbitrary system config execution |
| `GET /api/skills`, `/api/packs`, `/api/workers`, `/api/audit` | Shaped inventory/health/read models |
| `GET /api/projects/:id/snapshot?view=...` | Bounded authorized, allowlisted active-view bootstrap plus a consistent projection watermark and entity revisions |
| `GET /api/projects/:id/events` | Authorized snapshot-compatible SSE replay/live events |
| `GET /api/artifacts/:id` | Authorized bounded safe view/download, not a filesystem path API |

Every mutating route enforces session, project scope, exact Host/Origin/CSRF checks, schema, revision/idempotency semantics, and audit. Validate read routes and object references as well; knowing an ID is not authorization. Expensive read probes are rate/size bounded and never imply remote writes.

Command submission uses one stable, unpredictable idempotency key per operator intent. Before dispatch, persist its opaque, non-authorizing reference across reload or create a durable server draft; never persist secret form bodies. Disable repeat clicks locally, but server deduplication is the guarantee. Preserve the same key and payload identity across timeout/retry and authenticated lookup. A `202 Accepted` toast says **Requested**, never **Completed**.

For a lost response, display `checking command outcome`; query by the original reference. A `not found` response does **not** prove that an earlier request is no longer in flight. If a safe retry is supported, it must reuse the original key and identical payload; if the payload was not retained, use the durable server draft or keep the intent unresolved until authoritative reconciliation. Do not resubmit it under a new key while its outcome is uncertain. Idempotency lifetime follows project-lifetime command tombstones, not browser cache TTL.

### SSE and data consistency

Reuse [dashboard replay semantics](dashboard.md): fetch-based SSE, per-project committed sequence as decimal string, snapshot plus projector watermark, logical source deduplication, and continuity checks on **every batch**. Do not replace these with stock EventSource reconnect alone.

Keep one active project stream per page; poll fleet summaries at a bounded interval and apply jitter/backoff. Cancel old project fetches/streams with a generation token so late responses cannot contaminate the next project cache. Reconnect starts from the last **applied** cursor, not the last received chunk.

401/403 closes the stream and clears protected data. A 410 or in-stream reset/retention gap invalidates **all affected cached projections for that project**, cancels or generation-fences older in-flight reads, and obtains a bounded consistent active-view bootstrap snapshot and its projection watermark before replay. Other views stay invalidated until fetched; responses carry each entity's last-applied project sequence and a projection watermark so older replay cannot overwrite newer queries. Invalidate/refetch lists or deletions when entity ordering cannot establish membership. Projector lag remains visible. Network errors show stale age and reconnect status without manufacturing failure/success. Stream events update or invalidate typed cache entries; conflict with a command outcome triggers refetch rather than a local guess.

When the user scrolls up, pause auto-follow and show a new-event count. Coalesce text deltas, bound timeline memory, page older records, fetch logs by offsets, and never render an entire raw transcript or multi-megabyte diff at once. Preserve audit/state events even when decorative deltas are dropped.

## 6. Operations and inventory screens

| Surface | Required behavior | Forbidden shortcut |
|---|---|---|
| Workers | Heartbeat age, incarnation/fence, capabilities, desired/applied config, running tasks; drain receipt | Browser container/host-daemon passthrough |
| Sandboxes | Task ownership, image/resources, last checkpoint, stop/cleanup outcome | Arbitrary exec, root terminal, deleting unknown active workspace |
| Skills | Local reviewed artifact, provenance/license metadata, digest, manifest, permissions, dependants | Agent/browser auto-install from arbitrary URL or mutable unreviewed content |
| Model profiles | Configured IDs, optional catalog, capability age/unknowns, role mapping, disabled automatic fallback | Static promise a named model is always available |
| Agent profiles | Prompt/model/context/skill/tool/budget versions and effective restrictions; role traces | Mutating an active run's pinned role profile or disabling safety telemetry |
| Usage | Compatible units, observed/estimated/held categories, time/source | Unknown as zero; provider allowance as unlimited or a hard money cap |
| Retention | Storage estimate, dry-run candidates, recovery pin reasons | Deleting active checkpoints, receipts, version pins, unresolved effects |
| Backups | Last coordinated recovery set, hashes/age, failures and tested restore date | Online destructive restore into the active installation |
| Alerts | Minimal payload preview, approved destination reference, test receipt/delivery failure | Raw source/credentials in notification or silent delivery failure |
| Recovery | Reason, checkpoint, authoritative evidence needed, safe transitions/runbook | Force-green, clear-unknown, skip fence, or force-resume button |

Restore remains an authenticated **host/offline maintenance runbook** in v1: quiesce, verify recovery set, isolate old host, issue new incarnation, reconcile external state, then re-admit. The UI can display preparation/status/results; it cannot safely restore its own active database with a generic button. Similarly, upgrades expose version/compatibility and maintenance instructions; automatic self-updating is not v1 scope.

**Copilot connection is planned, not implemented.** An authenticated operator explicitly starts a device flow, reviews its destination, and sees a short-lived user code and expiration; the trusted service retains the device code and tokens. Display pending/connected/failed/expired/cancelled states, account scope, credential version and last observation, never stored credentials. Validate the verification URL against approved HTTPS destinations. Do not persist user codes or credentials in browser storage, URLs, query caches, ordinary configuration, command records, logs, traces, analytics, crash reports, chat, agent environments or sandbox mounts. Scrub secret-bearing responses and errors. A browser extension or compromised operator machine is outside this application's protection boundary.

Connection endpoints require an authenticated authorized operator, exact Host/Origin checks and CSRF protection even on loopback; remote access additionally requires HTTPS. The initial macOS host design uses an OS-protected secret store such as Keychain behind the narrowly scoped trusted service, subject to availability, access-control and unattended-unlock proof. A locked/unavailable store blocks the operation; there is no plaintext fallback. Only the broker may read the relevant provider credential for an admitted request. Other credentials use separate typed/scoped flows and authorities; no secret is entered through natural-language chat.

The pinned Pi login can automatically enable unconfigured model policies. Connection is blocked until that behavior can be prevented or separately approved with a clear account-impact decision; never silently treat a blocked policy write as successful enablement. Starting a connection authorizes the login network flow and associated catalog lookup/refresh, but not inference or account-policy changes. A probe requires a separately approved destination, disclosure and usage envelope.

The connection uses a durable, idempotent command and an opaque credential reference, not automatic configuration activation. Persist the non-authorizing command reference before submission. After a lost response or reload, reconcile that same intent; do not persist secrets for retries, assume an early `not found` means failure, or submit a new intent while the first is uncertain. Reconcile interrupted store writes without reporting success before durable storage. Token refresh is serialized within the pinned account/credential identity; replacement affects future bindings, and revocation immediately blocks new admissions without claiming upstream revocation or that in-flight calls stopped.

Alert configuration uses approved destination/secret references; choosing a destination cannot become unrestricted server-side URL fetching.

Project archival requires quiescence and retained recovery/audit references. Hard deletion, bulk approval, arbitrary cron/workflow scripting, multi-user administration, and graphical executable workflow authoring are outside v1.

## 7. Interaction, accessibility, and safe rendering

**Visual direction:** compact operational workspace, neutral surfaces, strong typography, restrained status colors, clear section hierarchy. Reserve red for failure/destructive intent, amber for waiting/uncertainty, and green for evidenced completion. Pair colors with text/icons. System/light/dark themes share semantic status, focus, and component tokens; theme choice is independent of workspace layout and does not change policy state. Test contrast in each theme; avoid chart walls, nested decorative cards, and animated activity as the only status signal.

**Accessibility target:** WCAG 2.2 AA for supported journeys, tested rather than asserted. Keyboard navigation, skip link, landmarks, meaningful page titles, visible focus, labeled inputs/errors, correct table semantics, contrast, zoom/reflow, reduced motion, and focus return after dialogs. Do not announce every token; use throttled polite status updates and explicit urgent error announcements. Graphs have equivalent task/dependency lists. Automated checks supplement keyboard and screen-reader testing.

**Responsive behavior:** at desktop, three-pane mission control; on tablet, list/detail; on narrow screens, stacked tabs and a navigation drawer. Keep status/reason and stop/cancel reachable without horizontal scrolling. Large diffs may scroll inside labeled regions; configuration actions retain their semantic diff and confirmation on small screens.

**Forms:** use task-oriented sections, contextual help, sensible bounded defaults, inline field errors plus focusable summary, unsaved-change guard, explicit save state, and version banner. Advanced structured editor is a secondary view over the same schema; it cannot bypass validation. No arbitrary JavaScript/template execution. Server validation is authoritative; permission denial keeps the form but disables unsafe submission.

**Tables/search:** server-side filtering/sorting/pagination with allowlisted fields and deterministic tie-breaker; URL holds nonsensitive selections. Use cursor pagination for frequently changing large histories and make ordering explicit; changing filters resets cursor. Avoid local sorting that pretends to cover unloaded rows. Query-only selection never authorizes a bulk mutation. Operator-installed column preferences must not hide critical status/freshness warnings.

**Logs/diffs/artifacts:** virtualized or paginated, with explicit truncation and load-more, base/head and offset provenance. ANSI is parsed with an allowlist, not executed; escape HTML and disable unsafe terminal/link sequences. Render Markdown without raw HTML/scripts, sanitize links, and prohibit executable artifact embedding in the control-plane origin. HTML/SVG/generated apps download as attachments or use a separately secured origin; v1 has no control-plane-origin live app preview. Download permission and redaction are enforced server-side.

**Failures:** distinguish empty, filtered-empty, loading, forbidden, unavailable, stale, unsupported, partial/truncated, and schema-mismatch states. Errors contain safe reason/code, correlation ID, relevant revision and next action, not stack traces/secrets. A route error boundary keeps navigation/global stop available where the API is still reachable. If the API/host is unreachable, say the stop request could not be delivered and refer to independent supervision; do not claim the browser stopped agents.

## 8. Implementation slices and evidence

Integrate with the existing phases; this is not a competing frontend-only schedule. Backend guards ship before controls that depend on them. Estimates remain TBD after Phase 0.

| Existing phase | Frontend/control-plane increment | Required evidence |
|---|---|---|
| 0 | API/runtime feasibility, sanitized fixture contracts, supported credential-store and reference handling | Separately approved bounded synthetic task through the direct Copilot route, not a polished mock console |
| 1 | Secure shell/setup, Copilot connection flow, typed client, run intake/list/detail, methodology readiness and reviewed spec pins, command status, real SSE, minimum stop | Connection and rotation fault cases, browser restart, lost command response, auth expiry, duplicate submission, blocked policy writes and replay/reset fixtures; unavailable methodology is visible, not simulated |
| 2 | Config draft/version/validation/activation core, natural-language configuration chat with pinned reviewed skills, effective policy/disclosure views | Chat/form semantic parity; scope clarification; two-tab CAS conflict; atomic publication; forbidden escalation; pinned run/live revocation cases |
| 3 | Project admission, live project/run Kanban and DAG/tool/usage drill-down, Spec Kit artifact navigation, model profiles/budget settings | Unsafe/unknown posture blocks; unavailable model; unknown usage held; board/graph/list agree with durable task state across replan/reconnect |
| 4 | Diff/acceptance/evidence explorer, decision inbox, GitHub delivery freshness | Superseded/expired approval; base advance; untrusted artifact/XSS cases; no merge/deploy route |
| 5 | Full operations/recovery/retention/backup/alerts, applied config acknowledgements | Host/runtime outage, retained recovery pins, drain/cancel, failed alert, restore drill visibility |
| 6 | Pack/greenfield screens, admitted factory meta-project progress, full Hermes evidence/candidate/evaluation/promotion views including UI/UX changes, a11y/responsive/performance hardening | All supported journeys on real backend; trace proposal -> meta-project -> review -> future version; UI/UX candidate journey evidence and uncertainty; measured dashboard targets; keyboard/screen-reader evidence |

Do not postpone form labels, authorization, error handling, memory bounds, or safe rendering to Phase 6; that phase completes the cross-product matrix and performance evidence.

### Focused acceptance scenarios

| Scenario | Expected invariant |
|---|---|
| Submit then lose response/reload, including lookup before original request commits | Original reference survives; `not found` does not authorize a new key; eventual outcome is reconciled without a duplicate command/run |
| Connect, replace or revoke a Copilot credential; interrupt its save | Synthetic tokens never appear in returned metadata, durable app state or logs; original intent reconciles, revocation blocks new admissions, and no inference or policy mutation occurs without separate approval |
| Two tabs edit/activate same configuration | Stale tab receives explicit conflict; active pointer changes once |
| Worker offline during operational config activation | Desired/applied revisions diverge visibly; unsupported dependent dispatch blocks |
| Active run plus new permissive configuration | Existing pin does not change; future admission differs explicitly |
| Revoke skill/disclosure during active run | New effects obey narrowing overlay; old in-flight uncertainty visible |
| Change data after preview or capability expires | Activation revalidates or rejects; never silently submits old report |
| Switch projects while SSE/fetch is delayed | Old project data cannot enter new project's cache/view |
| Retention overtakes connected replay with multiple cached run/detail views | All affected project projections reset, old requests are fenced, and snapshot/watermark replay does not restore stale state |
| Logout/401 with source panel open | Protected content/cache/stream cleared |
| Candidate emits HTML/script/ANSI escape | Inert escaped/sanitized output; no control-plane execution |
| Budget report missing or units incompatible | Explicit unknown/held/unsupported; no arithmetic across incompatible units |
| Approve after base/head/request revision changes | Rejected as stale; no implicit approval transfer |
| Task retries, waits for input, is superseded by a replan, or reconnects after an event gap | Board, list and graph reflect the same authorized durable revision; failed/cancelled work is not completed and stale history cannot replace current state |
| Spec Kit artifact/profile is unavailable, changed, or incompatible | Show version/readiness or explicit blocker; no silent fallback or acceptance of stale artifacts |
| Hermes proposes a factory/agent change | Show origin, bounded meta-project work, independent evaluation and exact decision; do not imply a live self-update |
| Backend unreachable when stopping | Delivery failure shown; no false stopped state |
| Narrow screen, keyboard, reduced motion | Critical actions and equivalent non-graph evidence remain usable |

Use Vitest/Testing Library for components and state/error handling, API contract tests, MSW or deterministic fixtures for client transport edge cases, and Playwright against real Fastify/PostgreSQL/Temporal for cross-boundary journeys. Mocks must be clearly test-only. Test actual revision/outcome behavior, not just successful button clicks.

Inherit [dashboard performance targets](dashboard.md): p95 source-observed critical-event-to-render <=2 seconds at 100 events/second and a 10,000-event retained replay, measured on a declared host/browser/fixture. Report ingestion/projector lag and completeness/gaps separately. Add a bounded-memory soak and large-log/diff fixture; record measurements before setting release-specific size/bundle budgets. None of these targets has been measured yet.

## 9. Scope and review status

Full-featured means all supported operator workflows are coherent and governed, **not** unrestricted infrastructure administration or a generic no-code agent builder. Configuration is a backend domain capability with a web editor, not just a collection of frontend forms.

This design covers requirements FE-01 through FE-13 and the UI-facing methodology/learning obligations in [the traceability matrix](requirements.md), with work packages in [the implementation plan](implementation-plan.md). It requires implementation proof and security review before being treated as an accepted safety design. Separate visual mockups use synthetic data and do not implement a live Kanban board or these capabilities, or prove backend integration, accessibility compliance, or performance targets.

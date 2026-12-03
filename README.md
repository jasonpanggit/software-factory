# Agentic software factory

Research and implementation blueprint for a generic, observable software factory. An offline Phase 0 evidence analyzer and a PostgreSQL event-ledger primitive are implemented; **the factory, agents, and dashboard are not yet running.**

**One bounded Copilot model call succeeded.** A corrected Pi Responses request to `gpt-5.6-sol` returned the expected synthetic response. The user has approved a supervised, synthetic-only implementation slice; the initial code validates and projects a bounded subset of dashboard run/task events, `PostgresEventLedger` persists and pages those events with per-project sequence allocation, source deduplication, a transactional outbox, and contiguous cursor replay, and `PostgresRunProjectionStore` atomically persists a rebuilt run projection with its project-stream watermark. `PostgresEventOutboxDispatcher` queues bounded PostgreSQL `NOTIFY` wake-ups and marks outbox rows published in the same transaction; notifications are advisory hints, and the durable ledger remains authoritative. These components assume trusted internal callers: producer authentication, replay over HTTP/SSE, and dashboard delivery are not implemented. Projection rebuild is bounded to 10,000 project events and is not an incremental or global projector. The approval does not authorize further live model calls or changes to target projects; unattended operation on real projects remains blocked by unproven safety and integration controls. See the [current readiness disposition](docs/design-review.md#current-build-readiness-disposition).

## Offline overlap evidence analyzer

The analyzer checks sanitized, supplied physical-request timing records for a baseline followed by ten sequential two-project overlapping pairs. It makes no network or model calls and does not establish authorization, isolation, billing, or actual provider instrumentation. Its result cannot enable parallel model tasks.

Run `npm install`, `npm run build`, then `npm run --silent analyze:overlap < evidence.json`. The input format, exit codes, and limitations are documented in the [capacity research](docs/research/copilot-parallel-capacity.md#offline-evidence-analyzer). Do not put credentials, prompts, or sensitive identifiers into evidence.

## Interactive UI/UX design study

Open [mockups/index.html](mockups/index.html) in a browser to explore the selected **Workshop + guided chat** workspace, with **Control room** and **Conversation** as layout references. Switch independently between system, light, and dark themes. The intake sample demonstrates a guided clarification; custom requests remain clearly marked as captured locally, not AI-analyzed. No installation or server is required. The workspace also includes clickable SDLC stages, decision tradeoffs, Hermes UI/UX candidates, and guided configuration chat with reviewed-skill/diff/approval semantics.

Demo data and actions are synthetic/local and reset on reload; only the appearance preference persists in this browser. Configuration language is handled by a small, deliberately limited local rule parser, not a connected model. The mockup has sample project lanes and a task list, **not a live Kanban board**. A real, backend-driven project/run Kanban is planned for Phase 3. This is a choice of proposed interaction designs, not an implemented factory or proof of the backend contracts.

## Recommended direction

Build a durable factory control plane with **independent agent harness, model-access, and learning layers**. Use Pi's direct Copilot provider as the preferred integration candidate inside the factory's trusted admission broker; LiteLLM is removed from the factory architecture. A small broker-side OpenAI-compatible adapter may be needed for Hermes; it is factory integration work, not a separate model-router product, and is not proven. The user's existing gateway for Claude Code is outside the factory and will not be changed. The planned UI supports a separately authorized Copilot account connection and secure credential storage; model calls and account-policy changes are not authorized by connecting. Models remain swappable through explicit bindings, with no hidden fallback.

Start with a self-hosted TypeScript control plane: React web UI, Fastify API, Temporal workflows and PostgreSQL. The default is the same reviewed, version-pinned **Spec Kit** methodology for building the factory and for projects it builds: constitution, requirements/specification, plan, tasks, consistency analysis, implementation and convergence, with independent checks and bounded repair. Users enter requirements in the UI and approve the exact specification before the software-development roles work through that loop. Spec Kit is the methodology, not the runtime, a security boundary or proof of Copilot access; its integration is not yet installed or proven.

The larger loop uses governed telemetry from completed and in-progress work: **Hermes diagnoses and proposes improvements -> an explicitly admitted factory meta-project uses the same methodology and development roles to build future factory or agent versions -> independent evaluation and exact human review -> a controlled future version -> monitoring and rollback**. Bootstrap is human-supervised until the factory, isolated meta-project and verification/recovery gates are proven. Hermes remains a separate improvement agent, not the software-development harness. It cannot change the live installation, approve itself, merge or deploy. Pi is a promising development-agent candidate, but the runtime remains undecided; both runtime paths and the direct provider need separate compatibility, disclosure, mediation and recovery proofs. Humans retain merge and production-deployment authority.

The proposed service supports bounded unattended work and recovery, **not guaranteed uninterrupted operation**. Outages, expired authentication, quotas, uncertainty, and human decisions can pause work; recovery and sandbox guarantees must be proven during implementation.

## Documents

| Document | Contents |
|---|---|
| [GitHub landscape](docs/research/github-landscape.md) | Ten curated reference projects, primary-source evidence, popularity versus actual trending, and reuse decisions |
| [Architecture](docs/architecture.md) | Components, execution lifecycle, data model, durability, isolation, Git coordination, and scaling |
| [Autonomous operation and recovery](docs/autonomous-operation.md) | Unattended lifecycle, checkpoint protocol, fault recovery, approvals, backups, and limitations |
| [Copilot integration research](docs/copilot-integration.md) | Historical Copilot SDK and direct-provider research; consult the current model contract for the proposed route |
| [Models and agent harnesses](docs/model-runtime.md) | Pi direct-Copilot candidate, separate runtimes, and safe model swapping |
| [Parallel capacity research](docs/research/copilot-parallel-capacity.md) | Historical Copilot evidence and a reusable offline overlap analyzer; current capacity must be proven for the selected endpoint |
| [Self-learning design](docs/self-learning.md) | Verified experience memory, reflection, skill evolution, independent experiments, human promotion, and self-enhancement PRs |
| [Self-learning research](docs/research/self-learning-landscape.md) | Source-pinned agent, memory, optimization, and training references with practical adoption limits |
| [Agent skills](docs/agent-skills.md) | Agent roles, versioned skill contracts, tool scopes, handoffs, and evaluations |
| [Observability dashboard](docs/dashboard.md) | Screens, event schema, replay, controls, telemetry, alerts, and acceptance targets |
| [Full management frontend](docs/frontend.md) | Onboarding, project/run management, versioned configuration, skills/models, operations, frontend architecture, and delivery slices |
| [Frontend GitHub research](docs/research/frontend-landscape.md) | Ten source-pinned UI/control-plane references, actual Trending observations, licensing caveats, and build/adopt decision |
| [Requirements](docs/requirements.md) | Testable scope and requirement-to-phase traceability |
| [Implementation plan](docs/implementation-plan.md) | Dependency-ordered work packages, acceptance gates, estimates, evaluation, and risks |
| [Design review and disposition](docs/design-review.md) | Two earlier independent reviews, later critiques, dispositions, and remaining proof obligations |
| [Second independent critique](docs/research/independent-architecture-critique-2.md) | Independent GPT-6.2 Sol review of the revised architecture |
| [Hermes + LiteLLM design critique](docs/research/hermes-design-critique.md) | Historical internal critique; subsequent user clarification assigns Hermes to factory improvement only |
| [Whole-factory design critique](docs/research/whole-factory-critique.md) | Full-design findings, accepted corrections, and unproven implementation gates |

Research snapshot: **2026-11-30**. The GitHub comparison is a relevance-based shortlist, not a claim that these are the ten most-starred repositories globally. Only projects directly observed on GitHub Trending are described as trending.

Frontend research snapshot: **2026-12-01**. Recommend a custom React/Vite control plane with shadcn primitives and TanStack libraries, borrowing configuration/run-inspection patterns rather than adopting another agent platform. The full frontend is proposed, not implemented, and has not undergone the two earlier architecture reviews.

## Confirmed product boundaries

- Both existing repositories and new projects; prioritize web applications, APIs, and CLI tools.
- One self-hosted installation first, with a path to distributed workers.
- Concurrent project development with a dedicated folder and configuration per project, isolated project state, and fair bounded scheduling; parallel model calls require an authorized, tested account/runtime and sufficient capacity.
- A complete web operator interface: onboarding, project/run management, versioned configuration, reviewed skills/packs, model profiles, budgets, operations, and visibility into agents, tools, changes, tests, usage, and approvals.
- One shared Spec Kit-driven development methodology, initially human-supervised and later used by an explicitly authorized factory meta-project for factory and agent changes; no autonomous live self-modification.
- A planned Kanban progress board backed by real task state, with task/evidence drill-down and an accessible list; the present mockup is illustrative only.
- Autonomous implementation and verification within configured resource and permission limits.
- Governed learning from software-agent telemetry and independently verified outcomes, with scoped retrieval and evaluated improvement or factory bug-fix proposals, including factory UI/UX enhancements and frontend defects; humans approve behavioral/code promotion.
- Natural-language factory configuration through frontend chat and reviewed skills, producing validated configuration diffs and explicit human decisions through the same governed lifecycle as structured editing.
- Explicit human approval for merges and production deployments; in v1, authorized humans perform those actions in the protected external systems.
- Pi's direct Copilot provider as the preferred model-access candidate behind swappable bindings and the trusted broker. The broker may expose an OpenAI-compatible interface to Hermes, while Pi may use other upstream protocols; only authorized and verified models are available.

The architecture is a recommendation, not a deployed capability; estimates are pending. Two earlier independent model reviews and a later separate-context whole-factory critique are documented; their findings are design changes and test obligations, not implementation verification. Apart from the offline analyzer, endpoint compatibility, isolation, model-disclosure, and GitHub-safety proofs remain pending.

Agent-role clarification: **2026-12-01**. Hermes is selected as the factory-improvement agent. It may propose staged prompt/configuration revisions for any software-development role, but independent evaluation and human approval are required before activation. It is not the runtime for ordinary software-development agents; that harness remains undecided. The later direct-Pi proposal changes the earlier OpenAI-compatible-only upstream assumption. This session has not authenticated to Copilot or the gateway, run inference, integrated the factory, or tested repository enforcement or learning benchmarks.

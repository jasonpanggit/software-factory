# GitHub landscape: ten software-factory reference projects

> **Later model-access decision:** LiteLLM has been removed from the factory design; Pi's direct Copilot provider is the proposed broker-side candidate. Factory compatibility and authorization remain unproven. The original research observations below are retained.

**Later design decision, 2026-12-01:** the user selected Hermes specifically as the factory-improvement agent, separate from software-development agents. The product-agent harness remains open. [Model/runtime design](../model-runtime.md) specifies the separate roles and the direct Pi provider candidate requiring authorization/integration proof for each runtime. The official SDK remains a candidate whole-agent product runtime, not a model endpoint or automatic fallback. The [self-learning study](self-learning-landscape.md) adds Pi, Hermes and learning references; the original observations below retain their own source pins.

Researched **2026-11-30**. Repository metadata snapshot: **15:01 UTC**. Source inspections pin individual commits below. No upstream application was installed, run, or benchmarked.

## 1. Executive conclusion

**Build a Copilot-native factory control plane, not a fork combining ten agent frameworks.** None of the ten source inspections established a drop-in factory that simultaneously meets supported Copilot-only inference, durable autonomous delivery, isolated execution, truthful live observability, and human merge/production authorization.

The most useful combination of lessons is:

- **OpenHands:** browser control center, runtime/backend separation, event history, skill catalog.
- **Vibe Kanban:** external-agent executor, worktree lifecycle, task/diff UX; **do not adopt the platform wholesale because its current README announces sunset**.
- **ChatDev:** task-graph execution, progressive skills, instrumented model/tool activity.
- **MetaGPT:** artifact-driven roles and explicit handoffs, not a default runtime.
- **SWE-agent:** bounded issue-repair attempts and trajectories; its README recommends a successor.
- **OpenCode/Codex/Cline:** structured runtime/session/client contracts rather than terminal scraping.
- **Plannotator:** human review and feedback UX; actually observed on weekly/monthly Trending.
- **Ruflo:** task-state and console freshness patterns, with substantial verification caution.

The initial study recommended the **official Copilot SDK/runtime**, whose repository moved to `microsoft/copilot-sdk`; it remains a product-agent runtime candidate, separate from the selected Hermes factory-improvement agent. The [Copilot integration reference](../copilot-integration.md) preserves SDK and billing research. A project's use of GitHub login, MCP, ACP, or an API-compatible provider is not by itself proof of supported Copilot subscription access.

## 2. What "top ten" means here

This is a **curated top-ten reference set by product relevance and architectural coverage**, not the ten most-starred GitHub repositories, a benchmark leaderboard, or a claim that ten turnkey software factories exist.

Discovery combined GitHub repository search, known directly relevant projects, live repository metadata, GitHub Trending, then README/license plus selected implementation/docs inspection. Inclusion considered:

1. Relevance to autonomous repository/software work.
2. Coverage of agent execution, multi-agent workflow, workspace/review UX, or bounded repair.
3. Adoption signal and public source availability.
4. Maintenance and implementation evidence, including negative findings.
5. Fit with the newly confirmed Copilot-only model boundary.

Numbers below are raw popularity snapshots, not quality scores. Rows are ordered by conceptual role, not star rank. The sample intentionally retains some mature but unsuitable choices to explain why popularity is insufficient.

### Snapshot

| # | Repository | Stars | Repository last push, UTC | Actual role | Licensing observation |
|---|---|---:|---|---|---|
| 1 | [OpenHands/OpenHands](https://github.com/OpenHands/OpenHands) | 94,607 | 2026-11-30 | Current Agent Canvas/control center; runtime linked separately | MIT root |
| 2 | [BloopAI/vibe-kanban](https://github.com/BloopAI/vibe-kanban) | 28,861 | 2026-11-30 | Agent workspaces, task board, diff/review UI; sunsetting | Apache-2.0 root |
| 3 | [OpenBMB/ChatDev](https://github.com/OpenBMB/ChatDev) | 34,905 | 2026-11-06 | Current ChatDev 2.0/DevAll workflow platform | Apache-2.0 root |
| 4 | [FoundationAgents/MetaGPT](https://github.com/FoundationAgents/MetaGPT) | 71,530 | 2026-01-21 | Role/action/SOP multi-agent framework | MIT root; nested notices apply |
| 5 | [SWE-agent/SWE-agent](https://github.com/SWE-agent/SWE-agent) | 20,897 | 2026-11-23 | Issue-solving worker and trajectory tooling | MIT root |
| 6 | [anomalyco/opencode](https://github.com/anomalyco/opencode) | 230,162 | 2026-11-30 | Coding runtime, SDK, terminal/desktop clients | MIT root |
| 7 | [openai/codex](https://github.com/openai/codex) | 136,879 | 2026-11-30 | Coding runtime, SDK, app-server protocols | Apache-2.0 root |
| 8 | [cline/cline](https://github.com/cline/cline) | 72,000 | 2026-11-30 | SDK/framework and CLI/editor/desktop clients | Apache-2.0 root; separate product caveats |
| 9 | [ruvnet/ruflo](https://github.com/ruvnet/ruflo) | 82,694 | 2026-11-30 | Meta-harness, task coordination, host plugins/console | MIT root; Apache-2.0 subtree |
| 10 | [backnotprop/plannotator](https://github.com/backnotprop/plannotator) | 15,817 | 2026-11-30 | Browser plan/artifact/diff review and feedback | Root declares MIT OR Apache-2.0; component caveats |

`pushed_at` covers any repository push, not necessarily default-branch development. For example, SWE-agent's inspected default-branch HEAD is July 2026 despite a November push. `updated_at` and stars are not maintenance evidence.

The [machine-readable snapshot](github-snapshot.json) preserves observed metadata, canonical names, source URLs, timestamps, and Trending extraction. Counts drift between reads; the table uses the single metadata snapshot rather than mixing later values.

## 3. Verified trending signals

Directly observed on [GitHub Trending, weekly](https://github.com/trending?since=weekly):

| Project | GitHub displayed weekly gain | Why it matters |
|---|---:|---|
| [backnotprop/plannotator](https://github.com/backnotprop/plannotator) | +1,370 | Human review/feedback is an active area, not just autonomous code generation |
| [alibaba/open-code-review](https://github.com/alibaba/open-code-review) | +1,958 | Adjacent review tooling; worth later evaluation, not one of the ten source-profiled projects |
| [ag-ui-protocol/ag-ui](https://github.com/ag-ui-protocol/ag-ui) | +1,035 | Adjacent agent/frontend event protocol; watch for interoperability, not a required dependency |

Plannotator also appeared on the observed [monthly page](https://github.com/trending?since=monthly) with **+5,980 stars this month**. Monthly and weekly windows overlap; do not add them. None of the ten appeared in the observed daily page. Nine of the ten were not in the observed weekly/monthly pages; **they are not labeled currently trending**.

These are GitHub UI observations, not independently reconstructed stargazer-history measurements. Trending pages change, have opaque ranking, and are not an exhaustive popularity measure. High stars and recent commits alone do not prove current trend velocity.

Other discovery candidates were not given full profiles: `earendil-works/pi` is a broader agent toolkit; Aider is a pair-programming reference; `AndyMik90/Auto-Claude` now resolves to `AndyMik90/Aperant` and has an AGPL-3.0 metadata observation. None was established as a better supported Copilot-only factory in this bounded investigation. Exclusion is not a quality judgment.

## 4. Source-based profiles

Evidence labels:

- **Source-verified:** visible in named implementation; not executed.
- **Documented:** stated in upstream docs; not independently demonstrated.
- **Proposed lesson:** recommendation for this factory, not an upstream claim.

### 1. OpenHands: best control-plane reference

**Current scope.** At the inspected revision, the repository identifies as **OpenHands Agent Canvas**. It owns a coding-agent control center and automations integration; the Agent Server/Python runtime is linked as a separate project. Do not rely on an outdated description of a monolithic runtime in this repository.

**Architecture.** Browser Canvas -> conversation/profile/backend services -> local/remote/cloud agent server -> events/history/confirmation responses. Source distinguishes running, paused, confirmation waiting, finished, stuck, and error states. It has typed operations for user-question and confirmation responses.

**Skills.** Source combines bundled skill metadata with user/project skills, including license and compatibility. Some skills are discovered after a workspace opens. Good pattern: catalog visibility, origin, compatibility, and execution authorization are different things.

**Isolation/durability.** Docker and persisted conversation volumes are documented. Conversations targeting the same mounted host directory can still share files. Client history/pagination compatibility is source-verified; backend crash-safe job execution was outside the inspected scope.

**Dashboard.** Strong browser control-plane fit: live state, events, history, skills, confirmations. A runtime confirmation is not proof of an enforced GitHub merge or production-release gate.

**Copilot fit.** The surfaced ACP preset list does not name Copilot at this revision. Custom bridging may be possible but was not established. Title/planner fallback model calls also need auditing under the all-Copilot rule.

**Decision:** adapt UI/backend/event boundaries; do not assume a configuration-only Copilot conversion. Source confidence high for inspected client behavior, medium for uninspected runtime boundaries.

Pinned evidence (`9d58cec20095e73870c32e1e2c5fabe8c5e6a9b7`):
[README](https://github.com/OpenHands/OpenHands/blob/9d58cec20095e73870c32e1e2c5fabe8c5e6a9b7/README.md),
[conversation service](https://github.com/OpenHands/OpenHands/blob/9d58cec20095e73870c32e1e2c5fabe8c5e6a9b7/src/api/conversation-service/agent-server-conversation-service.api.ts),
[event service](https://github.com/OpenHands/OpenHands/blob/9d58cec20095e73870c32e1e2c5fabe8c5e6a9b7/src/api/event-service/event-service.api.ts),
[skills service](https://github.com/OpenHands/OpenHands/blob/9d58cec20095e73870c32e1e2c5fabe8c5e6a9b7/src/api/skills-service.ts),
[ACP presets](https://github.com/OpenHands/OpenHands/blob/9d58cec20095e73870c32e1e2c5fabe8c5e6a9b7/src/constants/acp-providers.ts#L120-L178),
[license](https://github.com/OpenHands/OpenHands/blob/9d58cec20095e73870c32e1e2c5fabe8c5e6a9b7/LICENSE).

### 2. Vibe Kanban: closest workspace UX, but sunsetting

**Current scope.** Multi-agent task board, workspaces/branches/terminals/dev servers, diffs, previews, PR/review actions. **Its pinned README announces sunset.** Recent pushes do not negate that maintenance decision.

**Architecture.** Rust executor/service/server separation with an external-agent executor interface. The Copilot executor invokes the CLI through an ACP harness, supports initial/follow-up sessions, model/reasoning/permission settings, and explicit option discovery. This is the clearest inspected Copilot CLI executor among the ten, but third-party code does not establish GitHub's permanent support contract.

**Isolation/durability.** A worktree manager handles locks, creation/recreation, cleanup, and Git metadata errors. Worktrees are not a security sandbox. Cleanup can be destructive, so factory leases and unfinished-work retention must precede cleanup.

**Dashboard.** Source exposes SSE from a history-plus-live service with keep-alives. That does not prove durable cursors, crash replay, or exactly-once UI handling.

**Skills/permissions.** Roles/tools primarily come from external agents and prompt/config augmentation. Plan/auto/supervised modes and an approval service exist; allow-all behavior must not be copied as a safe default.

**Decision:** adapt executor/worktree/SSE/UX patterns, not the whole platform. High confidence for inspected adapter/worktree mechanics; durable factory recovery and supported long-term Copilot protocol remain unverified.

Pinned evidence (`3918b339571d899a84d93dc2889888b96670776f`):
[README/sunset](https://github.com/BloopAI/vibe-kanban/blob/3918b339571d899a84d93dc2889888b96670776f/README.md),
[Copilot executor](https://github.com/BloopAI/vibe-kanban/blob/3918b339571d899a84d93dc2889888b96670776f/crates/executors/src/executors/copilot.rs),
[worktree manager](https://github.com/BloopAI/vibe-kanban/blob/3918b339571d899a84d93dc2889888b96670776f/crates/worktree-manager/src/worktree_manager.rs),
[SSE route](https://github.com/BloopAI/vibe-kanban/blob/3918b339571d899a84d93dc2889888b96670776f/crates/server/src/routes/events.rs),
[license](https://github.com/BloopAI/vibe-kanban/blob/3918b339571d899a84d93dc2889888b96670776f/LICENSE).

### 3. ChatDev: graph, skills, and instrumentation

**Current scope.** Main is **ChatDev 2.0 / DevAll**, a configurable workflow platform with a documented Vue/Vite console. The classic virtual-company version moved to a legacy branch. Current workflows extend beyond software development.

**Architecture.** Python server -> DAG/node executors -> provider/tool/skill/memory/thinking components. The sampled DAG walks topological layers; the agent node runs a cancellation-aware bounded tool loop. Parallel scheduling is delegated, not proved by the mere existence of a DAG class.

**Skills/observability.** Source implements progressive skill activation, available-tool checks, and before/after model/tool instrumentation. It is a useful event vocabulary. Some model errors become assistant output, making independent task-failure propagation important.

**Isolation/durability.** Sampled tool execution is not an OS sandbox. `WorkflowSessionStore` uses an in-memory dictionary with a 1,000-message reconnect buffer. This is **not durable active-run recovery**.

**Copilot fit.** Provider client/API-key/base-URL configuration is not an official Copilot session adapter. Optional thinking or memory features could make additional model calls.

**Decision:** adapt graph/skills/instrumentation, replace transient session state with real durable execution, and avoid stacking its model loop around Copilot's loop. High confidence for named executor/store facts; no end-to-end software-delivery validation.

Pinned evidence (`464a681ba7bda869db97a50c5fa707c9a0fb57a0`):
[README](https://github.com/OpenBMB/ChatDev/blob/464a681ba7bda869db97a50c5fa707c9a0fb57a0/README.md),
[agent executor](https://github.com/OpenBMB/ChatDev/blob/464a681ba7bda869db97a50c5fa707c9a0fb57a0/runtime/node/executor/agent_executor.py),
[DAG executor](https://github.com/OpenBMB/ChatDev/blob/464a681ba7bda869db97a50c5fa707c9a0fb57a0/workflow/executor/dag_executor.py),
[in-memory session store](https://github.com/OpenBMB/ChatDev/blob/464a681ba7bda869db97a50c5fa707c9a0fb57a0/server/services/session_store.py),
[license](https://github.com/OpenBMB/ChatDev/blob/464a681ba7bda869db97a50c5fa707c9a0fb57a0/LICENSE).

### 4. MetaGPT: artifact/SOP reference, not the runtime choice

**Scope and architecture.** Python Team/Environment coordinates Roles and Actions. Roles observe watched/recipient messages, choose actions, publish typed output, and advance bounded rounds with budget checks. ReAct, ordered-action, and plan-and-act modes are visible in source.

**Skills.** The core extension is Role/Action, not established portable Copilot `SKILL.md` support. Its useful lesson is artifact-driven handoffs: requirements -> design -> tasks -> implementation -> checks, not a compulsory swarm of job titles.

**Durability/isolation.** Team/context JSON serialization and reconstruction exist. They do not prove transactional task claiming, safe external-effect recovery, or per-task isolation. "Environment" here is collaboration infrastructure, not an OS sandbox.

**Dashboard/Copilot.** Logging and role/message structures are useful; a full durable monitoring dashboard was not established. The provider registry expects a completion-style LLM interface, not a proved official Copilot agent-session adapter.

**Maintenance/license.** Default-branch HEAD and last push are January 2026. Do not call it currently trending or recently developed. Root is MIT; a nested collectblock component carries separate attribution. Cloud-product links are not proof that hosted features are included.

**Decision:** adapt typed SOP/artifact contracts; avoid as a new foundational dependency. Confidence high for source mechanics, low for untested end-to-end autonomy quality.

Pinned evidence (`11cdf466d042aece04fc6cfd13b28e1a70341b1f`):
[README](https://github.com/FoundationAgents/MetaGPT/blob/11cdf466d042aece04fc6cfd13b28e1a70341b1f/README.md),
[team lifecycle/checkpoints](https://github.com/FoundationAgents/MetaGPT/blob/11cdf466d042aece04fc6cfd13b28e1a70341b1f/metagpt/team.py),
[role mechanics](https://github.com/FoundationAgents/MetaGPT/blob/11cdf466d042aece04fc6cfd13b28e1a70341b1f/metagpt/roles/role.py),
[provider registry](https://github.com/FoundationAgents/MetaGPT/blob/11cdf466d042aece04fc6cfd13b28e1a70341b1f/metagpt/provider/llm_provider_registry.py),
[root license](https://github.com/FoundationAgents/MetaGPT/blob/11cdf466d042aece04fc6cfd13b28e1a70341b1f/LICENSE),
[nested license](https://github.com/FoundationAgents/MetaGPT/blob/11cdf466d042aece04fc6cfd13b28e1a70341b1f/metagpt/environment/minecraft/mineflayer/mineflayer-collectblock/LICENSE).

### 5. SWE-agent: bounded repair and trajectories

**Scope.** Repository issue-solving research worker, not a full greenfield factory. The README says development effort shifted to a successor and recommends it for new use.

**Architecture.** Problem/repository -> deployment environment -> model request -> parsed/checked action -> execution observation -> repeat -> patch/trajectory. Source includes timeouts, format/block checks, hooks, and a retry/review wrapper.

**Skills/durability.** Tools/templates/history processors configure the worker. JSON trajectories retain history, metadata, model statistics, and replay configuration. They are audit artifacts, not transactional shell/process/external-effect recovery.

**Isolation/dashboard.** Docker is the default deployment abstraction; the external runtime's hardening was not inspected. A trajectory-inspector HTTP server offers useful post-run evidence, not the whole live factory dashboard.

**Important failure lesson.** Patch autosubmission can occur after an error. A returned patch is **not evidence of passing acceptance tests**.

**Copilot fit.** LiteLLM/API-model configuration does not establish supported Copilot CLI/SDK access, and generic API-dollar accounting is not Copilot billing.

**Decision:** adapt repair/attempt/trajectory patterns; avoid a new central dependency on the superseded project. High confidence for narrow loop/source findings; no reproduced benchmark claims.

Pinned evidence (`3ea751c087f32b16e039a2233dd6eefecef325d5`):
[README/development shift](https://github.com/SWE-agent/SWE-agent/blob/3ea751c087f32b16e039a2233dd6eefecef325d5/README.md),
[agent/retry/trajectory logic](https://github.com/SWE-agent/SWE-agent/blob/3ea751c087f32b16e039a2233dd6eefecef325d5/sweagent/agent/agents.py),
[environment](https://github.com/SWE-agent/SWE-agent/blob/3ea751c087f32b16e039a2233dd6eefecef325d5/sweagent/environment/swe_env.py),
[inspector](https://github.com/SWE-agent/SWE-agent/blob/3ea751c087f32b16e039a2233dd6eefecef325d5/sweagent/inspector/server.py),
[model interface](https://github.com/SWE-agent/SWE-agent/blob/3ea751c087f32b16e039a2233dd6eefecef325d5/sweagent/agent/models.py),
[license](https://github.com/SWE-agent/SWE-agent/blob/3ea751c087f32b16e039a2233dd6eefecef325d5/LICENSE).

### 6. OpenCode: typed runtime/client architecture

**Scope.** Coding runtime with terminal/desktop clients and embedded SDK. Current layout places core under `packages/core`, embedded SDK under `packages/sdk`, and generated clients under `packages/client`; older paths/examples may be stale.

**Architecture/automation.** Documented SDK embeds the HTTP router without a network listener and exposes sessions, prompts, stream iterables, and disposal. A generated client shares the API contract; the generated client package describes itself as a private generation target.

**Skills/isolation/durability.** Build/plan roles and session-selected plugins are documented. Plugin-instance selection is explicitly not an authorization/storage boundary. Embedded SDK persistence requires a configured database path; the default is in memory.

**Dashboard.** Structured streams/logs and client APIs are useful inputs, but do not by themselves provide factory task leases, quality evidence, or replayable cross-run monitoring.

**Copilot caveat.** Source has its own Copilot provider/device-auth/endpoint machinery. That is not an official Copilot SDK/CLI adapter. Do not copy its OAuth identity or assume its endpoint assumptions are a supported factory contract.

**Decision:** adapt typed contract/lifecycle patterns. Do not adopt direct provider behavior as the model boundary for this design. Source confidence high for the inspected provider, documentary for several SDK claims.

Pinned evidence (`6bfb66a53629be74768bb0ad37d3ccfb53beba75`):
[README](https://github.com/anomalyco/opencode/blob/6bfb66a53629be74768bb0ad37d3ccfb53beba75/README.md),
[SDK](https://github.com/anomalyco/opencode/blob/6bfb66a53629be74768bb0ad37d3ccfb53beba75/packages/sdk/README.md),
[client](https://github.com/anomalyco/opencode/blob/6bfb66a53629be74768bb0ad37d3ccfb53beba75/packages/client/README.md),
[Copilot provider](https://github.com/anomalyco/opencode/blob/6bfb66a53629be74768bb0ad37d3ccfb53beba75/packages/core/src/plugin/provider/github-copilot.ts),
[license](https://github.com/anomalyco/opencode/blob/6bfb66a53629be74768bb0ad37d3ccfb53beba75/LICENSE).

### 7. Codex: session/protocol reference, not eligible inference by default

**Scope.** Local coding runtime with SDK and app-server interfaces. The public CLI repository does not encompass all hosted Codex features.

**Architecture/automation.** Documented TypeScript SDK starts a CLI subprocess and exchanges JSONL, with streamed results and resumable thread IDs. A separate richer app-server uses JSON-RPC requests/notifications and approval interactions. Do not conflate those two contracts.

**Durability/permissions.** Thread-store docs separate append history from queryable metadata; local JSONL/SQLite persistence and ephemeral/internal threads have distinct semantics. Working-directory configuration is not a sandbox proof. Some human-checkpoint paths require explicit capability negotiation and reject when no capable client is available.

**Dashboard lesson.** Use thread/turn/item/tool IDs and structured events; keep account snapshots separate from authorization decisions.

**Copilot caveat.** Documented sign-in is ChatGPT or API-key-based. No inspected source establishes GitHub Copilot entitlement as a supported Codex inference path.

**Decision:** adapt protocol/storage/approval patterns, not its inference runtime under this requirement. Strong documentary evidence; runtime and OS enforcement not independently tested.

Pinned evidence (`7caec30d71274a454258e7cd8e24327225269e25`):
[README/auth](https://github.com/openai/codex/blob/7caec30d71274a454258e7cd8e24327225269e25/README.md),
[app-server](https://github.com/openai/codex/blob/7caec30d71274a454258e7cd8e24327225269e25/codex-rs/app-server/README.md),
[TypeScript SDK](https://github.com/openai/codex/blob/7caec30d71274a454258e7cd8e24327225269e25/sdk/typescript/README.md),
[thread store](https://github.com/openai/codex/blob/7caec30d71274a454258e7cd8e24327225269e25/codex-rs/thread-store/README.md),
[license](https://github.com/openai/codex/blob/7caec30d71274a454258e7cd8e24327225269e25/LICENSE).

### 8. Cline: broad runtime product, editor-host caveat

**Current scope.** SDK/framework plus headless-capable CLI, VS Code/desktop integration, teams and scheduling features. Calling current Cline only an editor extension would be inaccurate.

**Architecture.** A lightweight Agent loop is distinct from `ClineCore`, which adds sessions/tools/persistence/configuration and optional shared-host behavior. Source separates model replay messages from display-projected messages. This is useful for keeping UI history distinct from execution recovery.

**Skills/durability.** Project rules and portable plugins/skills/MCP are documented. Automatic plugin discovery is not simply "execute anything in the target repo." SQLite sessions and host-side management are documented. Always specify an owned workspace; defaults may use a shared chat location.

**Observability/isolation.** Events, usage, diffs/checkpoints, and client separation are useful ingredients. No complete per-task OS sandbox was proved in this sample. Stop versus interruption has explicit lifecycle differences.

**Copilot caveat.** Its documented Copilot-capable route uses `vscode.lm`, which requires a VS Code extension host. That does not establish headless Copilot SDK access for a standalone factory. Do not run a hidden editor to pretend this is a generic supported model API.

**Decision:** adapt shared-host/capability snapshots and replay-versus-display separation. Defer runtime integration absent a supported headless adapter. Apache-2.0 root does not imply separately mentioned JetBrains plugins are open-sourced.

Pinned evidence (`d92f9393acec3f7f6d8b2bdf59f2c7e1d23ccb87`):
[README](https://github.com/cline/cline/blob/d92f9393acec3f7f6d8b2bdf59f2c7e1d23ccb87/README.md),
[SDK](https://github.com/cline/cline/blob/d92f9393acec3f7f6d8b2bdf59f2c7e1d23ccb87/sdk/README.md),
[ClineCore source](https://github.com/cline/cline/blob/d92f9393acec3f7f6d8b2bdf59f2c7e1d23ccb87/sdk/packages/core/src/ClineCore.ts),
[VS Code model integration](https://github.com/cline/cline/blob/d92f9393acec3f7f6d8b2bdf59f2c7e1d23ccb87/apps/vscode/src/sdk/vscode-lm/README.md),
[license](https://github.com/cline/cline/blob/d92f9393acec3f7f6d8b2bdf59f2c7e1d23ccb87/LICENSE).

### 9. Ruflo: task/console ideas, significant evidence caveat

**Current scope.** Describes a meta-harness for Claude Code/Codex, spanning host plugins, MCP, task coordination, memory components, and console material. Broad feature and performance claims are not established factory capabilities.

**Architecture/source.** Sampled `TaskOrchestrator` implements task queue/assignment/dependencies/retry/cancel and event emission. The sampled state is in process-local maps. Updating a task to in-progress is not proof that a real isolated worker ran.

**Dashboard.** The inspected console controller opens a host-integrated pane and refreshes snapshots/probes/logs. It is not proof of a standalone self-hosted web dashboard. Grounded freshness/stale/error UX is worth adapting.

**Skills/isolation.** Host-specific hooks/skills/plugins are documented. They have portability/permission implications. No per-worker hardened OS boundary was established.

**Copilot discrepancy.** A Copilot ADR claims implementation at `v3/@claude-flow/copilot/`. The inspected complete tree contains **zero paths under that named package**. This does not prove no other integration exists anywhere, but does invalidate treating the ADR's named implementation as available code. Its live authenticated E2E was also deferred.

**Decision:** selective patterns only; do not rely on its Copilot ADR, performance claims, or in-memory coordinator as factory foundations. Root MIT has an Apache-2.0 ruVocal subtree; review component licenses.

Pinned evidence (`5a5f776f6d061b12ea0ca03b5ea285f85c3a6868`):
[README](https://github.com/ruvnet/ruflo/blob/5a5f776f6d061b12ea0ca03b5ea285f85c3a6868/README.md),
[task orchestrator](https://github.com/ruvnet/ruflo/blob/5a5f776f6d061b12ea0ca03b5ea285f85c3a6868/v3/%40claude-flow/swarm/src/coordination/task-orchestrator.ts),
[console controller](https://github.com/ruvnet/ruflo/blob/5a5f776f6d061b12ea0ca03b5ea285f85c3a6868/plugins/ruflo-console/hooks/controller.ts),
[Copilot ADR](https://github.com/ruvnet/ruflo/blob/5a5f776f6d061b12ea0ca03b5ea285f85c3a6868/v3/docs/adr/ADR-147-copilot-sdk-adapter.md),
[complete pinned tree](https://api.github.com/repos/ruvnet/ruflo/git/trees/5a5f776f6d061b12ea0ca03b5ea285f85c3a6868?recursive=1),
[root license](https://github.com/ruvnet/ruflo/blob/5a5f776f6d061b12ea0ca03b5ea285f85c3a6868/LICENSE),
[subtree license](https://github.com/ruvnet/ruflo/blob/5a5f776f6d061b12ea0ca03b5ea285f85c3a6868/ruflo/src/ruvocal/LICENSE).

### 10. Plannotator: verified trending review surface

**Scope.** Local browser review/annotation and feedback integration for plans, artifacts, and code. Inbox-style coordination is documented. It is not the coding runtime, workflow engine, sandbox, or deployment authority.

**Copilot integration.** A documented Copilot CLI plugin intercepts plan-mode exit with a pre-tool-use hook, opens review, and returns approval/feedback. Plan approval is **not** diff/merge/production approval.

**Compatibility hazard.** Source session discovery reads Copilot session-state files, workspace metadata, PIDs/locks, and event-related files, with fallback heuristics. The plugin explicitly warns that last-response review depends on internal event format. Never make "most recent session/plan" the factory's authoritative routing.

**Durability/observability.** Review-server registration records process/port/correlation metadata and is explicitly best-effort. It is not a durable execution/authorization ledger. Rich diff/annotation UI is useful; transport/archive guarantees were not fully audited.

**All-Copilot/privacy policy.** Optional AI review/Ask AI features were not proven Copilot-only. Disable optional AI and URL sharing initially; the plugin documents `PLANNOTATOR_AI=disabled` and `PLANNOTATOR_SHARE=disabled`. Keep core review independent of inference credentials.

**License.** Root README/package declares MIT OR Apache-2.0, while inspected core/UI component license files contain Apache-2.0. GitHub's single SPDX field is not a complete licensing conclusion.

**Decision:** optional replaceable human-review integration or UX reference; explicit review/run/artifact IDs only. High confidence for inspected discovery/registry code, documentary for broader review features.

Pinned evidence (`4490839ef5610d3203c8b5f5b7d4928936469a33`):
[README](https://github.com/backnotprop/plannotator/blob/4490839ef5610d3203c8b5f5b7d4928936469a33/README.md),
[Copilot plugin](https://github.com/backnotprop/plannotator/blob/4490839ef5610d3203c8b5f5b7d4928936469a33/apps/copilot/README.md),
[Copilot discovery](https://github.com/backnotprop/plannotator/blob/4490839ef5610d3203c8b5f5b7d4928936469a33/apps/hook/server/copilot-session.ts),
[review-server registry](https://github.com/backnotprop/plannotator/blob/4490839ef5610d3203c8b5f5b7d4928936469a33/packages/server/sessions.ts),
[package license](https://github.com/backnotprop/plannotator/blob/4490839ef5610d3203c8b5f5b7d4928936469a33/package.json),
[MIT file](https://github.com/backnotprop/plannotator/blob/4490839ef5610d3203c8b5f5b7d4928936469a33/LICENSE-MIT),
[Apache file](https://github.com/backnotprop/plannotator/blob/4490839ef5610d3203c8b5f5b7d4928936469a33/LICENSE-APACHE),
[UI component license](https://github.com/backnotprop/plannotator/blob/4490839ef5610d3203c8b5f5b7d4928936469a33/packages/ui/LICENSE).

## 5. Cross-project decision matrix

`Not established` means the sampled evidence did not prove the property; it does not assert universal absence.

| Project | Best reusable idea | Primary integration risk | Dependency recommendation |
|---|---|---|---|
| OpenHands | Canvas/runtime split, history, skill catalog | External runtime scope and unverified supported Copilot bridge | Reference first; conditional UI integration only |
| Vibe Kanban | Executor/worktree/task-and-diff UX | Explicit sunset; protocol and permissive-default ownership | Narrow pattern reuse, not platform fork |
| ChatDev | DAG, progressive skills, detailed instrumentation | In-memory active sessions and provider-loop mismatch | Adapt concepts |
| MetaGPT | Typed SOP/artifact handoffs | Older maintenance and completion-provider assumptions | Adapt concepts |
| SWE-agent | Attempt trajectories and bounded repair | Upstream development shift; patch != verification | Adapt concepts |
| OpenCode | Typed embedded/network clients | Direct provider is not official SDK access proof | Reference, not model boundary |
| Codex | Thread/turn/item protocol and storage boundary | Documented auth does not use this Copilot entitlement | Reference only |
| Cline | Shared runtime host, capability snapshots | Copilot route depends on VS Code host | Reference only initially |
| Ruflo | Task lifecycle and console freshness | Named Copilot package absent; proof weaker than claims | Selective reference only |
| Plannotator | Browser annotations and review feedback | Internal session scraping; optional AI/sharing | Optional integration, explicitly correlated |

## 6. How research changes the proposed architecture

| Finding | Factory design consequence |
|---|---|
| No inspected drop-in meets the Copilot-only boundary | Selected product-agent path requires an authorized model route and trusted admission broker for all role/auxiliary inference; Hermes factory-improvement route is proven separately |
| Frameworks often own their own model/tool loop | Hermes owns the selected factory-improvement inner loop; do not nest a managed Copilot loop inside it; the product-agent harness remains open and the durable outer workflow remains factory-owned |
| Logs, snapshots, trajectories, and reconnect buffers are not crash recovery | Temporal execution + PostgreSQL effect/event/outbox ledgers |
| Worktrees and prompt/tool restrictions are not OS security | Separate constrained agent host, credential-bearing gateway, trusted brokers and credential-free code sandbox |
| Current UI projects expose meaningful lifecycle APIs | Use structured events and typed approvals; do not scrape terminal prose |
| Source/delivery state can diverge from "done" messages | Independent verifier, final-tree checks, immutable evidence bundle |
| Current popular projects can sunset or shift direction | Pin evidence and keep runtime/review integrations replaceable |
| Review integration can silently call other AI providers | Disable optional model features until Copilot-only paths are proved |
| Copilot model access and billing are account/version sensitive | Live capability discovery, unit-aware usage, conservative budget admission |
| Agent visibility is not private model reasoning | Show observable tools, messages, state, evidence, and uncertainty |

## 7. Limitations and follow-up validation

The study is bounded static research of ten projects plus separate official Copilot/Temporal/telemetry documentation. It does not certify performance, security, license compliance, operational reliability, or unattended-use entitlement. Root licenses are not a complete dependency/model/asset/service-terms audit.

Important unknowns remain for implementation: actual subscription model catalog/billing cohort, product-agent runtime selection and authorized model compatibility, safe mediated-tool coding quality, reliable usage observations, and supported recovery behavior. The Hermes factory-improvement runtime has separate authorization and isolation gates. These are explicit [implementation plan gates](../implementation-plan.md), not reasons to substitute an unsupported API proxy.

The next deliverable is an executable compatibility/isolation probe, not a polished mock dashboard or a wholesale fork of any project above.

# Copilot-only model integration

> **Historical research:** the user later removed LiteLLM from the factory design in favor of evaluating Pi's direct Copilot provider inside the broker. The earlier recommendations and credential boundaries below are superseded by the [current model contract](model-runtime.md) and [frontend design](frontend.md); historical evidence and cautions are retained.

Status: historical integration research, conducted 2026-12-02. No SDK package has been installed or executed for this planning task.

**Scope at the time:** this document compared LiteLLM with the official SDK's interfaces, credentials, isolation and recovery settings for the still-unselected software-development runtime. Neither replaces the separately selected Hermes factory-improvement agent. Use the [runtime contracts](model-runtime.md) and [implementation plan](implementation-plan.md) for the current route and proof gates.

## 1. Decision and important current findings

In the initial deployment, every model-backed operation uses authorized Copilot subscription access. This includes specification extraction, decomposition, implementation, review, repair, summaries, reflection, curation, and model-based evaluation. Deterministic tooling needs no model. Initial retrieval uses PostgreSQL full-text/repository search, not a separately billed embedding API.

**Clarification, 2026-12-01:** Copilot is the model-access requirement, not a mandated agent framework. The user selected Hermes as the dedicated agent for improving the factory; the software-development agent runtime remains a separate choice. This document describes a possible official managed runtime for product agents, not a requirement that Hermes use its inner loop. Future provider enablement must be explicit; no hidden external fallback.

**Historical runtime decision:** Hermes is the factory-improvement agent; it is not the selected software-development harness. LiteLLM was then the primary technical gateway candidate because its provider documentation describes per-user OAuth for individual Copilot plans; the user has since removed it from the factory design. The official SDK remains a separate managed-agent candidate, not an OpenAI-compatible raw model endpoint or automatic fallback. Each harness and model route must pass its own account authorization, client-identity, endpoint, tool-call, billing, and mediation proof; see [the runtime separation](model-runtime.md).

The official `github/copilot-sdk` repository currently redirects to **`microsoft/copilot-sdk`**. Its observed README describes the SDK as generally available and documents a v2 native runtime. Current TypeScript examples use **`@microsoft/copilot-sdk`**. Older examples using `@github/copilot-sdk`, a mandatory separately installed CLI, or a CLI subprocess as the only transport are not the current baseline. Package/version compatibility still needs a real spike; a README is not an installation test. [C1]

SDK v2 defaults to an in-process native runtime, which is **not a sandbox and does not provide crash isolation**. For the official managed-runtime adapter, explicitly choose a spawned stdio transport for the factory agent host. Keep that process outside the API and workflow-worker processes. [C2]

Do not:

- Treat a Copilot subscription as an OpenAI-compatible provider API key.
- Use reverse-engineered Copilot proxies, scraped browser tokens, or unofficial request endpoints.
- Assume every model listed on the marketing site is available to this account through this SDK.
- Send fallback requests to another paid provider when Copilot is unavailable.
- Share one individual's credentials as a multi-user service account.
- Confuse GitHub repository access, GitHub Models, Copilot cloud-agent jobs, and Copilot model entitlement.

### LiteLLM gateway candidate

The current [LiteLLM Copilot provider documentation](https://docs.litellm.ai/docs/providers/github_copilot) describes a per-user GitHub OAuth flow for individual Copilot plans, encrypted credential storage in LiteLLM, and OpenAI-compatible model endpoints. Its implementation can keep the Copilot token outside the Hermes and product-agent runtimes, so it is a better fit for `ISO-01` than the SDK's documented credential-bearing runtime. LiteLLM sends the OAuth token as a bearer token to Copilot endpoints; the gateway and its database/key therefore become part of the sensitive credential boundary.

The default user flow uses the VS Code-associated OAuth client ID `Iv1.b507a08c87ecfe98`, `copilot-integration-id: vscode-chat`, and VS Code editor/plugin headers. Do not enable that route unless the actual client identity and direct API use are confirmed as permitted for the user's account. LiteLLM documents a custom-App path using `copilot-developer-cli` with the read-only organization `Copilot Requests` permission; available sources do not establish that it is eligible for an individual plan or that it resolves the direct-API support question. Organization GitHub App authentication is a separate route with organization-level eligibility and billing.

One inbound gateway call may cause multiple upstream requests through retries, streaming recovery, routing, or fallback. A future pinned-version proof must use one deployment, no backup routes/fallbacks, disable retries in both client and gateway, reject caller-supplied retry/routing overrides, record every outbound attempt, and block agent egress directly to Copilot. The gateway must fail closed on missing credentials and must not silently use a shared device-login identity. These controls are not installed or verified. The [repository comparison](research/copilot-repository-integration-review.md) records the source evidence and bounded proof obligations.

### Model-bound data and disclosure

Copilot inference is hosted. An operator granting the factory repository access does not automatically authorize every repository file, issue, command output, artifact, or log to be sent to a model. Before admitting a run, require an explicit, versioned project policy identifying permitted model-visible data classes and an affirmative operator authorization for this hosted inference destination. If a data class is unknown or prohibited, default deny; do not assume `.gitignore`, upstream content exclusions, or dashboard-log redaction are enforced by custom tools.

Apply the policy at the final adapter boundary to every message/context update and every model-bound tool result, summary, excerpt, attachment, and recovery handoff. Source and derive an approved payload before it reaches session history, not after. Keep restricted build inputs outside the model-visible workspace; where local verification must inspect them, expose only an approved structured result from a separate verifier. If that separation or payload inspection cannot be proven for a tool path, block that path. Capture model-bound payloads only in synthetic-data tests or with an explicitly approved non-sensitive fixture; production audit records should retain policy/version and data-class decisions, not restricted payload contents.

## 2. Experimental candidate, not an approved path

**Status at review time: blocked.** LiteLLM was then the primary technical gateway candidate, but its direct Copilot route had unresolved GitHub authorization/client-identity questions and unproved final-payload and physical-request controls; it has since been removed from the factory design. The official SDK is a separate managed-agent candidate whose documented credential path conflicts with `ISO-01`. The diagram below describes only the SDK candidate; it is not a supported or enabled integration.

```mermaid
flowchart LR
    W[Factory workflow worker] --> H[Trusted agent host]
    H --> S[Official Copilot SDK]
    S --> R[Spawned Copilot runtime]
    R -.->|experimental request handler| H
    H -.->|unproven admission IPC| M[Factory model-admission broker]
    M -.-> G[Authorized gateway and Copilot models]
    R -.->|documented auth supplies token to runtime| B[Conflicts with ISO-01]
    R -->|custom tool request| H
    H --> P[Factory policy and tool broker]
    P --> X[Credential-free code sandbox]
    H --> E[Durable event and usage collector]
```

In this candidate managed-adapter path, the Copilot runtime owns the inner model/tool-use loop. Temporal owns the outer lifecycle: dependencies, deadlines, retries, human decisions, recovery, and delivery. Do not nest a Pi/Hermes loop around each SDK turn or treat this as an established model-turn interface. A task may need multiple model calls for one prompt. Runtime `session.idle` means the interaction stopped, **not that the requested software passed verification**. [C3]

At the official SDK v2.0.5 commit `1fa7b4aefd442c38ba42c2508f4ede222fa7a7ee`, [`models.requestHandler`](https://github.com/microsoft/copilot-sdk/blob/1fa7b4aefd442c38ba42c2508f4ede222fa7a7ee/nodejs/src/types.ts#L3878-L3898) is a public but experimental option. The tagged [`CopilotRequestHandler`](https://github.com/microsoft/copilot-sdk/blob/1fa7b4aefd442c38ba42c2508f4ede222fa7a7ee/nodejs/src/copilotRequestHandler.ts#L247-L291) is expressly intended to observe or mutate outbound model-layer requests for both CAPI and BYOK. The client registers its handler with the runtime at startup; its source says outbound model HTTP requests are routed through it for each session. The handler is process-global for that runtime/client, not per session, but receives session/agent/invocation context. For HTTP, the Node adapter buffers the complete request body before invoking `sendRequest`; response bodies (including streaming SSE) are then forwarded. WebSocket requests use a separate hook and message-frame path. This is substantially stronger source evidence for a potential final inference-admission seam than merely finding a generic networking hook. [C16-C20]

This source contract narrows, but does not close, the proof gap. Source inspection does not prove that the deployed runtime routes every model call, retry, compaction, subagent, fallback/denial, or auxiliary inference path through the handler, or that its request identity and final payload are sufficient for our admission and disclosure policy. The per-process handler must correctly map concurrent session/attempt identities; WebSocket message-level coverage, cancellation, re-entrancy, and fail-closed behavior also need pinned-version tests. It does not intercept unrelated runtime traffic such as catalog/authentication operations. These remain explicit proof obligations, not a basis to claim full mediation. [C16-C20]

The SDK's [documented authentication options](https://docs.github.com/en/copilot/how-tos/copilot-sdk/setup/multi-tenancy) scope GitHub identity to sessions or the runtime. In particular, per-session tokens are supplied to `createSession`; the request handler runs in the SDK client process but does not remove the credential from the runtime that constructs authenticated model requests. No supported credential-free runtime arrangement was found in the reviewed public sources. That is not proof of impossibility, but it conflicts with the current `ISO-01` requirement that credentials remain in the gateway outside both agent runtimes. The experimental handler, a spawned process, and tool filtering do not resolve that conflict. A different credential boundary requires an explicit reviewed architecture decision; it must not be enabled as a silent exception.

If a later separately authorized proof investigates this hook, use a dedicated runtime per isolation domain, deny unmediated egress, and classify the complete payload and provenance before forwarding every physical request, including retries, compaction, background calls and child trajectories. Classify catalog/auth traffic separately; deny unknown endpoints and missing required identity. Disable WebSocket transport unless its incremental frames and any server-side context can be fully mediated and tested. A runtime `requestId` is described as unique only while in flight; mint a durable factory dispatch identity and reconcile it with runtime IDs rather than assuming global uniqueness. Do not record authorization-header values or production payloads. Compare broker admissions with independently observed egress and usage; any missing request or unclassifiable payload blocks the route.

The pinned Hermes `copilot-acp` bridge delegates formatted text to a separate CLI agent and does not provide this model-payload hook. Its separate compatibility, credential and billing route remains unproven; a product SDK result cannot establish Hermes compatibility. GitHub ACP is a preview client-to-agent protocol, not an independently proven raw Copilot model API. [C19]

### Recommendation and trade-offs

**Recommendation at review time, superseded:** keep `ISO-01` strict and retain NO-GO, with LiteLLM as the then-primary gateway candidate. LiteLLM documents individual-plan OAuth and a model gateway that can hold the token outside both agent runtimes. However, the default path identifies as VS Code, and GitHub's reviewed public docs do not confirm this direct LiteLLM route as a supported public API for an individual account. The custom-App/`copilot-developer-cli` path has unresolved individual-plan eligibility. The SDK route remains a secondary architectural alternative, but its documented authentication places credentials in the runtime and would conflict with `ISO-01`.

| Option | Benefits | Costs and unresolved risks | Disposition |
|---|---|---|---|
| Keep `ISO-01` and evaluate LiteLLM as the gateway | Preserves credentials outside both agent runtimes; LiteLLM documents per-user OAuth for individual plans and model-turn endpoints. | Direct-route authorization and truthful client identity are unresolved; exact outbound calls, strict no-retry/no-fallback behavior, request admission, payload disclosure, and direct-egress denial remain unproved. | **Historical candidate, removed from factory.** |
| Reclassify a credential-bearing official SDK runtime as a trusted broker boundary | Could use the official SDK authentication/runtime and keep candidate code execution in a separate credential-free sandbox. Official user OAuth documentation describes individual-subscription use through the SDK. | Changes `ISO-01` and expands the trusted computing base to include the SDK/runtime and its lifecycle; still requires complete request/payload mediation, hidden-call denial, token isolation, and account/terms proof. The SDK hook remains experimental, and organization-token access is org-billed rather than the personal-subscription route. | **Secondary alternative**, not adoption; a boundary change needs explicit approval. |

If GitHub does not confirm the LiteLLM route/client identity for the actual account, preserve `ISO-01` and keep Copilot product integration blocked unless the user separately reviews a changed credential boundary. This recommendation does not authorize an experiment, authentication, billed inference, installation, or product implementation.

### Credential-boundary decision, not an approval

At review time, `ISO-01` placed Copilot credentials in the then-proposed gateway outside both agent runtimes. The current requirement instead places them in the trusted credential service/broker; its direct Pi route and client identity remain unproven. LiteLLM is not a current factory candidate.

A possible alternative would deliberately place an official credential-bearing managed runtime inside a larger trusted gateway boundary while keeping model-directed tools and candidate code in separate credential-free sandboxes. This would **increase the trusted computing base** and abandon the current rule that neither agent runtime holds the credential. It would still require complete pre-dispatch payload and physical-request admission, enforcement of tool and egress mediation, isolated session storage, and proof that credentials cannot reach candidate code or repository/deployment operations. A hostname-only allowlist is insufficient when inference and other GitHub APIs share hosts. The experimental handler, token rotation, or a successful login alone cannot prove these controls.

This is an unapproved design alternative, not a finding that it is safe, supported, or available for the user's account. Adopting it would require a separately reviewed threat model and explicit approval of the changed boundary; installation, authentication, billed inference and remote writes would each still require their own scoped authorization. The separate Hermes route would remain unresolved.

### Factory-owned adapter contract

These are proposed factory methods, not claims about SDK method names:

```typescript
interface AgentRuntimeAdapter {
  capabilities(): Promise<RuntimeCapabilities>;
  startTask(input: TaskInvocation): Promise<RuntimeSessionRef>;
  resumeTask(input: ResumeInvocation): Promise<RuntimeSessionRef>;
  stream(session: RuntimeSessionRef): AsyncIterable<NormalizedAgentEvent>;
  stop(session: RuntimeSessionRef, reason: string): Promise<StopReceipt>;
  readUsage(session: RuntimeSessionRef): Promise<UsageObservation>;
}
```

Keep official-adapter imports, generated SDK types, authentication details, runtime event mapping, and experimental handling inside `packages/copilot-runtime`. Separate model-access/harness contracts from this implementation, as specified in the model/runtime design. Business workflows use the stable factory interface. Pin SDK, native runtime, platform image, and adapter version together. No `any`-based event forwarding to the browser.

### Documented API surfaces, not yet tested locally

| Requirement | Observed SDK surface | Factory treatment |
|---|---|---|
| Discover permitted models | `client.listModels()` / `models.list` | Discover at login/startup and refresh on policy or availability changes |
| Crash-separated runtime | `RuntimeConnection.forSpawnedStdio(...)` | Explicit transport, controlled environment and working directory |
| Minimal host configuration | Client `mode: "empty"` | Candidate for mediated-tool setup; prove in spike |
| Stream task progress | `events.streaming`, `session.on(...)` | Normalize and durably ingest before projecting |
| Limit tool exposure | `tools.availableTools`, `tools.excludedTools` | Exact custom-tool allowlist; not a permission grant |
| Authorize tool calls | `permissions.onRequest` | Default deny; broker policy remains authoritative |
| Versioned skills | `skills.directories` and skill enablement options | Factory-approved read-only skill packages only |
| Restrict hidden delegation | `agents.includedBuiltinAgents` | Explicitly empty in initial factory tasks; reapply on resume |
| Resume conversations | Session IDs and SDK persistence | Persist IDs and session storage; not sufficient to resume workflow side effects |
| Tool invocation context | Handler receives `sessionId` and `toolCallId` | Record them, but test durable execution correlation and ID reuse; do not treat the pair alone as an exactly-once key |
| Conservative transcript loading | `allowTranscriptRecovery: false` | Reject a damaged cold-load transcript instead of silently dropping records; already-resident sessions need separate handling |
| Pending work on resume | `continuePendingWork: false` | Default to no automatic continuation until reconciliation and compatibility tests establish a safe alternative |
| Live token observations | `assistant.usage` | Persist immediately; ephemeral and not replayed on resume |
| Account quota | `account.getQuota`, session quota APIs | Capability-detect; retain source, timestamp, missing values, and experimental status |
| Aggregate usage | `session.usage.getMetrics` | Reconcile against live ledger; do not sum both sources |
| Session spend control | `execution.limits.maxAiCredits` | Soft cap, experimental; minimum and accounting-window semantics must be respected |
| Logical turn control | `execution.maxToolTurns` | Not a global child-agent, retry, or auxiliary-call budget |

The methods above were inspected in pinned documentation/source, not tested locally. Current quota/aggregate APIs are documented as experimental. [C4-C10]

## 3. Authentication and credential boundaries

Pi's native Copilot provider and Hermes's pinned Labs plugin are documented in [the new research](research/self-learning-landscape.md). Their existence does not establish a GitHub-supported public inference contract; the Hermes plugin explicitly disclaims support. Evaluate actual authorization, client identity, terms, capability/tool fidelity, usage and maintenance before enabling an alternate harness path. An official-CLI ACP bridge is agent delegation, not automatically a model-only adapter. No native integration is installed or verified here.

For a separately approved SDK-based single-user installation, evaluate the official signed-in-user authentication path or a documented user OAuth integration. The SDK docs describe stored Copilot login credentials and explicit user-token configuration. **Do not assume `gh auth status` proves Copilot entitlement or that a host keychain is automatically available inside a container.** The SDK-specific onboarding spike would need to prove the chosen flow on macOS and the intended Linux runtime. [C4]

The current official server-to-server guidance documents two organization-attributed routes, not a way to turn an individual Copilot subscription into gateway credentials: GitHub Actions' `GITHUB_TOKEN` requires an organization-owned repository and the organization policy allowing Copilot CLI billed to that organization; other services require an eligible organization's GitHub App with the `Copilot Requests` permission. The App installation token expires after one hour, is billed to the owning organization, and is explicitly passed to the SDK/runtime. The docs describe no broker-side token exchange that keeps this credential outside the runtime. Neither route is established for this personal-subscription deployment, and neither resolves `ISO-01`. [C23]

For either software-development agents or the Hermes factory-improvement agent, Copilot credentials must remain in the separately authorized model gateway; neither agent runtime receives unrestricted credentials or a direct provider route. A candidate SDK arrangement that requires credentials in the agent process, or bypasses final-payload and physical-request admission, is blocked rather than an implicit exception. A different credential boundary would require a separately reviewed architecture and explicit user approval; it is not part of v1. Keep repository credentials separately within the GitHub broker boundary. Do not put credentials in the dashboard, browser local storage, prompts, tool arguments, terminal output, model context, artifacts, build environment, or repository.

Use separate identities and permissions for:

1. Copilot inference, attributable to the entitled user.
2. Repository checkout/push/PR operations, preferably a least-privilege GitHub App.
3. The human's own GitHub identity for merge; the v1 factory cannot perform merge.
4. Production deployment, disabled in the initial release.

The inference credential may itself have broader GitHub scopes: do not hand it to repository tools merely because it works. Establish the narrowest officially supported inference credential and record its actual authority without recording the token. Do not assume an inference-only token is available. If it has broader authority, the Phase 0 threat-model proof must establish that default tools, OS access, and network paths cannot use it to perform prohibited repository or production actions; otherwise block. Source credentials must never be mounted into code execution sandboxes. GitHub `Contents: write` can authorize merge APIs as well as branch publishing, so a least-privilege token alone does not enforce the human-only v1 merge boundary. Verify actual protected-branch restrictions and isolated broker capabilities for each target repository.

Run the agent host/runtime under a dedicated unprivileged OS identity or equivalently isolated container with a minimal filesystem view, no interactive user's home, SSH keys, repository credential, Docker socket, or production secrets. Under the current v1 boundary it must not receive Copilot credentials or reach Copilot directly; permit only narrowly authorized broker communication and deny other private, loopback, metadata and provider destinations. Test host and Docker Desktop networking separately. A hostname allowlist is not a substitute for scope restrictions: the same GitHub host may expose both inference-related and repository APIs.

On expiry or revoked entitlement: mark `blocked:authentication`, stop new turns, retain artifacts and checkpoints, and show a reauthentication action. Resume only after fresh authentication and authorization checks. Do not repeat failing prompts in a loop.

Future multi-user deployments require user-attributed OAuth/token isolation or an explicitly supported organization-attributed model. The docs describe organization server-to-server options, but these are not an entitlement automatically granted by one user's subscription. Validate plan, organization policy, permitted automation, attribution, and terms before that deployment. [C4]

Runtime-persisted permissions and configuration are also security state. Do not accept permanent approvals from an agent or reuse broad host permissions. If using the SDK's `sessionFs`, isolate its backing namespace per session because remembered choices are not automatically partitioned by session ID; coordinate writers and preserve the same namespace on resume. Without it, isolate and explicitly control the runtime's host-backed configuration. Test these boundaries and reapply policy on every resume. [C9]

The SDK documents concurrent access to the same session as undefined, and context compaction as a way to manage model-window size. Enforce exclusive session ownership and keep critical task criteria/decisions in factory-owned artifacts; an "infinite" session is not an unlimited autonomous-work guarantee. [C9]

## 4. Model routing without separate provider keys

Define roles as **capability profiles**, not hard-coded vendor names:

| Profile | Used for | Selection policy |
|---|---|---|
| `economy` | Labels, progress summaries, simple extraction | Least costly permitted model that passes the role's evaluation |
| `balanced-code` | Routine implementation and tests | Account-available model with tools and required context capacity |
| `deep-reasoning` | Complex design, hard repair, high-risk review | Explicit permitted upgrade, within remaining budget |
| `independent-review` | Challenge implementation and acceptance evidence | Separate context; a different available model is optional, not mandatory |

At startup discover models, filter by account/org policy and needed capabilities, then allow the operator to assign model IDs to profiles. A task records the requested profile, resolved model, observed actual model when reported, catalog timestamp, reasoning/context options, and routing policy version.

If a model disappears, refresh the catalog and block or apply an explicitly authorized compatible binding through the documented pause, reconcile and fresh-attempt handoff. Never silently route, alter an immutable run pin, choose a more expensive model, or require a new provider key. A provider `auto` option is unsupported unless actual resolution and the operator's policy can be verified; show uncertainty.

No concrete model name is required for the blueprint to work. A separate reviewer context is useful but does not guarantee independent reasoning or correctness.

## 5. Usage, allowances, and budgeting

### Current billing is not universally premium-request based

Current GitHub documentation describes **AI-credit, token-based billing** for individual plans; 1 AI credit equals USD 0.01. Legacy premium-request billing documentation now explicitly applies only to certain existing annual Pro/Pro+ subscribers. The user's plan and billing cohort are unknown. Therefore do not promise a fixed number of free agent runs, assume 300/1,500 premium requests, or equate every SDK call with one billed prompt. [C11-C13]

The SDK README's brief billing language and older examples may lag the dedicated usage/pricing pages. Use live account observations plus current billing documentation, and explicitly label the billing model. Never interpret `assistant.usage.cost` as dollars: the current guide describes that field as a premium-request multiplier. [C7]

Track:

- Per-call input/output/cache token counts when reported.
- Actual AI-credit observations separately from local estimates.
- Account remaining allowance and reset time when authoritative and available.
- The unit, billing cohort, observation source, API version, timestamp, and confidence.
- Usage outside this factory as account consumption, not attributed factory work.
- In-flight reservations, committed usage, estimated usage, and unknown usage.

If token input totals already include cache reads/writes, do not add them again. If a call's final usage was lost, preserve an unknown interval and attempt aggregate reconciliation; do not replace it with zero. SDK live usage events are ephemeral. Aggregate APIs are not additional consumption. [C7]

### Admission policy

Start with one active model-backed task per account as a conservative product default, configurable after measurement; this is **not a published GitHub limit**. Increase only within observed fair-use and rate limits. Every worker and project shares the same account-wide admission ledger.

Before dispatch, reserve an operator-configured envelope against the remaining factory budget. A shared admission check prevents two tasks from independently spending the same allowance. Reservations move through `reserved`, `in_flight`, `settled`, `released`, or `unknown_held` as described in the [operating contract](autonomous-operation.md#6-budget-identity-and-approval-controls). Never auto-release a dispatched unknown call merely because its lease or timer expired. Record late observations idempotently; account-level quota changes do not necessarily attribute spend to this factory. Meter all planning, repair, summary, review, and runtime auxiliary calls where the SDK reports them, not only coding calls.

Neither estimates nor SDK soft caps guarantee an exact spending ceiling: in-flight responses, hidden account activity, delayed metering, and concurrent calls can overshoot. Use a safety margin, stop admitting early, retain an emergency stop, and configure GitHub's additional-usage budget/stop controls if the operator wants no overage. If a hard limit is required but cannot be enforced with available data and controls, block new work rather than claim the limit is guaranteed. Infrastructure costs remain separate.

The current SDK documents a minimum `maxAiCredits` of 30 and post-call enforcement; do not send a smaller value as if it were a supported hard cap. A factory envelope below a runtime minimum must use factory admission/turn/time controls and disclose possible overshoot, not silently raise the approved spend. [C10]

On 429/capacity errors, respect retry guidance and bounded exponential backoff with jitter. Distinguish temporary capacity from quota exhaustion, model retirement, invalid credentials, network failure, and content-policy failure. No identity rotation or quota circumvention. [C12]

## 6. Isolation approach to prove first

Recommended: the trusted Copilot runtime cannot directly execute repository code. It sees only approved custom tools:

- Read/search bounded repository content through the broker.
- Apply patches in a particular sandbox workspace.
- Invoke named build/test tasks in that sandbox.
- Run controlled sandbox commands if the skill explicitly requires them.
- Publish typed findings/artifacts and request human clarification.

Use an exact tool exposure allowlist, deny undeclared or unknown permission kinds, disable implicit MCP/plugin/repository-configuration discovery, and disable autonomous nested agent creation initially. An empty custom tools array is **not** proof that built-in tools disappeared. Tool exposure filtering and OS/network isolation are different controls. [C5-C6]

All commands execute in a separate credential-free container or VM with no route to internal control-plane services. The agent runtime has no source checkout mount, Docker socket, Copilot or repository credential, shell access to secrets, or production credential. Prove that built-in tools, subagents, and any enabled MCP paths cannot bypass the broker or execute repository-controlled content in a privileged process.

This design deliberately sacrifices some built-in coding conveniences for a testable trust boundary. If the current SDK cannot operate effectively with only mediated tools, stop at the spike: document the exact blocker and seek an explicit architecture decision. Do not quietly put entitled user credentials inside an untrusted build container.

## 7. Alternative SDK compatibility spike

Only after the credential-boundary conflict is resolved, and with separate authorization for any installation, account access or inference, a candidate can undergo a small disposable probe and evidence bundle before enablement. This does not replace or reuse the separate Hermes factory-improvement proof:

1. Install and pin the supported SDK/runtime pair; record native platform compatibility.
2. Prove official authentication using this account without exposing credentials.
3. Discover actual models, select one allowed model, and complete one small task.
4. Prove a second role/profile uses Copilot too; no external provider SDK.
5. Receive messages, tool start/end, errors, idle, usage, and subagent events if enabled.
6. Invoke one custom sandbox tool with built-in execution tools unavailable; attempt forbidden shell/network/Git operations and prove denial.
7. Interrupt a session around tool execution and checkpoint publication; prove invocation/receipt correlation and policy reapplication without duplicating an external effect. If a safe correlation cannot be established, prove a verified fresh-session handoff or explicit block instead of inventing a missing result.
8. Observe account quota and session usage capabilities, including unsupported/unknown responses.
9. Verify soft spend and logical-turn limits without exceeding an operator-approved probe budget.
10. Kill the spawned runtime; prove API/workflow worker survival and explicit dashboard failure reporting.
11. Cold-load a damaged transcript with `allowTranscriptRecovery: false` and verify visible blocking; verify `continuePendingWork: false`, session permission isolation, and the distinction between cold loading and reconnecting a resident session.
12. Record supported authentication/token types and the effective authority and refresh behavior, including locked-keychain, idle, sleep, and reboot cases. Enumerate default tools/MCP and verify that unknown permissions, unauthorized repository access, host files, and prohibited network paths are denied without exposing credentials.
13. In a disposable repository, probe the intended broker identity, branch protection, stale-review behavior, conditional branch updates, and direct/asynchronous merge denial after human approval. Test whether factory-originated PRs or pushes trigger automation and whether their jobs can reach test-only canary secrets; never test these effects against a real production branch.
14. Measure cancellation and metering latency, the behavior of late/lost usage, and runtime/sandbox process cleanup under the selected Temporal and host versions. Exercise a quiesced session-store backup and a deliberately interrupted copy; record the supported recovery boundary.
15. Use a synthetic restricted marker in a local build input and command output; capture model-bound payloads at the adapter and prove the marker cannot enter prompts, tool results, summaries, artifacts, session history, or recovery handoffs under the configured disclosure policy.
16. Complete one disposable TypeScript issue with a prewritten failing acceptance assertion using only the intended mediated tools and approved budget. A clean verified local candidate is a required go/no-go result. Separately interrupt after a published mutation and record safe continuation/fresh handoff or an actionable block; do not count blocking as successful recovery.
17. For every supported transport, compare the experimental handler's admitted calls with independently observed inference egress, including deliberately induced denial, retries, compaction, subagent and background paths. Verify complete-payload/provenance handling and factory-minted durable physical-call identities; block any untestable or missing class.
18. Establish an officially supported credential arrangement that satisfies the selected boundary, record only header names and effective authority, and verify that neither agent nor sandbox can access credentials or bypass the broker. Do not rely on SDK test-only endpoint overrides, fake tokens, or an unapproved provider fallback.

Exit with a compatibility matrix, pinned versions, normalized event fixtures, billing-unit observations, repository/CI safety evidence, model-disclosure proof, and a go/no-go decision. Do not make a broad factory runnable with `approveAll` while postponing isolation. Revalidate each real repository's posture before its first write even if the disposable fixture passed.

## Primary sources

Pinned SDK evidence uses commit `d6df9a8f5298a740075c5dc8980512dccf7bf259`, observed 2026-11-30.

- [C1: Official SDK README and current migration/availability notes](https://github.com/microsoft/copilot-sdk/blob/d6df9a8f5298a740075c5dc8980512dccf7bf259/README.md)
- [C2: In-process hosting and crash-isolation warning](https://github.com/microsoft/copilot-sdk/blob/d6df9a8f5298a740075c5dc8980512dccf7bf259/docs/setup/in-process-runtime.md)
- [C3: Runtime loop and idle versus task-complete semantics](https://github.com/microsoft/copilot-sdk/blob/d6df9a8f5298a740075c5dc8980512dccf7bf259/docs/features/agent-loop.md)
- [C4: Official authentication paths and entitlement distinctions](https://github.com/microsoft/copilot-sdk/blob/d6df9a8f5298a740075c5dc8980512dccf7bf259/docs/auth/authenticate.md)
- [C5: Tool exposure, transport, and agent/skill types](https://github.com/microsoft/copilot-sdk/blob/d6df9a8f5298a740075c5dc8980512dccf7bf259/nodejs/src/types.ts)
- [C6: Changing tools does not remove built-in tools](https://github.com/microsoft/copilot-sdk/blob/d6df9a8f5298a740075c5dc8980512dccf7bf259/docs/features/changing-tools.md)
- [C7: Usage and billing metrics, experimental APIs, and ephemeral usage](https://github.com/microsoft/copilot-sdk/blob/d6df9a8f5298a740075c5dc8980512dccf7bf259/docs/features/usage-and-billing.md)
- [C8: Streaming event contracts and startup gaps](https://github.com/microsoft/copilot-sdk/blob/d6df9a8f5298a740075c5dc8980512dccf7bf259/docs/features/streaming-events.md)
- [C9: Session storage, resume, and persisted permission boundaries](https://github.com/microsoft/copilot-sdk/blob/d6df9a8f5298a740075c5dc8980512dccf7bf259/docs/features/session-persistence.md)
- [C10: Soft session budgets and logical-turn limitations](https://github.com/microsoft/copilot-sdk/blob/d6df9a8f5298a740075c5dc8980512dccf7bf259/docs/features/session-limits.md)
- [C11: Current model pricing and AI-credit units](https://docs.github.com/en/copilot/reference/copilot-billing/models-and-pricing)
- [C12: Rate and usage limits](https://docs.github.com/en/copilot/concepts/billing-and-usage/individuals/usage-limits)
- [C13: Current individual billing](https://docs.github.com/en/copilot/concepts/billing-and-usage/individuals/billing) and [legacy billing scope](https://docs.github.com/en/copilot/reference/copilot-billing/request-based-billing-legacy/copilot-requests)
- [C14: Skills](https://github.com/microsoft/copilot-sdk/blob/d6df9a8f5298a740075c5dc8980512dccf7bf259/docs/features/skills.md) and [custom agents](https://github.com/microsoft/copilot-sdk/blob/d6df9a8f5298a740075c5dc8980512dccf7bf259/docs/features/custom-agents.md)
- [C15: Model discovery implementation](https://github.com/microsoft/copilot-sdk/blob/d6df9a8f5298a740075c5dc8980512dccf7bf259/nodejs/src/client.ts)
- [C16: Experimental outbound request handler and credential option](https://github.com/microsoft/copilot-sdk/blob/1fa7b4aefd442c38ba42c2508f4ede222fa7a7ee/nodejs/src/types.ts#L3840-L3898)
- [C17: Buffered HTTP request assembly](https://github.com/microsoft/copilot-sdk/blob/1fa7b4aefd442c38ba42c2508f4ede222fa7a7ee/nodejs/src/copilotRequestHandler.ts#L749-L790)
- [C18: Experimental request identity, transport and interaction metadata](https://github.com/microsoft/copilot-sdk/blob/1fa7b4aefd442c38ba42c2508f4ede222fa7a7ee/nodejs/src/generated/rpc.ts#L29649-L29690)
- [C19: Hermes ACP client method handling](https://github.com/NousResearch/hermes-agent/blob/a428f5344f777ccafe389c79d5b09384abef1437/agent/acp_client.py#L548-L559)
- [C20: v2.0.5 request-handler implementation and HTTP/WebSocket dispatch](https://github.com/microsoft/copilot-sdk/blob/1fa7b4aefd442c38ba42c2508f4ede222fa7a7ee/nodejs/src/copilotRequestHandler.ts#L247-L338)
- [C21: v2.0.5 experimental `models.requestHandler` contract](https://github.com/microsoft/copilot-sdk/blob/1fa7b4aefd442c38ba42c2508f4ede222fa7a7ee/nodejs/src/types.ts#L3878-L3898)
- [C22: v2.0.5 client registration of the handler](https://github.com/microsoft/copilot-sdk/blob/1fa7b4aefd442c38ba42c2508f4ede222fa7a7ee/nodejs/src/client.ts#L1485-L1495)
- [C23: Official Copilot SDK server-to-server authentication](https://docs.github.com/en/copilot/how-tos/copilot-sdk/auth/server-to-server-tokens)

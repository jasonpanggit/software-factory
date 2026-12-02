# Swappable models and agent harnesses

Status: research-backed proposal, updated 2026-12-02; one bounded Pi/Copilot text-only probe succeeded, but no factory runtime or product integration exists.

## 1. Confirmed separation

**Preferred candidate: Pi's direct Copilot provider inside the factory's trusted admission broker.** Pi's provider code can connect without LiteLLM, so LiteLLM is not a factory dependency. This is source evidence, not proof of authorized use or a working factory integration. The broker, credential isolation and per-request admission remain necessary factory controls; they are not a requirement to install another model-router product.

The user removed LiteLLM from the factory architecture. Their existing gateway for Claude Code is outside the factory and must not be changed. The direct route changes the earlier **OpenAI-compatible-only upstream** assumption: the broker may provide an OpenAI-compatible interface to Hermes while Pi uses model-specific upstream protocols. Each binding needs its own authorization, disclosure and budget. Do not infer that every subscription model is available or that client capabilities and billing are identical.

The design has two deliberately separate agent systems:

- **Software-development agents** handle user projects and, after explicit admission, the factory meta-project: intake, planning, implementation, verification support, review, repair, integration, and delivery preparation. Their production harness is **not selected yet**; a user-project scope does not grant factory access.
- **The factory-improvement agent** analyzes governed factory outcomes and proposes improvements to factory code, skills, prompts, or strategy. The user selected **Hermes for this meta-agent**, not as the default harness for user-project work. It operates only on the factory meta-project under stricter permissions and cannot self-promote, merge, or deploy.

These are different roles, execution policies, project scopes, and runtime instances. A shared model broker does not make their harnesses or permissions interchangeable. Separate these independent decisions:

| Layer | Responsibility | Replaceability |
|---|---|---|
| Factory orchestration | Durable tasks, deadlines, dependencies, receipts, budgets, human decisions | Temporal remains the proposed outer lifecycle |
| Methodology | Spec Kit-compatible constitution, spec, plan, tasks and convergence artifacts for both project types | Reviewed, pinned adapter; never a model route, tool grant or verifier |
| Software-development harness | Conversation/tool loop, context assembly, agent events for admitted development work | Unselected; choose a conforming adapter after Phase 0 compatibility and safety evaluation |
| Factory-improvement harness | Runs the meta-agent for factory self-enhancement | Hermes selected by the user; its own model route, tool policy, telemetry and compatibility must be proven |
| Model access | Configured model bindings, inference transport, capabilities, auth, metering | Pi Copilot provider inside the trusted broker; no LiteLLM dependency |
| Learning | Evidence, scoped experience retrieval, experiments, proposed skills | Factory-owned records/contracts, not a harness's private memory format |

This distinction supersedes earlier passages that made Hermes the runtime for ordinary product-development roles. The existing isolation, disclosure, effect-ledger, human merge/deploy, and review boundaries still apply to both systems, with separate identities and narrowed policy.

## 2. Runtime decisions and model access

| Choice | Observed strength | Factory-specific work / limit |
|---|---|---|
| **Hermes: selected factory-improvement agent** | Integrated skills/memory, Python agent loop, and a generic custom-provider interface | Separate meta-agent runtime; isolate it from the live installation, disable or mediate mutable memory, skills, discovery, delegation and fallback, and prove its route through the broker |
| **Pi Copilot provider: preferred model-access candidate** | One corrected, bounded `gpt-5.6-sol` Responses request returned HTTP 200 and the expected synthetic text | The five-request run included one inference and no retry or policy write. Earlier Claude, MAI and misconfigured GPT-5.6 attempts returned HTTP 400 with unknown causes. One text response does not prove future authorization, tool fidelity, complete transport mediation, or OS isolation. Further live requests require fresh approval. |
| **Broker-facing OpenAI-compatible adapter: candidate** | Hermes documents a generic custom-provider interface | The factory must implement and prove any required protocol translation, streaming, tool calls, errors and admission; this is not supplied merely by Pi's provider |
| **Software-development harness: open decision** | A conforming harness owns the development tool loop | Select only after model-turn/tool-loop compatibility, mediation, recovery, isolation and observability proof; Hermes's separate selection does not select this runtime |

Later catalog-only discovery reported `mai-code-2-flash` as picker-enabled, policy-enabled and supporting Chat Completions; its catalog-guided inference used Chat Completions and returned HTTP 400. Pi's pinned provider maps `mai-*` models to Responses, so that attempt was not a faithful Pi-native call. The first completed `gpt-5.6-sol` Responses request also returned HTTP 400; only a safe non-JSON format diagnostic was emitted. A post-run audit found that its hand-built model omitted Pi's four static Copilot identity headers. After correction and fresh user approval, a single current-catalog-confirmed `gpt-5.6-sol` Responses request returned HTTP 200 and exactly matched the synthetic prompt. The run made five upstream requests, with no policy writes or retries. This establishes that one bounded text call worked; it does not establish why the earlier request failed, future entitlement, full production integration or complete isolation.

Hermes is the agent for improving the factory, not the selected harness for ordinary software-development agents. Keep separate `SoftwareAgentHarnessAdapter` and `FactoryImprovementAgentAdapter` contracts, with separate identities and proof. Both use only the factory-controlled broker after individual compatibility and isolation checks pass. Pi's provider library and login are proposed dependencies of the trusted broker, not credentials or unrestricted provider access granted to either agent. Historical route findings remain in [Copilot research](copilot-integration.md).

### Direct Pi provider and broker-facing contract

The broker exposes a bounded model-turn interface to each runtime. For Hermes, a private authenticated OpenAI-compatible Chat Completions adapter is a candidate; prove the actual Hermes client, transport and translation rather than assuming compatibility. Pi's [Copilot provider](https://github.com/earendil-works/pi/blob/c61040c273f36951e1df3fdd4338d6fc41239427/packages/ai/src/providers/github-copilot.ts) selects OpenAI Chat Completions, OpenAI Responses or Anthropic Messages according to the model. The adapter must preserve the required semantics across the selected pair of protocols, or explicitly block that binding. The product-development harness can use a separate proven broker adapter; Pi's full agent is not assumed to be selected.

| Capability | Initial treatment |
|---|---|
| Requests and responses | Verify text messages, model selection, success/errors and required generation settings through the broker, the pinned Pi provider and each actual upstream protocol; reject unsupported or silently transformed fields. |
| Tools | Verify function/tool-call IDs, JSON arguments, tool results and multi-turn ordering end to end for each harness/model combination. A role needing tools cannot run if its required tool semantics are unsupported. |
| Streaming | Where enabled, verify SSE framing, partial tool calls, termination, cancellation and interrupted-stream behavior. Non-streaming is acceptable if the selected harness supports it; dashboard workflow events do not depend on token streaming. |
| Model discovery | Show only models supported by the pinned Pi provider and observed for the authorized account where the catalog is available; distinguish unknown, unavailable and unsupported entries. Discovery is not proof of invocation or of every subscription model. |
| Usage and limits | Preserve provider-reported units and provenance; missing usage is unknown, not zero. Request count, time and concurrency are separate from monetary spend; no hard money cap is claimed without an enforceable provider-side limit. |

The proposed [setup UI](frontend.md#6-operations-and-inventory-screens) explicitly authorizes the network steps needed to connect the Copilot account, including the catalog lookup performed by Pi's login and token refresh; connecting is not permission for inference or account-policy changes. Credentials are held only by a trusted secret service and read by the broker, never exposed to agents, persistent browser storage, logs or run records. Pi's injectable `CredentialStore` is a candidate integration point, not evidence that the planned secret store works. Pin the authorized account/credential identity per run; serialize token refresh against rotation and revocation without changing that identity. Validate provider destinations, TLS and redirect behavior, and reject caller-controlled endpoint, credential, retry and fallback overrides. Authentication, data-disclosure permission, billing and each live probe require explicit authorization; no extra subscription or zero-cost usage is assumed.

**Pi identity exception; authorization and login side effects remain gates.** The operator explicitly changed the factory rule to allow the pinned Pi provider's VS Code-identifying client behavior for evaluation; preserve Pi's declared identity as-is and do not fabricate or alter identity, attribution, or billing signals. This is an architecture decision, not evidence that GitHub endorses or permits this route for the account. The pinned Pi [login source](https://github.com/earendil-works/pi/blob/c61040c273f36951e1df3fdd4338d6fc41239427/packages/ai/src/auth/oauth/github-copilot.ts) can automatically POST to enable unconfigured model policies and uses GitHub `copilot_internal` endpoints. Do not execute it until the exact use is authorized and policy writes are prevented by an enforceable control; a separate policy change still requires explicit approval. Report blocked writes and model status; if prevention cannot be guaranteed, the direct route stays blocked. Source availability and this exception do not establish endorsement, entitlement, terms or billing.

One request may create multiple upstream attempts through provider or session retries. Disable automatic retries, fallback and stream continuation and verify the pinned behavior. A deliberate retry requires a new broker admission and reservation. If one admitted call cannot be proven to produce at most one inference attempt, enforce admission immediately before **each** physical attempt; observing attempts afterward is not sufficient. Compare admissions against independently observed traffic, including failures and interrupted streams, before enabling the route.

The [synthetic adapter spike](../.planning/spikes/002-pi-model-adapters/README.md) found that Anthropic preferred-strict-tool fallback can send a second request even with `maxRetries: 0`. With message-thread support explicitly enabled on a synthetic model, thread fallback also resent despite `maxRetries: 0`; disabling continuation prevented that resend in the fixture. The injected fetch observed the attempts; this does not prove complete transport interception or that the real Copilot catalog enables threads. Disable unsupported fallbacks or admit every physical attempt, including other resend paths. In the [OAuth fixture](../.planning/spikes/001-pi-transport-boundary/README.md), denying a policy write still left the synthetic model in Pi's returned `availableModelIds`; that list does not prove the policy was enabled.

The official [Copilot SDK authentication guide](https://docs.github.com/en/copilot/how-tos/copilot-sdk/auth/authenticate) documents signed-in-user and OAuth-app methods requiring a subscription; its separate [organization server-to-server route](https://docs.github.com/en/copilot/how-tos/copilot-sdk/auth/server-to-server-tokens) requires organization policy and bills the organization. The [SDK agent-loop documentation](https://github.com/microsoft/copilot-sdk/blob/9f6c6071e43fd82c48bbc720187d55ddcbddb98b/docs/features/agent-loop.md) describes a runtime-owned tool loop, not a proven drop-in model-turn endpoint for this design. These official SDK facts do not authorize Pi's editor-identifying client; the operator's architecture decision accepts that identity for evaluation but does not establish provider authorization.

The operator chose to retain Pi and explicitly approved its pinned client identity for evaluation. A support ticket is optional, not a prerequisite for continued offline validation: the reviewed public [acceptable-use policies](https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies) do not specifically determine whether this Pi integration is permitted, and no legal conclusion follows from them. Relevant official documentation, an administrator or [GitHub Support](https://docs.github.com/en/support/contacting-github-support/creating-a-support-ticket) may help clarify internal endpoints, plan, automation, billing and supported alternatives. A support inquiry is not itself authorization; neither this architecture decision nor any route approval waives the remaining proof gates.

For enterprise accounts, GitHub documents [SDK user OAuth](https://docs.github.com/en/copilot/how-tos/copilot-sdk/setup/github-oauth) using the user's Copilot subscription. Its separate [organization-installed GitHub App mode](https://docs.github.com/en/copilot/how-tos/administer-copilot/manage-for-organization/manage-app-copilot-access) is in public preview, bills the organization, and requires organization permission and policy approval; enterprise or personal installations do not qualify for that mode. Neither document establishes that Pi supports these authentication paths or that they satisfy the factory's model-turn and credential-isolation contracts. No change of provider or additional subscription is implied.

The operator approved a bounded synthetic live test and then explicitly changed the no-editor-impersonation rule to allow Pi's pinned client identity for evaluation. This does not resolve applicable authorization for Pi's internal route. Pi's pinned [custom-provider interface](https://github.com/earendil-works/pi/blob/c61040c273f36951e1df3fdd4338d6fc41239427/packages/coding-agent/docs/custom-provider.md) can represent a different authentication or streaming implementation, but it does not supply a documented Copilot model-turn endpoint. GitHub's SDK supports user OAuth, but its documented runtime owns the agent loop and can make model calls outside the visible turn sequence, including compaction. A Pi-to-SDK bridge is therefore an unproven architectural alternative, not a compatible replacement or an enforceable one-physical-request limit. Pi and the SDK both mention `COPILOT_GITHUB_TOKEN`; the shared variable name does not establish interchangeable credentials or permission to call Pi's endpoint. [GitHub Models](https://docs.github.com/en/github-models) is a separate, retired service and is not an alternative. Do not connect or run inference until applicable authorization, policy-write prevention and physical-request/credential isolation controls are proven.

The [historical parallel-capacity research](research/copilot-parallel-capacity.md#offline-evidence-analyzer) includes a provider-neutral offline interval analyzer, not proof of capacity. The selected endpoint, account, model and both agent systems need their own approved compatibility and concurrency evidence; begin with one active model task per account.

The existing gateway may also serve Claude Code or other clients. The factory broker can limit **factory** requests only; it cannot observe or reserve usage from clients that bypass it. An account-wide ceiling is valid only if all relevant traffic shares a proven upstream limiter or the account is exclusively reserved for the factory during the bounded run. Otherwise label limits and observations as factory-scoped, retain external usage as unknown, and block policies requiring an enforceable account-wide cap. Do not change the existing gateway's shared configuration or disrupt other clients without separate approval.

### Pi provider patterns

[Pi's source-pinned provider research](research/self-learning-landscape.md#pi--programmable-harness-and-model-abstraction) supports separating provider, protocol, model ID and capability records. Pi's native Copilot provider can filter its known model catalog using account information; it may expose a different set from the existing gateway, but this is untested and cannot add aliases to that gateway. Hermes's separate direct-Copilot Labs plugin is explicitly unsupported, so the preferred proposal keeps Hermes behind the factory broker instead of relying on that plugin.

Pi remains a **candidate**, not the selected software-development harness. If evaluated, route every primary and auxiliary call through the factory broker, disable unapproved resource discovery and provider retries, and prove session-level retries, compaction, cancellation, tool mediation and recovery. Pi's payload callback runs before its optional provider-retry wrapper, so the callback alone cannot establish one admission per physical request. Its streamed usage object starts at zero when no usage arrives; the factory must track whether usage was actually reported and preserve missing usage as unknown. Do not copy Pi's literal credential files or executable credential commands into the factory's untrusted runtime.

## 3. Contracts and ownership

Proposed factory contracts below are conceptual, **not SDK method names**.

### Model binding and access

Each immutable `ModelBinding` includes:

- Provider/adapter identity, configured or discoverable model ID, capability observations or explicit unknown status, account reference where applicable, and model version/fingerprint if exposed.
- Profile revision, approved alternative bindings for deliberate re-admission, context/output limits, reasoning setting when supported, schema/tool/vision requirements, and learning compatibility cohort. Automatic fallback is disabled.
- Disclosure destination/policy reference, pricing/usage-unit observation, and shared account admission limits.

No API key or credential material is persisted in run state, browser storage, agent memory, or prompts. The planned device flow keeps provider tokens in the trusted credential-handling process; the browser receives only short-lived user-facing verification details, never tokens. Display model families separately from concrete catalog IDs; two providers can expose the same display name with different capabilities and accounting.

Each immutable role profile binds a prompt revision/digest, skill-set revision, `ModelBinding`, context and output ceilings, supported generation parameters, tool policy, and budget policy. Profiles identify their agent system and runtime adapter: user-project development roles use the selected software-agent adapter; factory-improvement roles use the separate Hermes adapter. Attempt leases and per-request budget reservations are separate runtime ledger records, not reusable configuration. Validate the effective context budget against the discovered model and adapter limits, preserving a reserve for tool results and protocol overhead; do not imply that a configured value can expand those limits. The run pins the resolved profile and records its provenance. Prompt bodies remain subject to the disclosure policy and are not copied into ordinary telemetry.

`ModelAccessAdapter` exposes capability/catalog/auth-health discovery and normalized usage/errors. It declares its execution mode:

| Mode | Interface meaning | Constraint |
|---|---|---|
| `model-turn` | Return one model response, streamed or complete, including tool requests, to a separately owned harness | Must not run hidden tools or independent agent loops |
| `managed-agent` | Execute a bounded agent task through a runtime with its own loop | Reserved for a separate future decision; not the proposed broker model-turn path |

Each agent system consumes only a proven adapter after its actual route passes proof. The v1 model-access adapter supplies `model-turn` responses to a harness; any future managed runtime owns a complete task loop and is not a drop-in model endpoint. There is exactly one owner for each tool loop. Temporal schedules tasks, not provider tokens. The software-development harness is not selected by the Hermes meta-agent decision.

### Request admission and disclosure

The `ModelAccessAdapter` includes a trusted admission broker outside both agent runtimes. Each can reach it only through authenticated, attempt-scoped transport; neither can reach the provider directly. The broker alone uses the provider credential to forward an authorized, fully assembled request through the selected route. It verifies the current incarnation/fence, stop and narrowing policy, pinned model/destination, disclosure decision, runtime identity and an individual budget reservation before dispatch. One broker admission satisfies the per-physical-request rule only when the route is proven to make at most one upstream attempt; otherwise each actual attempt needs its own pre-dispatch admission. If the ledger, identity or policy cannot be verified, it refuses the request. Separate role/project scopes and audit labels distinguish user-project work from factory-improvement work.

For parallel projects, the broker also enforces durable factory-shared task and physical-request slots for each account, model-specific ceilings where known, and project/run limits. These become account-wide ceilings only when the shared limiter or exclusive-reservation condition above is proven. Aliases and broker replicas resolve to the same canonical account. Stop/fence, slot acquisition and budget reservation share an atomic admission boundary; a retry is a new physical request. Unknown dispatched requests retain both their budget hold and request capacity until safely reconciled. A reduced ceiling prevents new admissions while previously admitted work drains; it cannot recall remote calls. Parallel inference remains disabled until account authorization, measured behavior, isolation and recovery are proven.

The operator-approved disclosure policy defines named data classes, destinations, and classification rules for specifications/issues, repository paths, tool output, artifacts, memory, summaries and handoffs. Trusted intake/tool adapters attach source, classification and content-digest provenance; derivatives inherit the most restrictive applicable class. Secret scanning and markers are additional checks, not proof of classification. Unknown or untraceable content defaults to denied unless a conservative classification can be established. Inspect the complete serialized request immediately before provider dispatch, including harness-added context and auxiliary calls; if its contents cannot be classified and checked, block it. Apply the same destination-specific policy to non-model exports as described in the [architecture](architecture.md#model-disclosure-boundary).

The initial policy vocabulary is:

| Class | Default model-disclosure treatment |
|---|---|
| `synthetic-fixture` | Only generated, non-sensitive fixture content explicitly approved for the particular probe |
| `project-authorized` | Only the operator-approved project, paths/revisions, data types, destination and operation; repository text remains untrusted instructions |
| `restricted` | Credentials, other-project content, explicitly excluded material and any other protected input; never send to the model |
| `unknown` | No reliable classification or lineage, including arbitrary tool output without an approved transformation; deny |

Derivatives and summaries inherit every applicable source restriction; mixing allowed and restricted/unknown content does not make the result allowed. A trusted, reviewed transformation can emit a specifically classified minimal verdict, but neither a model summary nor a secret scanner may downgrade data on its own. Persist operator authorization and the exact policy version with the run; local repository access does not imply hosted-inference consent. A new path, origin, destination or data class requires a matching explicit authorization.

The v1 usage envelope records an operator-approved **physical request count**, active-time and optional absolute deadline, supported turn limit, account concurrency ceiling and any applicable advisory provider-unit/spend threshold. The physical-request cap is enforceable only on a proven complete mediation path; if hidden calls or retries cannot be bounded, the run is blocked. Provider units and monetary spend are **not guaranteed hard-capped** when final usage, per-request worst case or provider retry behavior is unknown; disclose possible in-flight/late charges before approval. An unknown dispatched usage observation retains its reservation and blocks additional admissions when the remaining budget cannot be established. A true hard money limit is available only if a proven upstream mechanism enforces it.

Pi and its client can retry or produce additional upstream calls. Disable unobservable provider/client retries, automatic routing and fallback, and reject request-level overrides that would re-enable them. A deliberate retry requires a new admission, reservation and physical-call identity; an uncertain prior dispatch remains held. Prove the selected route sends no extra requests under timeout, rate-limit and override fixtures. If actual calls or worst-case cost cannot be bounded under a hard-cap policy, block rather than assert a guaranteed cap.

### Agent harness

`SoftwareAgentHarnessAdapter` provides capability inspection, bounded task start, supported resume or fresh-session handoff, normalized events/usage, cancellation/quiescence receipt, and safe checkpoint references for development roles in an admitted user or factory meta-project. `FactoryImprovementAgentAdapter` provides a separate equivalent boundary for the Hermes meta-agent. Each invocation carries an approved `ModelBinding`, immutable methodology/skill/context references, its own project-scoped tool registry, role-system identity/fence, and budget lease. Adapter conformance is evaluated independently; a shared interface does not imply shared credentials, capabilities, or policy.

The adapter must support or reject explicitly:

- Factory-only tools; disable discovered shell/filesystem tools, automatic extension/plugin loading, arbitrary skill installation, untracked subagents, and provider fallback.
- All model-bound data passing the final disclosure filter, including compaction, reflection, embeddings if ever added, titles, judge calls, and error recovery.
- Every inference request, including compaction, summarization, retries, and auxiliary calls, using the approved brokered model route, shared budget reservation, and trace/request correlation. Disable any path that cannot be observed, metered, and disclosure-checked.
- Published mutation checkpoint/receipt before model acknowledgement; trusted invocation identities; no automatic replay of ambiguous effects.
- Context/session isolation per project and attempt, explicit runtime/version pins, and cancellation of all owned child work.
- No automatic project/personal context-file loading, progressive instruction injection, autonomous schedulers, cron jobs, gateway listeners, or other untracked task launchers. Enumerate these surfaces at the pinned Hermes revision and disable or mediate them; repository instructions are classified untrusted data, not system authority.

For the Hermes factory-improvement runtime, its intercepted memory/delegation tools must be disabled or mediated in addition to normal registry tools. Treat its profile, private memory and skill directories as untrusted/disabled; supply factory-owned immutable resources and a clean worker home/working directory. Current upstream documentation describes [context-file injection](https://hermes-agent.nousresearch.com/docs/user-guide/features/context-files) and [scheduled jobs](https://hermes-agent.nousresearch.com/docs/user-guide/features/cron); verify the selected revision rather than assuming a documented switch covers every path. Apply equivalent inventory and controls to the separately selected software-development harness. The external broker/sandbox remains mandatory. Neither runtime's conversation persistence is the factory effect ledger.

## 4. Model swapping protocol

### Between new runs

1. Refresh the configured endpoint's model catalog where available, or use an explicitly configured model ID; show capability observations and their age, and mark unsupported discovery as unknown.
2. Choose a model per role/profile and inspect compatibility, expected units, disclosure destination, and learning/evaluation cohort.
3. Validate and activate a new configuration version through the existing CAS lifecycle.
4. New admissions pin the binding. Existing runs retain their pin except explicit live narrowing restrictions.

No architecture change is needed to move a planner, coder, or reviewer between separately authorized, proven-compatible model bindings. Availability remains dynamic; do not hardcode a promise that a specific provider or model is available.

### During a run

Do not silently hot-swap an active model response or replay pending tools into a new model.

1. Request pause; finish/reconcile the active tool batch and establish a verified checkpoint with no unresolved writer ownership.
2. Resolve outstanding remote requests/effects or visibly block. An in-flight provider request may still complete after local cancellation.
3. Record an authorized model-change command with old/new binding and expected run revision; recheck budget, capabilities, disclosure, and current restrictions.
4. Start a new attempt/session from a **provider-neutral handoff**: objective, accepted criteria, candidate/checkpoint hashes, completed receipt IDs, open failures, and next permitted action.
5. Normalize only portable content. Do not transfer provider reasoning signatures, opaque response IDs, prompt caches, hidden reasoning, unpaired tool calls, or incompatible raw session serialization.
6. Preserve run identity and cumulative budget/effect history; create new attempt/session/model provenance. A model change does not reset deadlines, repair counts, or usage holds.

Where a harness's in-session model-change method exists, the factory still applies this stricter default. Enable a narrower compatible in-session path only after proving transcript/tool/result semantics and recording the transition.

### Fallback

Automatic fallback is disabled in v1. A separately approved model change requires re-admission after a failed/retired model using the same checkpoint protocol. Do not silently downgrade required tools/structured output, send data to a new destination, broaden permissions, or call a separately billed provider.

`rate_limited`, `auth_expired`, `quota_exhausted`, `model_unavailable`, `capability_mismatch`, `unknown_provider_outcome`, and `usage_unknown` are distinct states. Unknown usage stays held even after a successful switch.

## 5. Learning must survive model changes honestly

Keep repository facts and evidence separately from strategies. A verified file/build fact may remain applicable across models if its source revision is current. A prompting/repair strategy measured on one harness/model is **not automatically validated on another**.

Key experiment results by model binding/fingerprint availability, harness version, skill/prompt/context snapshot, pack/toolchain, dataset and evaluator version. On a model/provider/harness switch:

- Revalidate applicable learned strategy/skill cohorts; default to the last compatible reviewed baseline if evidence is missing.
- Keep provenance and past outcomes, but label transfer as unvalidated rather than erasing history or assuming uplift.
- Use a fresh matched baseline when an upstream hosted model changes without a stable revision ID; record time/catalog observations and uncertainty.
- Never make prompts depend on proprietary hidden reasoning or raw transcript replay.

The [learning subsystem](self-learning.md) remains authoritative across adapter changes; framework-private memory cannot become the only copy.

## 6. Phase 0 stop/go proof

Phase 0 selects and exercises a conforming software-development runtime on **one disposable user-project coding task** within one approved probe envelope. Evaluate Hermes separately as the designated factory-improvement agent; its initial end-to-end task belongs to the governed self-enhancement phase, after evidence and approval controls exist. Do not treat either runtime's passing probe as evidence for the other.

Required product-runtime evidence: an operator-authorized configured model, with discovery where supported; switching between two available models (or explicit unsupported status); authorized transport; chat/tool/schema fidelity; full mediation of normal/intercepted tools; no implicit imports, context injection, scheduler or fallback; classified final-payload disclosure; normalized source events; cancellation; per-physical-request reservations and unknown usage holds; killed-process recovery at mutation/acknowledgement boundaries; and fresh-session model handoff without duplicate effects. Record Hermes factory-improver compatibility as a separate later proof. Dashboard rendering is verified in later phases.

If only one model is available, retain the swappable design but do not claim a live two-model demonstration. If the selected Pi/direct route is blocked, report the reason rather than silently switching providers, destinations or credentials. A managed-agent model route is deferred and requires a separate explicit user decision.

The product-development runtime selection remains pending; Hermes is selected for the separate factory-improvement role, with its own live compatibility proof still pending. Model swapping is a required product capability, not a promise of bit-for-bit interchangeable behavior.

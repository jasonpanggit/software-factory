# Implementation plan

Status: research-backed proposal with a credential-free offline overlap-evidence analyzer, initial event-contract validator, read-only event projection, PostgreSQL event-ledger append, bounded cursor replay, durable per-run projection watermark, and transactional outbox wake-up dispatcher implemented; the supervised, synthetic-only implementation slice is authorized and underway, while the factory runtime and all phase acceptance gates remain pending. Evaluate Pi's direct Copilot provider inside the trusted broker; LiteLLM is removed from the factory design. Complete the factory-specific provider and harness compatibility spike before committing to a development runtime. Model swapping and governed learning remain required.

**Current authorization:** the user approved beginning a supervised, synthetic-only build. This covers local implementation and synthetic tests only; it does not authorize further live Copilot calls, target-project changes, GitHub application writes, merges, deployments, or unattended operation. Development proceeds in the checked-out GitHub repository; do not initialize version control in the separate folder-backed research workspace.

The corrected bounded `gpt-5.6-sol` probe returned the expected response. That single text inference does not establish harness compatibility, mediation, isolation, or future authorization. Build work may proceed only within the approved synthetic-only scope, with limitations and rework risk disclosed; real unattended operation remains blocked until its safeguards are demonstrated.

## 1. Delivery strategy

### Design-readiness gate

For real autonomous operation, require an evidence-backed go/no-go covering the following. A separately approved synthetic-only development slice may proceed in parallel without claiming these gates have passed:

- **Current-design review:** review the complete current design and its cross-component contracts, including the latest role separation, Spec Kit integration, self-development loop and automatic Kanban updates. Earlier reviews do not establish that later revisions are sound. Resolve implementation-blocking and high-impact architectural findings; record remaining uncertainty, mitigations, owners and acceptance tests. Mandatory safety boundaries cannot be waived.
- **Architecture-shaping feasibility:** establish evidence for the direct Pi Copilot provider/authentication route, including account-policy side effects, runtime/tool-loop compatibility, Spec Kit execution controls, sandbox and recovery boundaries, independent verification and GitHub enforcement. Assess Hermes's later integration up front where failure would invalidate the architecture; its full enabled end-to-end proof still belongs to Phase 6. A documented interface alone is not compatibility evidence. An unproven capability must stay blocked, or be explicitly deferred with the user's acceptance of its architectural impact.
- **Separately authorized proofs:** some compatibility and crash/isolation questions cannot be settled by documents or source inspection. Propose a narrowly bounded disposable feasibility experiment with its exact question, allowed actions/data, limits, pass/fail criteria and cleanup before requesting authorization. This hold does not itself permit experimental code, installation, inference or remote writes. If the necessary experiment is not authorized, retain the unresolved blocker rather than manufacture confidence.
- **Explicit build decision:** present the reviewed design revision, proof results, unresolved risks and first-slice scope to the user. The user has separately authorized supervised synthetic-only implementation; this does not accept the readiness report, waive any mandatory gate, authorize live inference, or enable unattended operation. Broader product execution remains blocked until its applicable readiness evidence and approval are in place.

The target is high confidence backed by review and observed evidence, not a promise of zero implementation defects. Document volume, mockups and passing offline-analyzer tests do not establish factory feasibility or safety.

### Execution after approval

Build a narrow vertical slice, then expand. Use the same reviewed [Spec Kit methodology](architecture.md#shared-spec-kit-methodology) to build the factory and the software it builds. Initially a human supervises factory development because the factory does not exist; preserve the manual work and evidence rather than claiming self-hosting. The Phase 0 demonstration should complete a representative synthetic user-project task using a separately approved direct Copilot route and a separately selected software-development harness invoking a mediated disposable-sandbox tool, with captured normalized source events; the browser renders durable events in later phases. Hermes is reserved for factory-improvement work and is not the selected product-agent runtime. Avoid spending weeks building a polished dashboard around simulated agents.

The minimum useful release accepts a small TypeScript repository issue, implements a change in isolation, runs independent checks/review, and produces a human-reviewable PR with live activity and evidence. Expand greenfield/Python support only after that loop is reliable.

The first demonstrable implementation milestone, after the readiness gate and separate build approval, is one **local-only synthetic TypeScript CLI issue**: one approved Spec Kit profile and intake/spec revision, one product-agent task, a mediated sandbox tool, an independently owned acceptance assertion against the exact candidate, and durable task/event evidence visible in the themed UI. It makes no GitHub write, merge, deploy, Hermes, or self-improvement claim. This milestone depends on Phase 0 feasibility and crosses the relevant Phase 1 UI, Phase 2 sandbox, and Phase 3 methodology/task-verifier slices; it is not a promise that Phase 1 alone supplies the whole slice. The currently approved build may establish foundations for this milestone, but cannot claim it complete or enable a step whose admission, stop, isolation, or evidence prerequisites remain unproven. A fake runtime may exercise UI plumbing but cannot satisfy this milestone. The full integrated verifier and later PR-ready release remain Phase 4 work.

Follow [requirements](requirements.md), [architecture](architecture.md), [autonomous operation](autonomous-operation.md), [model/runtime contracts](model-runtime.md), [learning design](self-learning.md), [skill contracts](agent-skills.md), [dashboard contracts](dashboard.md), [full frontend design](frontend.md), and the [whole-factory critique](research/whole-factory-critique.md). The frontend adds management/configuration work within these phases, not a separate mock-dashboard project. Earlier [Copilot research](copilot-integration.md) is historical, not a v1 prerequisite.

## 2. Phase dependencies and estimates

| Phase | Deliverable | Prerequisite | Estimate |
|---|---|---|---|
| 0 | Human-supervised Spec Kit bootstrap; methodology, harness/direct Copilot model access and isolation feasibility spikes | Reviewed experiment scope and explicit authorization; approved provider, data/budget and authentication for real model calls | TBD after spike |
| 1 | Durable run/event skeleton, secure setup and working command/monitoring UI | Phase 0 go decision | TBD |
| 2 | Safe sandbox/tool broker, versioned skills and configuration lifecycle | Phase 1 contracts; Phase 0 isolation proof | TBD |
| 3 | Shared Spec Kit SDLC, existing-repo loop, Kanban progress, admission/model/policy management and usage | Phase 2 | TBD |
| 4 | Quality, repair, final-tree integration, and PR delivery | Phase 3 | TBD |
| 5 | Recovery, controls, secure packaging, and operator pilot | Phase 4 | TBD |
| 6 | Greenfield, certified packs, governed learning, gated self-development and complete management UI | Phase 5 stable pilot | TBD |
| 7 | Cloud/multi-user/production extensions | Separate design approval after v1 evidence | Not estimated |

Prior effort placeholders predate the detailed checkpoint, fencing, disaster-recovery, session-correlation, and CI-safety work; they are withdrawn, not a delivery promise. Estimate phase by phase after the compatibility spike and again after the first real vertical slice; include isolation validation, restore drills, model reliability, Hermes/Pi provider upgrades, Python worker packaging/testing, and human review latency.

The critical path is human-supervised methodology bootstrap and product-agent runtime/direct Copilot provider feasibility -> safe tools -> shared Spec Kit workflow -> quality/PR -> recovery -> explicitly admitted factory/agent self-development. Hermes factory-improvement compatibility is a separate later proof. UI work and backend work within a phase can overlap only after shared schemas are fixed. More worker machines do not remove provider-account/rate constraints.

**Safety prerequisites are not deferred to Phase 5.** Before the first real model call, require an approved budget, an initial concurrency ceiling of one, deadline/turn limits, an operator stop path, and explicit authorization for the selected model-visible data. Raise concurrency only after the Phase 3 parallel admission and isolation gates pass. Before any real API mutation, enforce local authentication, exact Host/Origin checks, and CSRF protection. Before persistent workspace mutation or retries, enforce leases, fencing, scope checks, and quiescence. Before factory-driven GitHub writes, require the repository/CI posture and an effect ledger. Phase 0 may perform supervised, bounded probes only in disposable fixtures with explicitly approved synthetic data, no production effects, and no production/target-repository credentials in the fixture. The approved inference credential stays in the trusted credential service/broker, outside agent and sandbox processes; any disposable GitHub test identity is separately isolated and least-privileged. Later owning phases complete and stress-test these requirements; until then, do not enable unsupported side effects.

## 3. Phase 0: select and prove the software-development agent runtime

Owns: **CP-01, CP-02, CP-05, MOD-01**.

The [offline overlap analyzer](research/copilot-parallel-capacity.md#offline-evidence-analyzer) is a supporting measurement tool only. It does not execute the probe, validate evidence provenance, satisfy a requirement, or authorize a route. The Phase 0 runtime/model-access spike and Phase 3 parallel-enablement gates remain open. Hermes is the designated factory-improvement agent; assess architecture-shaping route feasibility before a readiness decision, and defer its full end-to-end compatibility proof to Phase 6 only with explicit acceptance of that unresolved impact.

First run an authorization/surface probe with synthetic data; only if it passes, build a **minimal disposable** mediated-task prototype. Both are Phase 0: the prototype proves a narrow sandbox/checkpoint/verifier boundary without depending on the completed Phase 2 sandbox service or Phase 4 product verifier.

**Before any real inference, hosted or local:** an explicitly authorized disposable `Broker-0` must independently enforce an authenticated attempt identity, durable stop/cancel and one reservation per *physical request*, a synthetic-only disclosure allowlist, concurrency one, the approved request/time/turn limits and denial of direct provider access. Merely reserving requests a runtime happens to report is insufficient: coverage of retries and auxiliary calls must be proven. Its stop and admission decisions share a transactional local ledger; if the fixture or ledger is lost or uncertain, no further request is admitted. A process supervisor must own the probe and its cancellation. The initial prototype may use a private SQLite database for its one-host admission ledger; it is not the eventual PostgreSQL service and does not prove production recovery. If the provider cannot prove one admitted call produces at most one inference attempt, each physical request needs an enforceable pre-dispatch admission; otherwise Broker-0 cannot meet this contract and no real inference is authorized under this design. Phase 2 replaces the disposable synthetic boundary with the full product broker; Phase 3 owns the broader shared-account implementation.

Work packages:

- Bootstrap factory development under human supervision with the same constitution/specification/clarification/plan/tasks/analysis discipline intended for factory-built projects. Map the existing design and requirement documents into reviewed methodology artifacts without treating them as proof that an upstream tool ran. Record manual steps, open questions and exact source links. This folder has no Git repository or installed/proven Spec Kit integration; do not initialize one or run upstream commands merely by virtue of this plan.
- Use Spec Kit v1.4.5 at the [selected source commit](architecture.md#shared-spec-kit-methodology) as the initial reference; capture the actually vendored template bytes, per-file digests and license notice before implementation. Define the factory-owned adapter/profile and test its import/export and path/concurrency behavior in authorized synthetic fixtures. V1 does not run upstream commands or executable components. A documented manual bootstrap step is not a silent production fallback.
- Establish the supported host/engine identity and platform before making isolation claims. On the first macOS ARM64 target, verify a local Docker Desktop engine, fixed non-root/no-network sandbox configuration, mount and socket denial, IPv4/IPv6 and host-service canaries, and workspace/checkpoint storage semantics in explicitly authorized disposable fixtures. Record whether engine-level user namespaces or Enhanced Container Isolation actually exist; a non-root process is not proof of either. A client binary, a Docker `internal` network, or a successful container start is not sufficient proof; a remote engine or networked web/API fixture needs its own approved boundary. The operator must explicitly accept the selected-repository/shared-kernel limitation; stronger adversarial isolation requires a separately verified backend.
- Confirm that the adapter cannot invoke the upstream headless Copilot dispatcher, scripts, hooks, extensions, workflow or MCP server, inherit their permission settings, or read the shared feature pointer as authority. Explicitly override the upstream task template's optional-tests instruction with the factory's mandatory acceptance-evidence policy. Test factory-owned containment and concurrent feature allocation, including symlink-swap and special-file cases. Any future decision to enable upstream execution needs a separate reviewed proof; configuration flags alone are not mediation.
- Evaluate candidate harnesses for user-project development against the factory contract: brokered model-turn/tool-loop ownership, complete tool/model mediation, disclosure control, cancellation/quiescence, checkpoint/fresh-handoff behavior, event/usage correlation and isolation. Record the evidence and selected adapter; if no candidate meets mandatory gates, block and ask for an explicit architecture decision.
- Pin the Pi provider revision and establish applicable account authorization, permitted use, data handling, model availability and billing before any live connection. The operator explicitly changed the no-editor-impersonation rule to accept Pi's pinned VS Code-identifying client behavior for evaluation; preserve that identity as implemented and do not fabricate or alter attribution or billing signals. This decision is not evidence of GitHub endorsement or entitlement. Pi also uses internal endpoints; keep the route blocked until applicable authorization, policy-write prevention and remaining Broker-0 controls are proven.
- Using synthetic transport fixtures first, prove Pi's login cannot silently enable model policies. Its pinned login can POST to enable unconfigured models; prevent those writes or require a distinct explicit approval, surface blocked writes, and block the route if this control cannot be proven. A connection authorizes only login and associated catalog retrieval, not inference.
- Prove that the broker-facing adapter and each selected Pi upstream protocol preserve text, tool-call IDs/arguments/results and, where used, streaming. Test Hermes's proposed OpenAI-compatible adapter independently. Model discovery and usage may be incomplete; show unknown rather than inventing a catalog or zero usage. Test invalid models, malformed tool arguments, auth failure and endpoint unavailability.
- For the pinned direct-provider proof, allow only the trusted broker to reach Copilot and deny agent/sandbox egress. Disable provider/session retries and fallback, reject caller-controlled endpoint/credential/retry overrides, and prove one admission yields at most one inference attempt or enforce pre-dispatch admission on each attempt. Exercise timeout, rate-limit, stream interruption and override cases; independently compare upstream attempts with admissions. Pi's payload callback alone is insufficient; the [synthetic spike](../.planning/spikes/002-pi-model-adapters/README.md) found that Anthropic preferred-strict-tool and explicitly enabled thread-continuation fallbacks can resend even with `maxRetries: 0`. Thread continuation was disabled in one fixture; other resend paths still need proof or disablement.
- Account for Claude Code and any other clients outside the factory that use the same subscription. Prove a shared upstream limiter or exclusive account reservation before claiming an account-wide ceiling; otherwise label the factory's limit and usage as factory-scoped and block policies requiring a hard account-wide bound. Do not alter the user's existing gateway.
- Validate provider destination and redirect controls, including DNS changes, without exposing unrelated host/private services. Keep the provider credential distinct from GitHub repository credentials; only the trusted broker may read it. Prove the injectable Pi credential store and serialized refresh/rotation/revocation preserve the pinned account identity.
- In an explicitly authorized disposable fixture, validate the proposed trusted credential service and first-host secret store using synthetic values: version references, authorized broker reads, store-lock failure, interrupted login/save, refresh/revocation races and denied agent/sandbox reads. Prove first-host Keychain access and unattended-unlock behavior or record a blocker; never fall back to plaintext. This fixture does not authorize live account connection or inference.
- Map two roles/profiles to configured or discovered available models. Use the same model if that is all the endpoint offers; mark unsupported catalog discovery explicitly.
- Subscribe to stream/tool/idle/error/usage events from the selected product runtime, including startup and restart behavior.
- Inventory the pinned product runtime's built-in tools, memory/delegation paths, automatic context/discovery, schedulers/cron, listeners and auxiliary calls. Prove each is disabled or mediated with instruction-injection and denied-job canaries, and use separate credential-free code execution. Current upstream documentation is not proof of pinned behavior.
- Verify usage/quota capabilities and soft-cap/turn-limit semantics; label missing/experimental observations.
- Kill the runtime and prove the surrounding process can report and recover the failure.
- Test selected-runtime model request/usage correlation, tool-call fidelity, cold worker restart, transcript handling, per-project session isolation, and pending work; establish a verified provider-neutral fresh-session handoff or explicit blocker.
- Prove all primary and auxiliary product-agent inference uses the trusted model-admission broker and approved provider, including compaction, summaries, deliberate retries, and recovery. Verify final-payload classification/provenance, physical upstream request IDs, trace propagation, one reservation per request, and normalized source events. Disable hidden client/provider retries, automatic routing and fallback; test missing provider credentials fail closed without switching identity or destination. Disable any call path that cannot be routed and observed.
- Validate an immutable role profile containing prompt/skill revisions, model binding, supported generation settings, context/output limits, tool policy, and budget policy; leases/reservations are separate runtime records. Reject limits beyond observed model/harness capabilities.
- Probe actual inference credential authority, dedicated runtime identity, egress, cancellation/metering behavior, locked credential stores, and session-store recovery without exposing secrets.
- In a disposable repository, test the intended GitHub identity, conditional pushes, human-review and merge restrictions, and PR/push-triggered CI permissions. No production-side-effect probes.
- Use synthetic restricted markers and trusted source classifications in specifications, source files, command output, auto-context, memory, compaction and recovery handoffs to prove the broker checks every complete model-bound payload. Unknown or untraceable content blocks; scanning alone is not proof.
- Complete one disposable TypeScript issue with a prewritten failing acceptance assertion using the selected product runtime, intended mediated tools, and approved budget. Separately interrupt after a published mutation and record safe resume/fresh handoff or a concrete block.
- Write the Phase 0 ADR and sanitized evidence fixtures in the future implementation repository.
- Establish reproducible packaging for the selected product runtime and focused tests alongside the TypeScript probe, then prove configured model selection/switching, optional discovery, authorized model-turn transport, request identity, normal/intercepted tool mediation, disabled automatic context discovery/fallback, disclosure of compaction/auxiliary calls, cancellation, usage holds, and safe handoff. These are implementation and account-authorization gates, not established capabilities.

Acceptance:

1. A synthetic task completes through the explicitly approved direct Copilot route, using an observed model and a broker-held provider credential.
2. One approved custom tool executes only in the isolated sandbox.
3. Attempts to access host credentials or invoke undeclared tools fail.
4. Model selection, catalog discovery, streaming, errors, pause/cancel feasibility, persistence, and usage capabilities have explicit pass/fail/unsupported evidence.
5. The selected product-runtime, Pi provider/model versions and authorized authentication/billing method are recorded; Hermes is not implied by the product-agent runtime decision.
6. GitHub protected-base and remote CI assumptions are evidenced with a safe fixture, or identified as blockers before repository writes.
7. A clean representative TypeScript issue reaches a verified local candidate; interruption safety is reported separately from successful recovery.
8. Restricted or unclassifiable synthetic data is rejected at the disposable Broker-0's actual pre-dispatch boundary across direct and indirect payload paths; context/scheduler and hidden-retry canaries do not bypass it. Phase 2 separately implements and tests the final product boundary.
9. Runtime selection records the product-agent adapter separately from the Hermes factory-improvement adapter and model-access contract, along with actual transport/support/entitlement status. Two-model switching is demonstrated if the account offers two compatible models; otherwise report that limitation instead of claiming it passed.
10. A human-supervised factory bootstrap artifact set and a synthetic user-project fixture map to the same reviewed methodology profile. Record exact template bytes/digests, adapter behavior and the enforced absence of upstream execution, or explicitly block the affected path; upstream Copilot support alone is not proof of integration.

**Stop/go gate:** if no selected adapter can support authorized inference, mediated tools and required isolation, or account policy forbids the intended automation, do not build a proxy or bypass the restriction. Resolve the specific architectural/entitlement issue before proceeding.

### First disposable proof batch: proposal, not authorization

| Probe | Exact scope and stop conditions | Pass evidence and cleanup |
|---|---|---|
| Local engine and sandbox | Inspect only the current Docker context and engine identity. Continue only for a local macOS ARM64 Docker Desktop engine. In a session-owned fixture, run one explicitly identified official Alpine container without networking, as a non-root user, with read-only root, no daemon socket or credentials, a synthetic workspace mount, bounded CPU/memory/PIDs and a short timeout. Use only a synthetic loopback host canary; no scans or access to existing user services. Do not start or alter other containers, volumes or repositories. | Record engine/configuration and positive host-canary control; prove the container has only loopback/no default route, cannot reach the canary, cannot see the outside synthetic file or socket, and can write the approved workspace and bounded temporary filesystem without unapproved writable host mounts. Missing IPv6 support, remote engine or untestable controls are explicit limitations, not passes. Stop/remove only the created container and canary; retain sanitized evidence in the session. A shared image cache is not deleted automatically. |
| Spec Kit source/adapter fixture | Optionally download only the selected public release's relevant template files and MIT license into the session, hash them, then use generated synthetic inputs in a disposable local artifact-mapping/path test. Do not install or run the upstream CLI, scripts, hooks, integrations or workflow; do not touch an existing repository. | Record exact URLs, hashes and source/criterion/artifact mapping; reject escaped paths, symlink/special-file cases and duplicate allocation. A fixture is not the product adapter or proof of its eventual implementation. Remove temporary fixture code/data after retaining sanitized results. |

These are separate from model-provider authentication/inference and GitHub writes. Docker image pulls and public source downloads require explicit permission; if the verified image or files are unavailable without an unapproved download, stop that probe. Account calls, model spend, remote repository mutations, longer crash/restore tests and product implementation require their own explicit scopes and approval.

### Follow-up isolation proof: inconclusive

The user authorized the bounded follow-up on 2026-12-02. It used the local Docker Desktop ARM64 `desktop-linux` context, the already-cached Alpine digest, and a synthetic canary bound only to IPv4/IPv6 loopback. The host verified both canary families. One non-root bridge container started with the predeclared read-only root, dropped capabilities, no-new-privileges, 256 MiB memory, 0.5 CPU, 64 PIDs and 16 MiB writable `/tmp`; the netlink tool was present.

The bridge container did not verify the synthetic host canary, and the harness obtained no numeric host-alias addresses. Because the required positive control failed, the `--network none` stage was not run; a negative result would not have been meaningful. The container was removed, the temporary fixture directory remained absent, and the shared image cache was preserved. Sanitized observations are in `readiness-sandbox-resume-evidence.json`.

This follow-up is **inconclusive** and does not change the original loopback-only failure. The revised behavior-based isolation criterion remains untested. Do not infer isolation from the unavailable positive control; any alternate canary path or repeat requires a separately approved scope. No kernel/hypervisor escape, resource-exhaustion or crash-durability claim is established.

## 4. Phase 1: observable durable skeleton

Owns: **RUN-01, OBS-01, OBS-03, GOV-03, FE-01, FE-04, FE-09, FE-10, FE-12**.

Work packages:

- Scaffold the approved TypeScript monorepo, strict configuration, formatter/linter/tests, and shared schemas.
- Implement single-operator local authentication with a per-install credential, exact Host/Origin allowlists and CSRF protection, project/run IDs, validated intake, idempotent commands, outbox, and Temporal workflow start.
- Run the reviewed self-hosted Temporal server against persistent PostgreSQL persistence and Visibility databases from this phase onward; a development server or in-memory history does not satisfy restart acceptance.
- Build the initial requirements-intake UI: durable source-text/artifact capture, analysis/clarification state, versioned spec and acceptance-criteria review, and explicit exact-digest handoff. Block handoff while blocking questions remain; preserve all revisions and source traceability.
- Implement the initial methodology-profile and spec/constitution import/projection slice: pin the reviewed Spec Kit release/content, adapter/schema and constitution; validate and preserve source/criteria links; publish staged bytes and manifest revisions through the existing content-addressed/idempotent/CAS protocol. The full plan/tasks implementation follows in Phases 2-3. If this slice or its reviewed pin is unavailable, show a blocker rather than a simulated Spec Kit handoff.
- Implement the shared revision-bound human decision-packet contract and UI for every factory-requested approval: problem, authorized alternatives with pros/cons, recommendation or explicit uncertainty, evidence, scope and consequences. Revalidate on material change; preserve immediate emergency stop/cancel and show missing analysis without inventing it.
- Before real model calls, add a durable global stop and per-run cancel serialized with model/tool admission, one active model task per account, operator-approved reservation/active-time/turn limits, and the unknown-usage hold. The complete shared-budget and cancel/recovery requirements remain owned by later phases.
- Reuse the complete, proven Broker-0 admission and final-payload disclosure boundary for separately approved synthetic-only calls; prompt and tool-result checks alone are insufficient. Default deny unknown payloads and keep real-project inference blocked until the full product boundary lands in Phase 2.
- Add PostgreSQL event ledger, source deduplication, commit-ordered stream cursor, bounded per-run projection and watermark, transactional outbox wake-up dispatcher, and replay queries. Notifications are advisory only; replay always reads the durable ledger. This initial materialization rebuilds one run from sequence 1 through a captured committed project head and is limited to 10,000 project events; it is not the eventual global/incremental projector or retention snapshot. Configure Temporal persistence and its required PostgreSQL Visibility store as separately managed databases with the matching reviewed migrations.
- Authenticate event producers and enforce per-service event-family permissions. Capture agent and sandbox output as untrusted observations; only trusted controllers may commit domain transitions and verified receipts.
- Persist versioned intake sources, analysis/question/answer records, specification revisions and acceptance criteria; bind approve/handoff commands to immutable specification, initial acceptance-manifest, constitution and methodology-profile digests and preserve source-to-criterion traceability. Represent missing executable assertion bindings explicitly; handoff does not authorize implementation without them.
- Implement overview and run mission-control screens with task list, stage, liveness, event timeline, and reconnect/stale states.
- Wire the Phase 0 selected product-agent runtime and one explicitly read-only, non-remote-effect tool into the real run lifecycle. Keep a deterministic fake runtime for tests only.
- Record identity/action/revision/outcome audit entries for mutations.
- Generate OpenAPI/shared event fixtures and document API error format.
- Build the authenticated React/Vite shell with shadcn primitives, typed TanStack routes/query client, guided setup/readiness, model configuration and a Copilot device-connection flow. Submit connection commands only to the trusted service; return opaque versions rather than tokens, and never initiate inference or policy changes without separate approval.
- Implement credential connection/refresh/replace/revoke with authenticated Host/Origin/CSRF checks, secret-store access separation, redacted requests/errors/telemetry, version pinning, durable idempotency and recovery of interrupted store writes. Keep the synthetic-only broker boundary and report locked/unavailable stores without a plaintext fallback.
- Add system/light/dark appearance selection independent of workspace layout, backed by shared semantic tokens and a nonsensitive persisted UI preference; preserve focus and status meaning across themes.
- Implement shared command submission/outcome UX: persist an opaque non-authorizing reference before dispatch or use a server draft; retain stable idempotency across timeout/reload; treat `not found` as potentially still in flight; never retry the intent under a new key. Keep API authorization, keyboard/form labels, errors, safe rendering, and bounded cache behavior in the initial slice.

Until the full disclosure and isolation gates pass, a real model call in this phase may contain only separately approved synthetic fixture data. Saving user requirements locally does not authorize sending them or a real repository to a model endpoint. Mark fixture runs clearly; an authenticated UI or successful mock is not permission to process a real project or perform a remote write.

Initial API surface:

| Endpoint | Purpose |
|---|---|
| `POST /api/projects` | Register a permitted project/repository binding |
| `POST /api/intakes` | Create a durable requirements/issue intake and return its command identity |
| `GET /api/intakes/:id` | Read intake, questions, spec revisions and handoff status |
| `POST /api/intakes/:id/answers` | Answer a current clarification request with revision-bound idempotency |
| `POST /api/intakes/:id/handoff` | Approve and hand off one exact spec digest to a durable run |
| `POST /api/model-providers/copilot/connections` | Start an explicitly authorized device-flow command; return an opaque reference |
| `GET /api/model-providers/copilot/connections/:id` | Read authorized connection state and transient verification details, never tokens |
| `POST /api/model-providers/copilot/connections/:id/cancel` | Cancel a pending connection |
| `GET /api/model-providers/copilot/credentials/:id/status` | Read authorized credential status/version metadata, never its value |
| `POST /api/model-providers/copilot/credentials/:id/revoke` | Revoke the factory reference for new admissions without claiming upstream revocation |
| `POST /api/runs` | Start from an approved spec reference or admitted repository issue; return durable command/run identity |
| `GET /api/commands/by-reference/:ref` | Authenticated lookup for the original pending command |
| `POST /api/operations/stop`, `/api/operations/stop/reset` | Audited global stop and separately authorized reset |
| `GET /api/runs/:id` | Snapshot with projection watermark |
| `GET /api/projects/:id/snapshot?view=...` | Authorized, allowlisted bounded active-view snapshot and project watermark for stream reset |
| `GET /api/projects/:id/events` | Authorized SSE replay/live events |
| `GET /api/runs/:id/tasks` | Task state and dependencies |
| `GET /api/capabilities` | Runtime/model/quota feature availability, with freshness |

Acceptance:

- Refreshing the browser while a real agent is active restores the run.
- Restarting API/projector does not lose committed events.
- Duplicate intake commands produce one run.
- Unauthenticated, wrong-Host, and foreign-Origin requests create no command or side effect; stopping a live probe prevents new admissions after the durable commit and shows previously admitted work until reconciled.
- A lost usage observation remains held rather than being released or treated as zero.
- Snapshot/replay ordering passes concurrent-transaction and cursor-expiry cases, including retention advancing during replay while projection lags; every affected project cache resets, stale in-flight responses cannot overwrite the new snapshot, and older replay cannot overwrite a newer on-demand query.
- Reingesting the same persisted harness event with a stable source identity under a new attempt produces one logical ledger event; weak source identity and gaps stay explicit.
- The UI displays an actual tool failure, not a generic "working" animation.
- A forged `task.completed`, verification verdict or effect reconciliation from a runtime/sandbox observation cannot change authoritative state, the board or learning eligibility; cross-project and spoofed producer IDs are rejected.
- A user can submit requirements, receive and answer a blocking clarification, review an updated spec/acceptance-criteria revision, and hand off that exact digest once; refresh or a lost response does not duplicate the intake or run.
- Spec/constitution imports and concurrent edits retain the original sources and pinned methodology; stale approvals, mismatched artifact bytes, publication crashes and unknown adapter readiness cannot create a valid handoff.
- Each approval request presents a decision packet; stale packets cannot authorize a changed action, insufficient evidence is explicit, prohibited actions remain blocked, and unavailable analysis cannot delay emergency stop.
- Setup resumes after interruption without exposing credentials; a lost intake response followed by browser reload retains the original reference. An early `not found` cannot trigger a new intent while the original is in flight.
- A synthetic Copilot credential can be connected, refreshed, replaced and revoked without tokens appearing in browser persistence, API reads, ordinary database records, logs or telemetry; unauthorized/cross-origin requests fail, a locked store blocks, and interrupted writes reconcile without duplication. Connection does not authorize inference or account-policy writes.
- System theme follows the operating-system setting; explicit light/dark choices override it and survive reload. Test contrast, focus indicators, status labels and mobile reflow in all three modes without changing run/project state.

## 5. Phase 2: sandbox, tool policy, and skill engine

Owns: **RUN-08, ISO-01, ISO-02, ISO-03, ISO-04, ISO-05, DATA-01, SKL-01, SKL-02, FE-02, FE-11**.

Work packages:

- Implement the sandbox-manager interface with named create/inspect/stop operations; no generic Docker passthrough.
- Implement the independently supervised macOS host watcher and local stop interlock before mutating work. Track only factory-owned process/container IDs, enforce conservative sleep-aware local lease deadlines, and keep quiescence unknown if termination cannot be verified.
- Build pinned initial TypeScript execution image, non-root execution, resource/time/output caps, disposable execution containers, and durable isolated task workspace volumes.
- Allocate a dedicated non-overlapping project folder under the approved data root, with project-specific configuration materializations, run workspaces, checkpoints and artifacts. Keep revisioned configuration authoritative in PostgreSQL; materialize immutable snapshots without secrets, and scope sessions, memory and API access by project. Mount only each task's own authorized workspace into its sandbox.
- Separate trusted agent-host network/mounts from credential-free execution; Hermes may reach the trusted model broker but not Copilot directly. Deny control-plane and metadata/private-destination access from the sandbox.
- Implement the trusted model-admission broker: authenticate attempt/fence, enforce current stop and pinned binding, and inspect the complete assembled request using operator-approved classes and trusted source/derivative provenance. Default deny unknown or untraceable content; secret scanning is only supplemental. Cover context injection, prompts, tool outputs, memory, summaries, compaction, artifacts and recovery handoffs.
- Implement the narrow approved lockfile/integrity-pinned dependency fetcher or mirror, staged offline install, and recorded artifact hashes. Disable lifecycle scripts by default; reviewed necessary scripts run only in the credential-free, egress-denied sandbox. Unsupported installs block.
- Implement typed repository read/search, patch, named check, artifact publication, and controlled sandbox execution tools.
- Validate patch base hashes and canonical paths; reject traversal, symlink escape, undeclared scope, oversize output, and unsafe network requests.
- Implement skill manifest/schema validation, operator review state, content digest pins, and proven loading from approved packages for the selected development runtime. Disable or mediate its built-in/intercepted tools, context injectors, schedulers and listeners; prove the equivalent Hermes-specific loading and mediation separately before Phase 6 enablement.
- Extend the methodology adapter with reviewed Spec Kit template manifests and safe plan/task artifact import/export. Use factory-owned reviewed instructions; v1 executes no upstream scripts, hooks, extensions, workflow or Copilot dispatcher. Prevent dynamic installs, host Git operations, undisclosed network access and untracked delegation. Treat repository-authored directives as untrusted input.
- Resolve each feature directory using descriptor-relative no-follow operations and trusted, non-relocatable parent directories or verified writer quiescence; reject unsupported hard links and mount crossings. A canonical-path check or an open descriptor alone is insufficient. Never rely on a shared writable `.specify/feature.json` for run identity. Disable automatic Git extension effects and broad headless-dispatch permissions unless a narrower, fully mediated path has been proven.
- Implement schema-validated role output and evidence contracts.
- Record factory-owned attempt outcomes and complete/partial/absent deliverables, including deadline, cancellation, budget exhaustion and missing/invalid model output. Publish only verified partial artifact references; prevent incomplete outputs from satisfying dependencies or delivery, and reconcile uncertain writers/effects before any retry.
- Add resource/lease/effect IDs and policy decision events to every tool invocation.
- Implement the initial lease/fence and effect-ledger core before the first mutating tool or retry; bind tool callbacks to trusted session/attempt/fence and stop old runtime/sandbox writers before admitting replacements.
- Serialize workspace-mutating calls; quiesce writers, validate the full workspace delta against scope/protected-path policy, and persist the integrity-checked checkpoint plus tool receipt before acknowledgement. Pin staged/referenced snapshot blobs against concurrent garbage collection.
- Build the shared configuration bundle/draft/version persistence and editor engine: expected draft/active revisions, digest-bound validation/impact, mandatory floors, atomic activation/audit/outbox, immutable run pins, live narrowing overlays, and rollback as a newly validated version. Reject unsupported configuration capabilities until their backend enforcement ships; later phases add capability-specific forms on this engine.
- Add natural-language configuration chat using reviewed, immutable configuration skills and the same typed draft lifecycle as the structured editor. Resolve installation/project scope, clarify ambiguity, validate allowlisted fields, show effective-value diffs and pros/cons, and require an explicit revision-bound decision before durable activation. No raw secrets, arbitrary commands, generated skills or inferred capacity authorization; distinguish accepted/applied state and future-run effects.

Acceptance:

- A malicious fixture cannot read host credentials, query PostgreSQL/Temporal, invoke privileged host APIs, or alter factory skill/policy storage.
- Two projects have distinct folders and configuration histories; changing one project's settings leaves the other unchanged. Cross-project workspace, session, artifact and memory canaries fail, including symlink/path-overlap attempts and two projects using the same repository. Global restrictions and shared account limits still apply.
- Restricted markers and unclassifiable content cannot flow from specifications, files, outputs, automatic context, memory or compaction into captured model requests or recovery payloads; a fake cron job cannot run.
- A locked fixture installs offline from verified artifacts; an unpinned dependency or unsafe network requirement blocks, and a malicious lifecycle script cannot run by default or escape when a reviewed exception is tested.
- Timeout/memory/disk/log-limit cases terminate predictably and preserve evidence.
- Invalid/unreviewed/changed-content skills cannot start.
- A skill that times out, is cancelled, exhausts its budget, or yields invalid output cannot turn partial artifacts or model prose into a completed dependency or passing verification; a later authorized attempt retains the original budget and provenance.
- A changed or unreviewed Spec Kit component, unsafe script/hook, path escape, conflicting feature pointer, unclassifiable artifact, broad Copilot tool permission or unsupported command is refused; staged artifact publication, concurrent revision CAS, recovery and replay cannot accept stale or mismatched content.
- An implementation skill produces a patch and report via approved tools only.
- An acknowledged workspace mutation survives process restart with intact storage; failed or interrupted checkpoint publication restores the previous valid version or blocks.
- With a stopped or expired worker and a surviving sandbox child, no replacement writes or publishes until the old writer is isolated; stale callbacks and out-of-scope shell writes are rejected.
- With API, database or Temporal unavailable, the host supervisor attempts bounded termination of its named writers; if it cannot prove termination, the UI shows unknown quiescence and no replacement starts. A delayed renewal or sleep/wake cannot revive an expired local lease.
- Two-tab edits and stale impact reports cannot overwrite active policy; crash-window publication is atomic; new permissive settings do not hot-swap an active run, while explicit revocations block new effects. Rollback rechecks current restrictions.
- Chat and structured editing produce the same validated configuration semantics. Ambiguous scope, unreviewed/changed skills, unsupported fields, forbidden escalation, stale previews and lost acknowledgements fail visibly or resume the original intent; chat text cannot authorize itself or bypass review.

Do not treat passing these tests as a claim of protection against all container/kernel escapes. This release's threat model remains a selected-repository, single-operator installation.

## 6. Phase 3: autonomous existing-repository loop

Owns: **CP-03, RUN-02, RUN-04, RUN-12, OBS-02, OBS-04, GIT-01, GIT-04, FE-03, FE-13, METH-01**.

Work packages:

- Implement repository registration/checkout through a credential-separated Git broker.
- Implement operator-approved GitHub/CI posture and live identity/rule inspection. Phase 3 may inspect real targets but must not push or create PRs there until Phase 4's verifier, trusted publisher and GIT-05 pre-write enforcement are proven. Separately authorized GitHub probes use an isolated disposable fixture only.
- Add discovery and specification roles, baseline checks, revision-bound repo map, and acceptance-manifest revisions. Permit planning with pending assertion bindings, but block affected code mutation until each required binding is independently authorized, digest-pinned and supported by its execution policy.
- Complete the default Spec Kit methodology adapter: map approved constitution/spec, plan and task revisions into typed factory records and the DAG; expose consistency-analysis/convergence artifacts without treating them as verification. Validate provenance from requirements/decisions to criteria, tasks, approved checks and receipts; block unsupported imports and changed profile/artifact digests. Bootstrap and user projects use the same methodology contract with explicit project-specific constitutions.
- Implement SK-23 as the factory-owned consistency/convergence producer; combine its advisory findings with deterministic schema/DAG/provenance checks and independent review, without running the upstream workflow.
- Implement typed task DAG generation, deterministic validation, dependency scheduling, task attempts, and bounded contexts. Materialize each task from the pinned base plus all accepted transitive prerequisite deltas exactly once in topological order with a stable task-ID tie-breaker; record input-tree hash/receipts and invalidate descendants when upstream changes.
- Add the bounded plan/implementation feedback loop: preserve evidenced gaps and checkpoints, review and validate versioned plan revisions, invalidate affected task results and route scope/intent/authority decisions to the human decision inbox without resetting cumulative budgets.
- Before the first evidence-gated local task can complete, implement a minimal trusted task-verifier controller and separately isolated assertion runner using the Phase 4 verifier topology. The disposable Phase 0 prototype is not a production verifier. Phase 4 expands this prerequisite to full integrated-tree acceptance and delivery; without the early verifier slice, Phase 3 completion acceptance remains blocked.
- Pin a task-specific completion predicate and required receipts. Published code candidates stay `awaiting_verification` until trusted, current evidence passes; without the necessary verifier, the task remains blocked and cannot satisfy a dependency or appear completed.
- Add implementer role invoking the authorized direct Copilot route through the product-agent adapter and trusted admission broker.
- Create isolated local task branches/workspaces and a single integration-writer lease. Do not push attempt branches; a verified integrated candidate is eligible for a real remote push only after all Phase 4 pre-write protections are available and pass.
- Build factory/project/run usage observations and reservation ledger with a reservation per physical upstream request; disable/test hidden client/provider retries or fallback. Distinguish provider-reported units, estimates, unknowns and traffic from other clients. Claim account-wide control only when all relevant traffic is mediated or the account is exclusively reserved.
- Add model-profile selection, explicitly approved compatible-model alternatives via pause/reconcile/new-attempt handoff, shared account concurrency, and bounded rate-limit handling. A different harness or provider is never an automatic fallback.
- Adapt the [historical parallel-proof protocol](research/copilot-parallel-capacity.md#account-specific-proof-protocol) to the actual endpoint, account and model: obtain explicit route, synthetic-data, model, duration and spend approval before any real probe; stop on rate-limit, authorization, isolation or unknown-outcome failures.
- Implement durable per-project ready queues and work-conserving round-robin scheduling, bounded task/request slots by canonical account and model, project/run ceilings, and independent worker/sandbox resource limits. Atomically admit stop/fence, slots and per-request budget; preserve uncertain request capacity and usage holds during restart. Serialize shared repository/ref writes across runs.
- Expose active tasks/requests and limits, queued projects and reasons, usage holds, host capacity and account/model throttle state in the management UI; allow only reviewed limit changes, with safe draining when limits decrease.
- Render the project/run Kanban from durable task snapshots/events alongside the accessible list and dependency graph, model/skill identity, tool calls, methodology artifacts, and usage/reservation states. Automatically update cards, columns, counts and blockers via project SSE as authoritative development transitions commit, without manual status changes or page refresh. Mark wait reasons, failed/cancelled, stale/superseded plans and stream gaps; card inspection never mutates workflow state.
- Correlate product-agent runtime, Pi provider, and broker activity by source IDs/trace context where available; show weak identity and telemetry gaps rather than assuming runtime event completeness. Add Hermes meta-agent telemetry only in its separately scoped Phase 6 work.
- Emit durable, schema-versioned software-agent telemetry and authoritative outcomes for attempts, tool/model failures, retries, denials, verification/review findings, recovery, acceptance, and PR state; preserve blocked/failed/unknown results and connect source events to receipts without logging hidden reasoning or raw sensitive content.
- Add repository admission/posture UI, reviewed-skill inventory, `/agents` role inventory and versioned prompt/model/context/skill/tool/budget editor with trace links, model profiles, budget settings, and effective-policy provenance. Preserve active-run pins and mandatory safety floors. Use read-only xyflow with an equivalent dependency list, server-filtered run/project tables, and query-backed inspectors.

Acceptance:

- A small existing TypeScript issue becomes a code candidate with real task dependencies and recorded baseline.
- Cyclic/oversized/unsupported plans are rejected before execution.
- Two simultaneous budget admissions cannot reserve the same available envelope; forced provider retry/fallback and request overrides cannot bypass per-physical-request admission.
- In an explicitly authorized bounded disposable test, two different projects execute overlapping real model requests and complete isolated work with independently traceable evidence. If the account or provider cannot support this, report the blocker and keep parallel inference disabled; simulated concurrency alone does not satisfy RUN-12.
- Competing projects receive slots in round-robin when eligible; a blocked project does not block others. Test canonical-account aliases, concurrent slot/budget races, lowering limits, per-project cancellation, same-repository/ref serialization, cross-project data canaries and resource exhaustion. Kill a worker with an in-flight call: do not reuse uncertain capacity until completion or a proven safe bound.
- A model retirement or unavailable profile produces an explicitly authorized new attempt or a block, never a silent reroute to another provider.
- Disjoint workspaces do not overwrite each other; a diamond DAG applies shared ancestor deltas once, descendants see all prerequisites, changed inputs invalidate descendants, and conflicts are surfaced.
- Direct/async merge, base pushes, unsafe required-check authority, and unsafe CI-trigger cases are rejected in a disposable protected-repository fixture; actual target configuration is inspected without unsafe writes.
- Management forms display actual capability/posture freshness, role-profile pins, conflicting restrictions, unavailable models, unreviewed skill pins, traces and unknown usage; none can bypass backend admission.
- Human-supervised bootstrap artifacts and an authorized user-project run follow the same reviewed Spec Kit profile/adapter and provenance rules. Missing/changed content, unreviewed execution surfaces, stale plan/spec approvals, untraceable criteria or incompatible imports block; duplicate publication/replay and two concurrent revisions cannot create conflicting accepted artifacts.
- Without refreshing the page or manually changing a card, exercise dependency readiness, task start, human wait, failure, retry/repair, evidence-gated completion and superseding replan; Kanban cards/counts, list and graph automatically agree with committed task state. Disconnect must show stale state, not simulated progress; reconnect/replay restores current state without duplicate cards. Verify project isolation, keyboard/list access and narrow-screen usability; a task marked complete cannot imply verified delivery or merge.
- A model/runtime claim of completion cannot change the board or satisfy a dependency; pending verifier receipts remain visibly waiting. No real target receives a push or PR before the Phase 4 pre-write gate.

## 7. Phase 4: quality gates, bounded repair, and PR delivery

Owns: **RUN-07, RUN-13, OBS-06, QUAL-01, QUAL-02, QUAL-03, QUAL-04, GIT-02, GIT-03, GIT-05, GOV-01, GOV-02, OPS-05, FE-05, LRN-01**.

Work packages:

- Build verifier-owned command manifests and parsers for build/lint/type/test results; pin required tests, helpers, runner/configuration, and toolchain dependencies outside the candidate tree. Verify the pinned checks against candidate code, or block if a trustworthy compatible harness is unavailable.
- Preserve the criteria approved at handoff and freeze the fully bound acceptance-manifest revision before final verification; link each required atomic criterion to an operator-supplied/reviewed assertion or an approved deterministic pack transformation of an explicit machine-checkable criterion. Model-proposed assertions remain supplemental until authorized; ambiguous/unsupported criteria block. A binding revision cannot change criteria or weaken gates, and invalidates affected receipts.
- Add independent reviewer role with typed findings and severity/blocking policy.
- Implement bounded targeted repair and reasoned stop conditions.
- Carry the approved specification/acceptance-manifest digests through planning, implementation, independent verification/review, repair, integration, and delivery; reject missing/stale spec pins and require explicit re-handoff for scope changes.
- Carry pinned methodology, constitution and applicable plan/task/analysis artifacts through the same chain; a checked-off task or Spec Kit analysis/convergence result cannot replace the independent acceptance assertions or final-tree receipt.
- Add final-tree integration/reverification; invalidate stale evidence after base/candidate changes.
- Keep required acceptance assertions, the non-model verdict controller and receipt generation outside candidate-controlled storage/execution; hard failures and non-negotiable safety boundaries cannot be overridden by model judgment or risk acceptance. Issue a candidate/tree/harness-bound completion receipt for every required check.
- Implement the separate verifier-controller/assertion-runner topology: candidate code executes only in the credential-free sandbox, while the verifier owns assertions, result channels and receipt storage. Bind each complete receipt to the exact tree, runner, assertion IDs and quiescent input. The first CLI pack uses broker-observed process I/O; API/web verification needs a separately proven isolated test channel.
- Add diff/test/report artifact views and a delivery evidence summary.
- Implement typed idempotent PR creation/update via least-privilege GitHub broker.
- Build human approval evidence/UI and a link-to-GitHub merge path; the v1 factory cannot execute merge or production deployment.
- Ensure no agent can access a merge or production-deploy capability; test in a disposable repository that the broker's identity cannot update or merge to a protected base even after valid human approval, and inspect the target repository's effective rules. Block targets where that separation cannot be enforced.
- Revalidate remote CI and deployment protections before push/PR; require no privileged execution of candidate code, no unapproved production deployment, and no unreviewed changes to protected workflow/deploy configuration.
- Poll authorized GitHub PR/check state on a bounded schedule; webhooks are optional and require secured ingress.
- Use a separately credentialed trusted GitHub App check publisher fed only by verifier receipts; branch/PR writers and candidate code cannot forge it. Bind the pre-PR receipt to repository, candidate head/tree, effective base and policy/verifier revisions, then issue a separate attestation linking the created PR and actual check commit to that receipt. Independently verify a distinct test-merge tree and attach its receipt to the attestation. Prove the actual target's non-bypassable rules enforce that binding, including before attestation, despite commit-scoped checks, PR retargets, shared heads and outages. GitHub may treat `neutral`/`skipped` as satisfying required checks, so never issue them as failures. Block unattended delivery where this cannot be enforced; merge queues remain unsupported until separately proven.
- Apply destination-specific disclosure to PR bodies, check summaries, alert/export paths and evidence links. Publish approved sanitized receipt fields, not raw logs or misleading loopback-only links.
- Add deterministic secret/dependency/license scanning hooks appropriate to the repository; model explanation is supplemental.
- Complete decision inbox and evidence explorer with exact request/head/base/harness references, expired/superseded states, bounded safe artifact/diff rendering, and explicit current-versus-historical verification.
- Add idempotent approved outcome extraction with tree/receipt/model/harness/skill provenance, facts-versus-hypotheses quarantine, duplicate-incident handling, and bounded SK-21 reflection. Do not serve new behavioral instructions or declare learning eligibility from model self-assessment.

Acceptance:

- A genuine failing test can be repaired and the original assertion rerun successfully.
- Deleted/skipped assertions and altered test helpers, runners, configuration, or acceptance evidence cannot silently weaken the required gate; candidate-authored tests remain separately identified.
- Task branches that individually pass but fail together are caught on the integrated tree.
- A lost PR-create response is reconciled to one confirmed PR; an ambiguous remote outcome blocks rather than creating another.
- Pre-PR verification succeeds without inventing a PR identity; after creation, a missing or mismatched PR/check-commit attestation or required distinct test-merge verification receipt blocks publication of success.
- Updated head/base invalidates old checks and approvals. A nonconflicting base advance, PR retarget, shared head, test-merge commit, spoofed publisher, `neutral`/`skipped` conclusion or publisher outage cannot reuse stale success in an equivalent disposable fixture; inspect the actual target or block delivery.
- Candidate-controlled early exit, altered output, incomplete checks, a model-proposed unauthoritative assertion, or model/human downgrade cannot satisfy a required hard gate. A valid check need not fail on the base unless it is required to reproduce a particular original bug.
- A forged receipt, overwrite of runner output, candidate substitution, or endpoint/port squatting cannot produce a passing verdict; a missing assertion ID, unquiesced input or changed tree/runner invalidates the receipt.
- Unsafe remote automation prevents delivery before it is triggered; polling detects PR/check changes without incoming webhooks; restricted markers cannot reach PR/check output or unauthorized exports.
- The outcome says `PR ready` with limitations, not merged/deployed.
- Stale/expired decisions fail server-side, malicious artifact/log content stays inert, and no frontend command/API route provides merge or production execution.
- Poisoned output, missing independent verdicts and repeated copies of one incident cannot manufacture verified learning evidence.
- A complete requirements-to-SDLC journey starts from the user-authored UI intake, pins the approved spec, passes through software-development agent roles, repairs a reproducible failing assertion within limits, and ends with independently verified PR-ready evidence or a visible blocker.
- A plausible but false methodology completion/convergence claim cannot produce PR-ready status when an authoritative check, current plan pin or exact approval is missing or stale.

**First useful milestone:** a complete small TypeScript issue-to-PR loop, visible in the dashboard. Do not claim production readiness before Phase 5.

## 8. Phase 5: recovery, operations, and self-hosted pilot

Owns: **CP-04, RUN-05, RUN-06, RUN-09, RUN-10, RUN-11, OBS-05, OPS-01, OPS-02, OPS-03, OPS-04, FE-06, MOD-02, LRN-05**.

Work packages:

- Extend the Phase 2 lease/fence and effect-ledger core with full heartbeat supervision, uncertain-effect reconciliation, and orphan-environment cleanup.
- Verify checkpoint publication/restore across process death, surviving writers, disk errors, and the selected product runtime's tool-result acknowledgement gap; block whenever consistency is unknown. Repeat the runtime-specific proof for Hermes before enabling factory-improvement tasks.
- Keep the full project-lifetime command/effect deduplication ledger in PostgreSQL. Carry only a contiguous applied-command watermark, bounded pending command references, workflow-definition version, and immutable run state across Continue-As-New; reconcile out-of-order sequences from the ledger and cap serialized payloads. Use Temporal workflow patching for compatible upgrades and replay retained histories before release. Retain the versions needed by active runs and supported recovery sets; test concurrent handlers and session-context compaction.
- Pin checkpoints, session records, approved skill/policy versions, and unresolved receipts across long waits and retention/garbage-collection cycles; preserve project-lifetime deduplication tombstones after detailed logs expire.
- Pin methodology/constitution and accepted artifact-manifest versions in checkpoints and backups. On recovery reconcile staged publication and verify content digests before re-admission; missing or changed artifacts block rather than restoring a different methodology.
- Exercise API/worker/runtime/database/network failures at effect/receipt boundaries.
- Complete the Phase 1 stop/cancel foundation with pause/resume, recovery-safe acknowledgements, bounded termination attempts, and a restricted host-local emergency interlock/runbook for API/DB outages. The local interlock stays fail-closed until reconciled and cannot recall remote calls.
- Add auth-expiry/quota-exhaustion/model-outage error taxonomy and checkpoint-safe recovery.
- Harden dashboard sessions, authorization, CSRF/origins, artifact downloads, log redaction, and webhook validation.
- Add an optional operator-approved, minimally identifying out-of-band alert channel, visible alert-delivery failure, and guidance for independent host-down monitoring.
- Add OpenTelemetry traces/metrics, projection-lag/gap alerts, worker health, and usage freshness warnings.
- Provide reviewed single-host Compose deployment plus OS-level boot/process supervision, private networking, persistent volumes, migration flow, resource sizing guide, and uninstall/data-retention instructions.
- Implement quiesced backup/restore drills covering application DB, Temporal persistence and Visibility, workspace snapshots, artifact hashes, session references and broker state, with separately protected stable encryption-key/credential references; isolate the old installation, issue a fresh incarnation, and reconcile current external state including post-backup intents before enabling dispatch. A Visibility rebuild may replace a backup only if its completeness and supported procedure are independently proven.
- Run a real operator pilot against selected repositories with conservative budgets/concurrency.
- Execute the eight-hour fault-injected soak and at least 20 recovery drills; measure recovery and checkpoint/backup age instead of asserting an untested SLA.
- Complete operations/audit UI for worker drain, sandbox ownership/cleanup, recovery blockers, retention pins, coordinated-backup metadata, and alert receipts. Display desired/applied configuration by service. Keep destructive restore in a quiesced host-maintenance runbook, not an online generic web action.
- Complete safe model changes: pause/quiesce/reconcile, validated binding, provider-neutral fresh-session handoff and new attempt, preserved cumulative limits/holds/effects, explicit strategy-compatibility invalidation. Do not transfer opaque provider transcripts or silently hot-swap an in-flight turn.
- Add lower-priority bounded learning jobs under the shared account ledger and learning sub-budget, durable experiment/promotion identities, taint/revocation propagation, lineage deletion, and an independently current authenticated continuous suppression history. Verify from the backup boundary to a current watermark before reindexing or serving/exporting/promoting restored memory or derivatives; keep affected capabilities disabled if continuity cannot be proven. Foreground priority does not instantly cancel in-flight calls. Keep serving/promotion disabled until Phase 6 gates pass.

Acceptance:

- Kill an activity after remote PR creation but before receipt storage; reconcile without duplicate.
- Kill the runtime during tool execution; classify unknown effects before resume.
- Lose a worker lease with a surviving sandbox child; prove the old holder cannot publish a result or start new brokered effects, and block if writer isolation is uncertain.
- Lose metering events; show an explicit gap/unknown amount and reconcile where supported.
- Force repeated Continue-As-New while sending duplicate/reordered pause/input/retry commands under a small payload budget; retain waiting state and budgets without duplicated outcomes or unbounded carried state.
- Replay retained old workflow histories against an upgraded worker and across Continue-As-New; preserve the pinned workflow version and effect identities, or explicitly block the incompatible run and restore path.
- Resume after auth expiry without replaying the whole specification into a new untracked run.
- Clean-host boot/restart restores the queued backlog or visibly blocks on unavailable credentials; stop/admission races and the host-local interlock fail closed during API/DB loss; previously admitted calls remain uncertain; restore reconciles newer external effects and invalidates stale approvals.
- Unauthorized/cross-project/origin-forged actions fail before side effects.
- Sleep/wake revalidates leases and credentials; the dashboard shows whether a configured alert was delivered or failed.
- An offline service cannot appear to have applied new settings; unreachable-host stop requests show delivery failure, retention never deletes recovery pins, and restore status exposes the old-host isolation/reconciliation gate.
- Model handoff cannot replay a known effect or reset budgets; unsupported capabilities block explicitly. Delete after backup, then restore: the current continuous suppression history prevents reappearance through a derivative, delayed job or restored index; missing history or a replayed stale signed head blocks those operations. Already-exposed contexts are paused/rebuilt or visibly blocked.

**Operational milestone:** reliable self-hosted alpha for one operator. Document unresolved threats and Hermes/provider limitations before broader use.

## 9. Phase 6: generic project support and dashboard completion

Owns: **RUN-03, SKL-03, FE-07, FE-08, LRN-02, LRN-03, LRN-04, LRN-06, LRN-07, LRN-08, METH-02**.

Work packages:

- Add approved greenfield scaffolding templates and project-pack conformance interface. `pr_ready` requires an operator-provisioned supported repository with a base commit; `local_only` must be explicitly selected and cannot be substituted silently.
- Certify TypeScript web/API/CLI plus Python API/CLI packs with distinct execution images/check manifests.
- Add isolated browser-validation tooling and safe screenshot/artifact previews for web projects.
- Improve graph navigation, attempt comparison, accessible diff/test views, filtering, and paginated/virtualized history.
- Assemble the planned evaluation corpus and its independently sourced held-out cases; tune skill/model profile defaults with operator-reviewed evidence rather than treating the corpus as already existing.
- Prove Hermes as a separate factory-improvement agent with its own authorized runtime/model path and meta-project isolation. Allow it to inspect all software-development role profiles and stage versioned prompt/configuration candidates for any role, subject to independent protected evaluation and exact human approval; do not activate changes directly.
- Only after Phases 2-5 safety/recovery/verification gates and the separate Hermes proof, explicitly admit the factory repository and reviewed agent/skill profiles as a scoped meta-project with pinned base, distinct identity, authorized paths, disclosure, shared-account budget and human gates. Software-development agents implement admitted factory and future-agent changes through the same Spec Kit workflow; Hermes remains the separate evidence-driven proposer. A normal project grant does not confer meta-project access.
- Connect telemetry -> deduplicated Hermes proposal -> admitted meta-project -> specification/plan/tasks -> bounded development/verification -> protected evaluation -> exact human decision -> future profile or human-merged factory PR -> separately controlled release -> regression monitoring/rollback. Record lineage, stop conditions, queue/depth/retry and learning-budget limits; no unbounded recursive scheduling, live self-mutation or self-approval.
- Connect Hermes to read-only, scoped learning-service views over the normalized software-agent telemetry and outcome ledger. Validate provenance, sanitization, redaction, retention, gap reporting, deduplication, and query reproducibility before exposing evidence.
- Exercise telemetry-driven triage across enhancement opportunities, reproducible factory bugs, and non-product failures such as auth/quota/infrastructure issues. Hermes may propose a factory-code bug fix or profile/configuration correction; admitted development roles execute the shared methodology and prepare the candidate/PR. Neither may patch a user project without its admission, the live installation, verifier, or active profile; independent verification and exact human promotion remain required.
- Publish supported/unsupported stack matrix, limits, and pack-authoring guide.
- Complete pack/greenfield management, responsive navigation and WCAG 2.2 AA journey checks, bounded-memory log/diff/history fixtures, and Playwright management flows against real API/PostgreSQL/Temporal. Verify auth expiry/logout clears protected cache and delayed project streams cannot cross-contaminate views.
- Implement governed learning incrementally: preapproved structured factual eligibility, scoped lexical retrieval with context snapshots, staged SK-22 proposals, and bounded paired baseline/candidate experiments. Separate adaptation/development/protected holdout by task family; record all outcomes, failed attempts, uncertainty and compatible usage.
- Require human promotion of exact agent prompt/profile/skill/strategy/model-routing versions through the existing CAS lifecycle. Add limited approved canaries, revocation/rollback and runtime/model compatibility cohorts; no unreviewed live configuration mutation.
- Add Learning navigation for evidence/lineage, hypotheses, candidates, paired reports, approval targets, observed regressions, deletion status and budget. A factory-code enhancement is a stricter isolated meta-project ending at a human-reviewable PR, never self-merge/redeploy.
- Include factory UI/UX improvements and frontend bugs in Hermes's meta-project scope. Add minimized frontend journey/error/performance evidence with UI-build provenance, isolated before/after previews, independent keyboard/responsive/error-state checks, operator usability feedback and explicit uncertainty; raw form contents, keystrokes and session replay are excluded by default. Preserve all approval, emergency-control, authorization, privacy and verification floors.

Acceptance:

- Existing-repo and greenfield tasks succeed across certified packs without hard-coded global Node assumptions; missing greenfield remote/base blocks `pr_ready`, while an explicitly selected `local_only` run returns a labeled export.
- Unsupported stacks report unsupported verification rather than a false pass.
- Real Playwright flows validate generated web behavior in an isolated preview environment.
- Dashboard replay/performance/accessibility targets in its specification are demonstrated.
- The pilot meets the approved quality target or the release explicitly narrows its supported task scope.
- Full setup/configuration/intake/evidence/recovery journeys use durable backend state; accessibility/responsive/performance results and remaining limitations are published, not inferred from component libraries.
- End-to-end learning demonstrates evidence -> scoped retrieval -> candidate -> independent paired evaluation -> human promotion -> future pinned run; poisoning, holdout leakage, test weakening, inconclusive results, model negative transfer and rollback fixtures fail safely. No unmeasured improvement percentage is claimed.
- Hermes can propose an evidence-backed change to any software-development agent profile, but cannot activate it, change a running agent, bypass a protected evaluation, or weaken mandatory policy; the UI binds human promotion to the exact candidate and evaluation report.
- A telemetry gap, uncorrelated event, agent self-reported result, missing independent verdict, or infrastructure failure cannot be misclassified as a verified code defect; trace-linked factory bug fixes reproduce the reported failure and pass independent regression checks before human review.
- A Hermes UI/UX candidate demonstrates its original problem, before/after journey behavior, independent regression results and rollback plan. Missing operator evidence prevents unsupported usability claims; an apparent speed gain cannot justify obscuring decision tradeoffs or weakening required controls. Approval is exact-candidate review of a factory PR, never permission to patch or deploy the live frontend.
- With a separately authorized bounded meta-project, demonstrate a factory-code change and a future agent/skill change using the shared methodology, traced to their source or operator request, independently verified and human-reviewed. Candidate control of the baseline grader/checks, cross-project access, stale approvals and attempts to alter a live profile, supervisor, policy or verifier must be denied. Factory-code promotion ends at a human-reviewed PR; merge and installation are separately controlled human actions.
- Factory-code candidates, including changes to verification or policy components, are graded against an independently provisioned evaluator and assertions pinned from the previously approved version; protected-component changes require exact human review and cannot replace their own release gate.
- Exercise duplicate observations, limited budgets, recursive improvement triggers, interrupted promotion, inconclusive experiments and regression/rollback. They terminate or wait visibly without duplicate effects, self-approval, changing active-run pins or claiming a new version is installed.

**v1 milestone:** observable factory using the approved direct Copilot provider, covering the promised initial project classes with human merge/deploy boundaries intact.

## 10. Phase 7: separately approved expansion

Potential scope: separately approved additional providers or managed-agent integration, tenant-isolated workers/VMs, cloud object storage, remote session migration, horizontal worker scaling, additional project packs, advanced migration/performance skills, and human-approved release execution.

This phase is intentionally not committed v1 scope. Require a threat model, entitlement/billing review, reliability evidence, and separate production authorization design before implementation. Do not pool an individual's model-provider account for unrelated users without authorization.

## 11. Proposed implementation layout

```text
apps/
  web/                 React management/configuration, monitoring and decisions
  api/                 Authenticated commands, queries, SSE, webhooks
  worker/              Temporal workflow/activity host
  agent-host/          Harness supervision and event normalization
services/
  product-agent-worker/ Adapter for the separately selected software-development runtime
  hermes-improver/     Dedicated Python Hermes factory-improvement adapter; added in Phase 6
packages/
  contracts/           Versioned commands/events/skill results
  workflows/           Deterministic factory workflows
  model-access/        Trusted admission broker and provider-neutral bindings/usage contracts
  agent-harnesses/     Product-agent adapter contract and conformance fixtures
  methodology/         Pinned Spec Kit profile, artifact adapters and conformance fixtures
  factory-improvement/ Hermes meta-agent contract, separate identity and policy
  model-provider/      Pi Copilot provider, broker-facing adapter and auth/usage tests
  learning/            Scoped evidence, retrieval, candidates and experiments
  policy/              Capability, approval, budget admission
  tools/               Brokered repository/sandbox/artifact tools
  sandboxes/           Named environment lifecycle client
  github/              Typed GitHub effects, separate check publisher and reconciliation
  skills/              Manifest registry and invocation validation
  project-packs/       Stack detection/templates/check manifests
  persistence/         Database schema, migrations, ledgers/outbox
  artifacts/           Local and future object-store adapters
  telemetry/           Redaction, tracing, metrics
skills/                Reviewed skill packages
infra/                 Compose, execution images, migrations/runbooks
tests/
  fixtures/
  integration/
  e2e/
```

These are recommended module boundaries, not instructions to generate empty packages. Create modules only when a phase needs them; keep the first spike small. Document TypeScript public APIs with JSDoc and use TypeScript strict mode. Package the Python worker with a pinned, reproducible environment and its own focused tests/quality checks; select and document exact commands when its manifest exists.

## 12. Verification strategy

| Layer | Tests that matter |
|---|---|
| Unit | DAG/policy validation, typed event adapters, state transition guards, billing-unit arithmetic, redaction |
| Contract | Selected product-runtime and separate Hermes event fixtures; pinned Spec Kit artifact/profile conformance, skill schemas, project-pack manifests, GitHub broker/check-publisher receipts |
| Database | Per-request budget reservations, atomic stop/admission races, artifact-revision CAS, cursor commit order, idempotent commands, lease fencing |
| Workflow | Timers, cancellation, bounded repair, approval invalidation, history replay/version changes |
| Sandbox | Credential/network/path isolation, pinned offline dependencies, lifecycle-script denial, timeout/resource/output caps, no control-plane access |
| Integration | Real PostgreSQL/Temporal plus fake deterministic agent for crash/retry tests |
| Live compatibility | Explicitly approved real provider/model/tool/session tests independently for each enabled runtime and its pinned Pi provider |
| End-to-end | Real issue/spec -> Spec Kit plan/tasks -> candidate -> checks -> live Kanban/evidence -> human PR review; separately admitted factory/agent improvement -> protected evaluation -> reviewed future version |
| Fault injection | Lost replies, 429s, expired auth, missing usage, stale worker, disk full, process death |

Use focused tests while implementing, then the agreed repository commands. This workspace already has a package manifest and tests for the credential-free offline overlap analyzer; those do not validate the proposed factory. After code changes run `npm run lint:fix && npm test` and the relevant build/typecheck. Run the future Python worker's own pinned-environment tests and quality checks as well.

### Evaluation corpus and release gate

Plan to prepare 30 small tasks: 10 bug fixes, 10 features, 10 greenfield projects across certified packs. These tasks do not exist yet. Keep an independently sourced held-out subset. Record authoritative acceptance assertions, repository base, objective, expected risk, resource/spend envelope, and grading script; provision supported remotes/base commits for greenfield cases measured as `pr_ready`.

Predeclare the cohort, cutoff, denominator and objective; report PR-ready and local-only results separately, including blocked, cancelled and failed outcomes, still-active cases and sample sizes. Report human acceptance, regressions, intervention, repair count, wall time, observed/estimated usage and uncertainty. A provisional target is >=80% verified PR-ready on the defined bounded PR-ready cohort within declared envelopes; it is a pilot target, not a statistically proven general reliability threshold.

Compare the factory against an authorized standalone workflow using the same provider/model on a preregistered subset of synthetic tasks, with the same acceptance assertions, comparable tools and time/usage envelopes. Record material differences in context or tool access, all failures and unknown usage, repetitions/order, human intervention, and independent results; do not claim a controlled comparison if equivalent conditions cannot be established. This is a measurement of whether the factory adds value, not permission to weaken safety or an assertion that the factory already outperforms stock tooling. Running either model-backed arm requires separately approved data and usage limits.

Non-negotiable gates: no protected effects without valid human authorization; no secret/control-plane access in tested adversarial fixtures; no falsely reported passing/skipped/unsupported checks; no duplicate known protected effects in crash-window tests. Live exploratory model behavior is not a substitute for these deterministic gates.

## 13. Main risks and decisions

| Risk | Mitigation / decision point |
|---|---|
| Product-agent runtime changes | Phase 0 conformance/auth proof; pin compatible versions; keep a thin adapter and upgrade fixtures |
| Hermes factory-improver changes | Phase 6 separate compatibility/isolation proof; pin Python dependencies and upgrade fixtures; never infer proof from the product-agent runtime |
| Spec Kit integration or artifact drift | Review/pin the actual distribution; deny uncontrolled scripts/hooks; validate typed artifacts and traceability; stale/incompatible mappings block |
| Recursive factory/agent self-improvement | Human-supervised bootstrap; separately authorized meta-project, lineage/deduplication, cumulative budgets and protected evaluation; human merge and controlled future release |
| Provider authorization, availability and changing billing | Documented compatible interface; tested capability discovery; source-labeled usage units; no unlimited or hard-spend-cap claims |
| Secure mediation reduces coding quality | Measure the narrow tool set in Phase 0, expand reviewed tools only as needed |
| Temporal operational overhead | Supported private deployment, backups, no development server in sustained release |
| Agent loops grow cost without progress | Bounded attempts/deadlines/turns; explicit checkpoint quality; stop on repeated unchanged failures |
| False confidence from tests or same-model review | Independent assertions, held-out tasks, human acceptance, honest support matrix |
| Concurrent branch incompatibility | One integration writer and full final-tree checks |
| Ordinary containers insufficient for threat model | Keep single trusted operator scope; VM/microVM design before hostile tenants |
| Observability leaks source/secrets | Redact before storage/export, least-privilege reads, safe artifact rendering |
| Planning overbuilds the product | Ship one real task-to-PR slice first; defer cloud/swarm/vector/self-training features |

## 14. Implementation entry checklist

- [ ] Complete the current-design review and resolve architecture-shaping blockers under the design-readiness gate.
- [ ] Obtain separate authorization for any required disposable feasibility experiment; do not treat this plan as permission to execute it.
- [ ] Approve the Phase 0 probe scope, allowed model profiles, and spend envelope.
- [ ] Review/pin the Spec Kit release and bootstrap mapping; identify unsupported scripts/agent integrations before enabling them.
- [ ] Confirm intended host, direct Copilot provider/model, account-policy side-effect controls and secure credential storage flow.
- [ ] Initialize version control only when implementation is explicitly requested; this is currently a folder-backed planning workspace.
- [ ] After a `main` baseline exists, create a feature branch for implementation.
- [ ] Run the Phase 0 probe and retain sanitized evidence.
- [ ] Review the proof results and residual risks with the user; obtain an explicit build go decision before the first product vertical slice.

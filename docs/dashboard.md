# Observability web dashboard specification

Status: proposed v1 product contract. The dashboard is the factory's operator interface, not a reskinned terminal or a claim that the system can reveal hidden model reasoning.

Implementation status: an initial TypeScript validator covers `run.created`, `run.state.changed`, `task.created`, `task.started`, `task.awaiting_verification`, `task.completed`, `task.failed`, and `telemetry.gap`. A pure read-model projector replays that subset for one run from a complete, contiguous project stream starting at sequence 1, with a 10,000-event limit. PostgreSQL migrations and `PostgresEventLedger` persist events with per-project sequence locking, stable source-identity deduplication, an atomic outbox, and bounded repeatable-read cursor pages that fail closed on gaps. `PostgresRunProjectionStore` rebuilds and atomically persists one run projection with its project-stream watermark from a captured committed head, within the same 10,000-event cap. `PostgresEventOutboxDispatcher` emits bounded PostgreSQL `NOTIFY` wake-ups and marks rows published in the same transaction; notifications are advisory only, and the ledger remains authoritative. These are local foundations only; producer authentication/authority assignment, a network-facing publisher, global/incremental projection, retained-cursor/snapshot recovery, HTTP/SSE delivery, and the dashboard remain unimplemented.

The [full management frontend](frontend.md) specifies onboarding, project admission, versioned configuration, skills/packs, models, budgets, operations, frontend modules, and delivery slices. This document remains authoritative for event identity, replay, command semantics, and monitoring targets; its route table below is the monitoring subset of that larger interface. See [frontend research](research/frontend-landscape.md) for the source-backed stack and build/adopt decision.

The [learning subsystem](self-learning.md#10-web-management-and-observability) adds evidence-memory, telemetry diagnostics, experiment/promotion/regression views and task-level memory-used provenance. The UI presents the two distinct loops: bounded within-run repair and cross-run self-improvement. Hermes analyzes governed software-agent telemetry for both enhancement opportunities and factory defects, and may stage prompt/configuration candidates for any product-development role or isolated factory-code bug fixes; the UI must show source traces, evidence gaps, candidate diffs, and distinguish drafts from active pinned profiles. Human promotion is required. The [model/runtime contract](model-runtime.md) separates harness from model selection and defines safe swaps. Normalize all runtime events into the factory envelope; the model/runtime mapping below is one adapter pattern, not a required agent framework.

## 1. Questions the dashboard must answer

Within one screen, an operator should be able to tell:

- What is being built, against which repository revision and acceptance criteria?
- Which agent is working on which task, with which model binding and skill version?
- What tool is running, what changed, and what evidence exists?
- Is work progressing, waiting for input, rate-limited, stuck, or actually failed?
- How much observed/estimated usage has been consumed, and what is unknown?
- What needs human approval, and exactly what would the approval authorize?
- Can the operator pause or stop work without losing the audit trail?

## 2. Information architecture

| Route / screen | Required content | Important interaction |
|---|---|---|
| `/intakes/new`, `/intakes/:id` | User requirement source, analysis, blocking questions, spec revisions, acceptance criteria, assumptions, project/base and handoff status | Save/edit draft, answer questions, compare spec revisions, approve exact digest and start one run |
| `/` Fleet overview | Projects, active runs, per-project queue/oldest wait and blocked reason, account/model active and held slots, worker capacity, pending approvals, usage freshness | Filter by project/state; open the exact blocked item |
| `/projects/:id` Project | Repository binding, pack, recent outcomes, policy, acceptance/evaluation history and project-scoped Kanban | Filter to a run; inspect actual progress, blockers and approved stack/skills |
| `/runs/:id` Run mission control | Objective, project type, base/head SHA, stage, Kanban/graph/list, pinned Spec Kit artifacts, live activity, checkpoint/lease/recovery status, loop iteration, triggering finding/receipt, repair budget remaining, re-verification status and stop reason | Open task/criterion/evidence; pause/resume/cancel; follow failure through repair and independent recheck; no unbounded retry |
| `/runs/:id/tasks/:taskId` Task inspector | Prompt summary, role, skill/model, tool calls, complete versus partial output artifacts, attempts and stop reasons | Inspect command receipt, diff, test, or request details; partial output never counts as completed work |
| `/runs/:id/changes` Changes | File summary, unified diff, base/head, generated/untracked artifacts | Compare attempt versus integrated final tree |
| `/runs/:id/verification` Quality | Acceptance-to-test mapping, command receipts, approved harness identity, assertions, coverage where available, review findings | Open failure evidence; distinguish baseline failure and candidate-authored tests |
| `/learning/telemetry` Diagnostics | Software-agent event/outcome coverage by project, role, runtime/profile revision and time; failures/retries/findings, correlation quality, retained-source gaps, sanitization state, and diagnostic bundles visible to Hermes | Inspect source traces/receipts and gaps; open an authorized sanitized diagnostic bundle |
| `/learning/candidates/:id` Learning candidate | Candidate class (enhancement, suspected/confirmed bug fix, profile/config correction), baseline/candidate diff, affected roles/components, source traces/receipts, reproduction/regression evidence, counterexamples | Review evidence and exact candidate/report; request independent evaluation or human approval |
| `/approvals` Human decisions | Problem, authorized options with pros/cons, recommendation or explicit uncertainty, supporting evidence, scope, exact target digest/revision, checks and expiry | Review decision packet; approve/reject/defer with stale-action protection |
| `/usage` Model usage | Per-run/task/model observations, estimates, allowance freshness, reservations | Set factory limits; open provider billing guidance when available |
| `/settings` Settings | Operator session, appearance, timezone, operational configuration links | Open versioned config or supported host-auth handoff; never expose tokens |
| `/agents`, `/configuration`, `/skills`, `/packs`, `/models`, `/operations`, `/audit` Management | Role profiles and full control-plane surfaces specified in the frontend design | Reviewed revisions, durable receipts, applied-state visibility; no raw host shell |

Initial release can combine task, changes, and verification as tabs rather than separate full applications.

### Run mission-control layout

```text
+-----------------------------------------------------------------------+
| Project / Run / Goal      RUNNING: verification       Pause   Cancel    |
| Base abc123  Head def456  Model profile balanced-code  Usage: observed  |
+---------------------+----------------------------+--------------------+
| Task graph / list   | Live action timeline       | Selected task      |
| Discover    done    | 14:01 tool started         | Verifier           |
| Implement   done    | 14:02 tests running        | Skill @ digest     |
| Test        active  | 14:02 stderr / result      | Sandbox / lease    |
| Review      ready   | 14:03 artifact published   | Files / tests      |
+---------------------+----------------------------+--------------------+
| Acceptance coverage | Diff | Tests | Artifacts | Usage | Audit          |
+-----------------------------------------------------------------------+
```

Show completed/total tasks with dependency counts, not a model-invented percentage. Separate model-active time, tool-active time, queue time, human waiting time, and rate-limit waiting.

The [Kanban contract](frontend.md#kanban-progress-board) maps authoritative task states into planned, ready, in-progress, waiting/blocked, completed and stopped columns; it does not claim task success is PR-ready or allow cards to bypass workflow gates. Show stale/superseded tasks, event freshness, role, attempt and blocking reason, with accessible list and dependency views. User projects and separately admitted factory meta-projects use the same presentation.

The artifact inspector shows the run's reviewed Spec Kit methodology/constitution pins and available spec, plan, task, consistency-analysis and convergence artifacts alongside their source/criterion/check/receipt links. Hermes proposals link through the admitted factory meta-project and its independent evaluation to human review, future version and any rollback. Unavailable integrations, missing evidence and candidates not yet active remain explicit.

## 3. Observable events and state

### Factory envelope

Proposed wire example; IDs are illustrative:

```json
{
  "schemaVersion": 1,
  "id": "evt_01",
  "projectId": "proj_01",
  "streamSeq": "428",
  "runId": "run_01",
  "taskId": "task_03",
  "attemptId": "attempt_02",
  "agentId": "agent_07",
  "type": "tool.execution.completed",
  "source": "tool-broker",
  "producerId": "tool-broker-instance_01",
  "authority": "receipt",
  "sourceStreamId": "run_01",
  "sourceEventId": "effect_test_01_complete",
  "occurredAt": "2026-11-30T15:00:00.000Z",
  "ingestedAt": "2026-11-30T15:00:00.025Z",
  "traceId": "trace_01",
  "spanId": "span_02",
  "causationId": "cmd_01",
  "correlationId": "toolcall_04",
  "data": {
    "tool": "project.verify",
    "durationMs": 3150,
    "exitCode": 1,
    "artifactId": "artifact_test_report_01",
    "commitSha": "def456",
    "truncated": false
  }
}
```

`data` is a validated discriminated union keyed by `type`, not arbitrary runtime JSON. IDs must be opaque to clients. `streamSeq` is a decimal string to avoid JavaScript integer overflow. Missing task/agent fields mean the event is run/system-level; do not fabricate an agent ID. The ingestion service assigns `producerId` and `authority` from authenticated service identity and a type-specific authorization rule, never from untrusted event content. Authority distinguishes untrusted `observation`, trusted `receipt`, and trusted `domain_transition`; only the latter two, validated against their source records, can contribute to gates or projections. A model or sandbox claiming `task.completed` is not a transition.

Version source adapters independently from the factory schema. Preserve event-time and ingestion-time because remote workers and forwarded subagent events can arrive late. Sequence is ingestion order, not a promise of cross-host causal time. Use correlation/causation fields to connect model/tool lifecycle and approvals. `sourceStreamId` identifies the upstream uniqueness scope, such as a Hermes session, provider stream, or broker run; `attemptId` is provenance, not part of the upstream event's identity.

### Event families

| Family | Required events |
|---|---|
| Intake/specification | `intake.created`, `intake.revised`, `requirements.analyzed`, `clarification.requested`, `clarification.answered`, `specification.proposed`, `specification.revised`, `specification.approved`, `run.handoff.completed` |
| Runs | `run.created`, `run.stage.changed`, `run.state.changed`, `run.pause.requested`, `run.cancel.requested`, `run.quiescence.changed`, `run.recovery.started`, `run.recovery.completed`, `run.completed` |
| Plans | `plan.proposed`, `plan.validated`, `plan.rejected`, `task.created`, `dependency.updated` |
| Tasks | `task.started`, `task.checkpointed`, `task.awaiting_verification`, `task.recovering`, `task.retry.scheduled`, `task.repair.scheduled`, `task.blocked`, `task.completed`, `task.failed`, `task.cancelled`, `task.superseded` |
| Agents | `agent.session.started`, `agent.message.delta`, `agent.message.completed`, `agent.status.changed`, `agent.session.idle`, `agent.session.cancelled`, `agent.session.failed` |
| Models | `model.requested`, `model.completed`, `model.failed` |
| Tools | `tool.execution.requested`, `tool.execution.started`, `tool.output.chunk`, `tool.execution.completed`, `tool.execution.denied`, `tool.execution.failed` |
| Quality | `verification.started`, `verification.completed`, `review.finding`, `acceptance.updated` |
| Artifacts | `artifact.published`, `diff.updated`, `delivery.pr.created`, `delivery.pr.updated` |
| Decisions | `input.requested`, `input.answered`, `approval.requested`, `approval.decided`, `approval.superseded` |
| Usage | `usage.observed`, `usage.reconciled`, `budget.reserved`, `budget.threshold`, `quota.observed` |
| Learning diagnostics | `learning.diagnostic.bundle.created`, `learning.diagnostic.classified`, `learning.candidate.proposed`, `learning.regression.detected` |
| Operations | `worker.heartbeat`, `worker.lost`, `effect.unknown`, `effect.reconciled`, `telemetry.gap`, `command.accepted`, `command.completed` |

Streamed text chunks are optional presentation data. Persist critical state, policy/effect decisions, and final messages. Bound/coalesce deltas; keep large logs in chunked artifacts with offsets rather than PostgreSQL event payloads. Distinguish `recovering`, bounded retry wait, intentional human wait, and blocked states; expose last verified progress/checkpoint, fence generation, unresolved effects, telemetry gaps, and next recovery action.

### Agent-runtime event mapping

The runtime for user-project software-development agents is not selected. Hermes is the separate factory-improvement agent. Pi's direct Copilot provider is the proposed broker-side integration; no factory runtime path is integrated or proven yet. Normalize observations through separate product-agent and factory-improvement adapters; exact event names and correlation fields are proof obligations. Do not mix their sessions or label one runtime's events as another's.

| Agent system / source observation | Factory event | Required correlation |
|---|---|---|
| Product-agent runtime task/session lifecycle | `agent.session.started`, `agent.message.delta`, `agent.message.completed`, `agent.status.changed`, `agent.session.idle`, `agent.session.cancelled`, `agent.session.failed` | Agent-system=`software-development`, run, task, attempt, role/profile, harness version, source session/event ID when available |
| Hermes factory-improvement task/session lifecycle | Same normalized agent events, explicitly labeled as a factory-improvement operation | Agent-system=`factory-improvement`, meta-project/run/task, Hermes version, role/profile, source session/event ID |
| Either runtime's tool request and dispatch result | `tool.execution.requested`, `tool.execution.started`, `tool.execution.completed`, `tool.execution.denied`, `tool.execution.failed` | Agent-system, session, stable tool-call ID, broker operation/effect ID, receipt and outcome |
| Broker/provider request start/finish/error and supported usage | `model.requested`, `model.completed`, `model.failed`, `usage.observed` | Agent-system, session, provider request ID, trace/span, concrete model ID, reservation and usage status |
| Context compaction, summarization, retry, or other auxiliary inference | Same model lifecycle and usage events, with an `operationKind` | Agent-system, parent operation, provider request ID, disclosure decision, budget reservation |

Propagate trace/correlation context where supported. If the source cannot provide a stable ID, record the weaker identity class and emit `telemetry.gap` when an event or outcome cannot be correlated; never manufacture certainty. Subscribe before starting the worker wherever possible so startup events are not missed. Reconcile only source histories/aggregates that the pinned implementation actually exposes. A successful response does not prove telemetry completeness. The learning service may create diagnostic bundles from this ledger only after applying project authorization, disclosure, redaction, retention, and gap checks; Hermes receives those read-only bundle references, never direct event-store access.

The broker must not log raw prompts or responses by default. Persist sanitized event metadata, the approved disclosure decision, content digests where useful, and usage/error state. The user-facing view needs no hidden reasoning, secret, or full prompt body; it shows tool actions, approved user-visible messages, bounded rationale, and outcomes. Distinguish "no event observed" from "no activity."

### Historical reference: official Copilot SDK/runtime

The official SDK is deferred and is not part of the proposed Pi model path or a Hermes fallback. Its pinned version emits event families such as `assistant.message_delta`, `assistant.message`, `tool.execution_start`, `tool.execution_complete`, `assistant.usage`, `session.idle`, and errors. Any separately approved future use would need to map exact fields from the pinned SDK's discriminated event types and keep root agent and subagent IDs distinct.

Important limitations from [the official streaming guide](https://github.com/microsoft/copilot-sdk/blob/d6df9a8f5298a740075c5dc8980512dccf7bf259/docs/features/streaming-events.md):

- Some events, including deltas and usage, are ephemeral and are not replayed by SDK session resume.
- Source `parentId` chains skip ephemeral events; they are not a complete UI replay cursor.
- Events can occur before a session creation/resume call returns.
- Buffering and subscription guarantees vary by SDK and runtime mode.

For that separately approved path, subscribe as early as the pinned API permits, persist observed critical data immediately, reconcile supported persisted history and aggregate usage after restart, and emit `telemetry.gap` whenever completeness cannot be proved. Do not promise lossless recovery of unavailable ephemeral content.

## 4. Durable ingestion and replay

The current implementation is limited to the database boundary: apply `migrations/001_factory_event_ledger.sql` and `migrations/002_factory_run_projections.sql`, then use `PostgresEventLedger`, `PostgresRunProjectionStore`, and `PostgresEventOutboxDispatcher` from an internal trusted caller. The ledger serializes append operations on each project's stream-head row and commits the event, outbox row, and new head in one transaction. Replays use `(projectId, source, sourceStreamId, sourceEventId)`; identical normalized content returns the original event, while changed content for the same identity fails with a conflict. `readProjectEventsAfter` reads a bounded contiguous page and its high-water head in one repeatable-read, read-only transaction; invalid cursors, cursors beyond the head, malformed stored events, and sequence gaps fail closed. `refreshRun` rebuilds from sequence 1 through the current committed project head, then commits the projection JSON and watermark together. The append-only ledger makes that captured prefix stable; each refresh is a full bounded rebuild, not incremental projection, and fails above 10,000 project events. This row is an internal per-run materialization, not a global projector, public API, authenticated read model, or retention/reset mechanism. `dispatchPending` selects a bounded batch with `SKIP LOCKED`, queues only `{projectId, streamSeq}` PostgreSQL notifications, and marks each outbox row published in that same transaction. Notifications can be missed or observed out of order; consumers must tail/replay the ledger and periodically reconcile rather than treating a notification as durable delivery. There is no retention floor, snapshot-reset protocol, producer authentication/authority assignment, network-facing publisher, or replay/SSE endpoint. The PostgreSQL integration test requires an explicitly supplied loopback database whose name begins with `factory_test_`.

1. Authenticate worker/event source and validate ownership/schema.
2. Redact secrets and enforce payload size before durable storage or external export.
3. Deduplicate using `(projectId, source, sourceStreamId, sourceEventId)` where the source provides stable IDs. For logical broker effects, derive stable event IDs from the operation and transition; distinct physical attempts have their own stable source event IDs. Do not add the ingesting `attemptId` to the deduplication key: a persisted runtime event can be observed again under a new recovery attempt. Where no stable source ID exists, label the observation's weaker identity and any gap rather than inventing exactly-once delivery.
4. Lock the project's stream-head row, allocate the next sequence, append event and outbox, then commit.
5. In one transaction, project committed events into query models and advance their durable projection watermark. Maintain a per-project retained replay floor alongside projection state.
6. Deliver committed events over SSE in project-stream sequence; clients deduplicate and apply by stream sequence. Tail the durable ledger in order; an out-of-order publisher notification is only a wake-up hint.

The row lock is intentionally simple for single-host throughput and makes sequence order match commit visibility. A bare database sequence/`BIGSERIAL` is insufficient: transaction 429 could commit before 428 and cause a high-water cursor to skip late data. Retention must advance its replay floor transactionally and cannot delete rows still required by the projector. A higher-scale version may partition streams more finely, but must preserve a tested replay contract.

Use PostgreSQL notification only as a wake-up hint; the durable table is the source. Poll/reconcile if a notification is lost. No mandatory Redis or Kafka.

Poll authorized GitHub PR and check state separately on a bounded schedule; start with a configurable 60-second interval, respect rate limits and provider backoff, and display the last successful observation time. Polling reconciles current state, not necessarily every transient remote event. Webhooks can accelerate updates when an operator configures a secured ingress, but are not required for a loopback-only installation.

### SSE contract

`GET /api/projects/:id/events` accepts an authorized opaque cursor/`Last-Event-ID`. The cursor includes stream identity and sequence; it cannot cross project/tenant boundaries. Recheck access on connection/reconnect and terminate streams on credential revocation.

Use a fetch-based SSE client with a standards-compliant stream parser and an explicit connection state machine, rather than relying on native `EventSource` to expose HTTP error status. It supplies the last applied cursor on reconnect, honors event IDs and server retry hints, aborts old streams, and handles:

- `410` or an in-stream `reset` control event: invalidate all affected cached project projections, fence older in-flight reads/events, fetch a fresh authorized consistent snapshot and its projection watermark, discard the stale cursor, then replay from that watermark.
- `401`/`403`: stop retrying and show authentication or authorization recovery; never turn an access failure into an empty successful feed.
- Network/server interruption: show stale/reconnecting state and use bounded backoff; resume from the last applied cursor.

Initially the active project/run view uses one project stream; the fleet view polls authorized snapshots rather than opening an unbounded stream per project. This avoids relying on HTTP/2 or exhausting browser connection limits. A future aggregate stream needs its own multi-project cursor and authorization contract.

- Establish a consistent snapshot with its **projection watermark**, not an unrelated current database maximum.
- Replay events above that watermark, then switch to live delivery without a gap.
- Keep server output buffers bounded; disconnect slow clients and allow replay.
- Send a heartbeat comment every 15 seconds to distinguish an idle stream from a dead connection.
- Retained cursor: replay. Cursor below the retained replay floor: explicit `410` with snapshot-refresh instructions. If retention overtakes an already-open replay, emit an in-stream `reset` control event and close it so the client must fetch a fresh snapshot/watermark.
- Reconnect: exponential backoff; show reconnecting/stale state while data may be old.
- Unknown event version: visible compatibility warning and safe snapshot refresh, not silent corruption.
- Check sequence continuity on each replay page and while tailing an open stream. If retention moves past an undelivered cursor or projector lag makes required rows unavailable, send an explicit reset control event and close the stream; the client fetches a fresh snapshot/watermark before reconnecting. Never treat the first surviving row as proof that no events were missed.

On reset, invalidate every cached projection covered by that project stream and fence old requests with a new generation. Fetch a bounded authorized bootstrap snapshot for the active view and its watermark in one consistent database read; reconnect from that watermark. Other project views stay invalidated until fetched. On-demand responses carry each entity's last-applied project sequence and a projection watermark, so an older replayed update cannot overwrite a newer response. Invalidate/refetch affected lists and deletions when entity-level ordering cannot establish membership. A second retention gap triggers another reset rather than a partial recovery.

Refreshing or closing a browser does not pause work. SSE is read-only; state changes use authenticated HTTP commands. The client applies each committed ledger event once by stable identity/sequence; weak upstream identities mean it cannot promise exactly-once source observation.

## 5. Control plane commands and approvals

| Command | Semantics |
|---|---|
| Global stop | Audited installation-wide stop, serialized with new admissions; show previously admitted/in-flight work separately |
| Pause | Record desired pause; stop dispatching; display `pausing` until safe checkpoint acknowledgement |
| Resume | Revalidate policy, current budget, workspace, and session ownership before admission |
| Cancel | Stop admission, signal the independent supervisor and runtime, terminate named processes after grace, preserve partial evidence; report pending until quiescent |
| Answer | Bind answer to pending input ID/revision; reject stale/double answers |
| Request repair | Create a bounded task referencing finding/check digest, not a blind rerun |
| Review merge evidence | Show exactly one repository/PR/head/base and policy snapshot; link to GitHub for the human's action |
| Reject | Record rejection/reason; do not delete the proposed artifact or audit event |

Every mutating request requires identity, authorization, CSRF/origin protection for cookie sessions, idempotency key, target revision, and payload validation. `202 Accepted` means queued, not performed. The UI shows command acknowledgement and eventual outcome separately.

Persist an opaque, non-authorizing command reference before dispatch or use a server draft, so a lost response and reload can recover the same intent. A lookup returning `not found` does not prove the original request is no longer in flight; only retry the same payload with the same key when safe, and never replace an uncertain command with a new key. If the API is unreachable, report that stop could not be recorded and point to the restricted [host-local emergency procedure](autonomous-operation.md#5-leases-retries-and-external-effects); it cannot recall remote calls.

Never approve by asking the model whether it is safe. The deterministic broker checks the actor and exact payload. An approval expires if the head, effective base, checks, policy, artifact, or environment changes. Double-clicking approve must not produce two effects.

Every factory-requested human approval includes the [decision packet](frontend.md#human-decision-packet): problem, authorized options and pros/cons, evidence and uncertainties, and a recommendation or an explicit explanation of why none is supportable. Bind the packet revision and digest to the approval request; materially changed evidence, options or scope supersede it. A packet never overrides a deterministic prohibition, and missing analysis must be visible rather than invented. Stop and cancel remain available without waiting for a packet.

In v1 the dashboard links to GitHub for the human's merge; the factory does not execute it. Production approval/execution is not enabled in v1. A PR-ready run is successful before the separate human merge decision; never display it as merged or deployed.

Display historical `PR ready` separately from whether its verification evidence remains fresh for merge. When the base changes or the required check is stale, show `verification stale`/`base advanced` and link to fresh-check status. The human's external merge decision remains subject to the proven, current GitHub-enforced head/base/check posture; a commit-scoped check and polling alone do not prove PR-specific freshness.

## 6. Metrics and tracing

### Product metrics

| Metric | Definition |
|---|---|
| Verified PR-ready rate | Successful PR-ready runs / admitted PR-ready runs in a predeclared cohort that succeeded, failed, were cancelled, or remained blocked at the stated cutoff; report active non-blocked and local-only runs separately |
| Acceptance coverage | Required atomic criteria satisfied by their authoritative executed assertion and complete receipt / all required atomic criteria; supplemental checks do not count as coverage |
| Accepted change rate | PRs accepted by human reviewers / delivered PRs, tracked after sufficient review time |
| Repair burden | Repair attempts, rework time, and recurrence by task/skill/project pack |
| Time to candidate | Intake to verified PR-ready, with queue, model, tools, and human waiting separated |
| Usage per accepted task | Observed units and estimates reported separately; missing values retain a completeness flag |
| Intervention rate | Runs needing clarification/manual rescue, separately from required merge approval |
| Regression escape | Reported post-acceptance regressions associated with a delivered change |

Show sample size, period, cancellation/blocked classifications, and billing unit. Do not improve success rate by excluding failures after the fact. Stars or benchmark claims from other projects are not the factory's evaluation.

### Operational metrics

Track queue age/depth, active leases, sandbox CPU/RAM/disk, tool duration/exit rate, runtime crashes, worker heartbeat age, workflow retries, event-ingest latency, projection lag, SSE reconnects, dropped/coalesced chunks, unknown usage, quota freshness, denied tool calls, and backup age.

Use trace hierarchy `run -> task -> attempt -> model interaction/tool`. Include low-cardinality role/model-profile/tool/outcome attributes in metrics. Put run/task IDs in traces/logs, not high-cardinality metric labels. Do not export prompts, source code, arguments, or outputs by default.

Instrument through OpenTelemetry, pin the semantic-convention version, and maintain factory attributes under a namespace such as `factory.*`. The old OTel GenAI event page now redirects to a separate repository; do not assume those conventions are permanently stable. See [current GenAI semantic conventions](https://github.com/open-telemetry/semantic-conventions-genai).

### Alerts

- Worker stale for three heartbeat intervals or agent runtime lost.
- Queue age exceeds configured target while capacity should be available.
- Tool runs past its declared deadline or no safe checkpoint is reached during pause.
- Failed/expired approval repeatedly attempted.
- Budget safety threshold crossed, allowance exhausted, or metering unexpectedly unavailable.
- Ingestion/projection lag exceeds target, critical event persistence fails, or a gap is detected.
- Disk/volume or artifact quota near limit.
- Authentication/authorization failure requiring operator action.
- Waiting input, PR readiness, and failed or stale remote checks where the operator has enabled those alerts.

Alert thresholds are operator configuration, not hard-coded assumptions about model latency.
An optional operator-approved out-of-band channel applies destination-specific disclosure policy, sends only approved minimal alerts, and reports delivery failure. Independent monitoring is required to alert when the single host itself is down.

## 7. Data safety and access

- Redact before storage, telemetry export, browser rendering, and artifact indexing.
- Render terminal logs as sanitized text; remove dangerous control/escape sequences and limit line length.
- Never render generated HTML/JavaScript with dashboard origin/cookies.
- Use a separate preview origin and isolated network when preview support is added.
- Scope downloads by artifact ownership, not a user-supplied filesystem path.
- Use short-lived download URLs where applicable; deny traversal and unsafe symlink resolution.
- Record administrative/control actions in an audit stream separate from editable progress text.
- Proposed default retention: 30 days detailed logs/transcripts and 90 days metadata/audit after terminal completion and recovery obligations clear, configurable to project needs. Pin the state needed by nonterminal runs, unresolved effects, and retained recovery sets; warn before deletion and protect delivery evidence.
- Deletion removes or expires corresponding artifacts, indices, and backups according to an explicit policy; retention is not a vague "delete database row" promise.

## 8. Proposed acceptance targets

These are verification targets, not measured current performance:

| Behavior | Target and test |
|---|---|
| Live visibility | p95 source-observed critical event to rendered UI <= 2 seconds on one host at 100 events/second for 5 minutes |
| Reconnect correctness | Disconnect/reconnect during 10,000 mixed events; every retained committed critical ledger event appears once logically, in cursor order; upstream gaps/weak identities remain explicit |
| Refresh recovery | Reload mid-run; snapshot plus replay yields the same task/run state as a clean client |
| Service restart | Restart API/projector; no loss of committed events, explicit gap for unrecoverable source events |
| Safe cancellation | No admission succeeds after the durable stop/cancel commit; with supervisor healthy, target signalling running work within 5 seconds and a configurable 10-second termination grace. Previously admitted calls/remote requests can still dispatch or incur usage and remain uncertain until reconciled |
| History usability | Virtualized 10,000-row activity history remains navigable; large outputs open as paged artifacts |
| Accessibility | Keyboard operation, screen-reader labels, non-color status indicators, accessible diff/test summaries |
| Approval correctness | Stale/double/unauthorized approval tests produce no protected effect |
| Usage truthfulness | Missing usage renders `unknown`; estimates and observed/billed units never merge into one false balance |
| Failure clarity | Rate limit, exhausted budget, expired auth, code failure, and infrastructure failure have different visible causes/actions |
| Board truthfulness | Committed development-progress events automatically update cards/counts without page refresh or manual status changes; Kanban/list/graph agree across invalidation and reconnect, stale connections do not simulate progress, and `failed`/`cancelled` cannot appear as completed or imply PR merge |

Terminal streaming is a read-only view in v1. An interactive remote shell is a separate, higher-risk capability and is not required for observability.

The fetch client must handle cursor expiry and revoked access in browser tests. Native `EventSource` does not expose a failed response's status in its error event; see the [WHATWG processing model](https://html.spec.whatwg.org/multipage/server-sent-events.html#sse-processing-model).

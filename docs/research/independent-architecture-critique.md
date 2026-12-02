# Independent architecture critique of the software-factory design docs (Claude Sonnet 5.5)

## 0. Scope, snapshot, disclosures

- **No file was written.** My runtime forbids file output and has no `apply_patch`. Please persist this text to `[local session path omitted]` if you want it on disk. I changed no workspace file and ran no project code or external AI CLI.
- **Reviewed:** README.md, architecture.md, copilot-integration.md, dashboard.md, agent-skills.md, requirements.md, implementation-plan.md, research/github-landscape.md.
- **Not reviewed:** `docs/autonomous-operation.md`, as instructed. The in-scope docs defer the checkpoint protocol and recovery to it (`architecture.md:176`). F3 and F4 may therefore be partly closed there. Treat their "residual" parts as "verify against that doc".
- **Snapshot (file mtimes):**
  - README 23:41:35
  - agent-skills 23:48:24
  - copilot-integration 23:52:38
  - dashboard and requirements 23:58:22
  - architecture and implementation-plan 23:58:51
- **The docs were edited at least four times during this review.** The edits added RUN-10 (Continue-As-New), RUN-11 (retention pinning), restore incarnations, append-only audit, the OS-supervisor paragraph and the estimate caveat. I dropped every finding those edits closed.
- **Line numbers:** they are for the snapshot above. "≈" marks lines that may have shifted. The quoted text plus section name is the stable anchor.
- **Evidence labels:**
  - **[Doc]** is stated in the docs.
  - **[Ext]** I checked against public sources: GitHub API, permissions and Actions docs; Temporal docs; the WHATWG HTML spec; the pinned Copilot SDK docs at commit d6df9a8f.
  - **[Hyp]** is a hypothesis or general knowledge that I did not verify. It needs the Phase 0 spike.
  - I executed nothing against Copilot, GitHub or Temporal.
- **Scratch file:** while fetching the public WHATWG spec I briefly wrote it to `/tmp/_sse.html`. I deleted it. No workspace content went to any external service.

## 1. Verdict and ranking

I found no critical issues. The docs are unusually honest about what is unproven. The real risks are plan sequencing, merge-prevention that nothing verifies, and a few places where the contract is inexact against the platforms it depends on.

| ID | Sev | Category | Issue | Fix by |
|---|---|---|---|---|
| F1 | High | **Blocking** | Stop, fence and auth controls arrive in Phase 5. Real runs start in Phase 1 and PR creation in Phase 4. | Re-plan now |
| F2 | High | **Blocking** | "Factory cannot merge" and "approval expires" depend on GitHub settings that nothing specifies or checks. A push-capable token can also merge. | Spec now, probe in P0, enforce in P4 |
| F3 | Medium | Non-blocking | The 5 s cancel target doesn't follow from Temporal semantics, and there are no per-activity options. | Before P2 |
| F4 | Medium | Non-blocking | Fencing guards local dispatch and publication, not a live zombie runtime. | Before P3 |
| F5 | Medium | Non-blocking | Budget reservations have no lifecycle for unknown or late charges. | Before P3 |
| F6 | Medium | Non-blocking | Gate anti-tamper is a principle, not a mechanism. | Before P4 |
| F7 | Medium | Non-blocking | GitHub Actions on factory pushes is an unaddressed secret and deploy path. | Document now, enforce in P4 |
| F8 | Medium | Non-blocking, cheap doc edit now | "Unattended" is untestable. No RPO/RTO, alert channel or webhook ingress story. | Now |
| F9 | Medium | Non-blocking | The runtime's token scope, egress and OS identity are unspecified. | P0 and P2 |
| F10 | Low | Suggestion | The SSE client contract is unspecified, and a native EventSource can't read the 410. | P1 |
| F11 | Low | Suggestion | Documentation consistency. | Now |

**Direct answers to your questions:**
- **Unattended:** the claim is honest. "Bounded unattended work, safe default is block" is supported by the docs. What's missing is a measurable definition (F8).
- **One-machine operations:** honest about guarantees, incomplete about bounds (F8).
- **No autonomous merge or deploy:** this holds in the broker design. It is not enforced by credential scope (F2), and the repo's own CI can act by proxy (F7).

## 2. Findings

### F1. High, Blocking: safety controls land after the phases that need them

**Evidence**
- **[Doc]** `implementation-plan.md:67` (Phase 1): "Wire the Phase 0 Copilot probe and one safe tool into the real run lifecycle". Real runs spend the user's entitlement from Phase 1.
  - The Phase 1 acceptance list has no cancel, spend-cap or unauthorized-request case.
- **[Doc]** Phase 3 owns the admission budget (CP-03, `:119`, `:136`). Phase 4 delivers PR creation (`:152`) and the "First useful milestone" issue-to-PR loop (≈`:165`).
- **[Doc]** Phase 5 (`:168–:196`) owns:
  - RUN-05, RUN-06, RUN-09, RUN-10, RUN-11, CP-04, OBS-05, OPS-01 to OPS-03 (`:170`);
  - leases and fencing (`:174`);
  - surviving writers (`:175`);
  - CSRF and origins (`:181`);
  - "bounded cancellation works" (`:195`);
  - "Unauthorized/cross-project/origin-forged actions fail before side effects" (`:196`).
  - In `requirements.md`, RUN-06 is `:23`, RUN-09 is `:26` and OPS-03 is `:53`.
- **[Doc]** Phase 1 `:64` says only "API authentication boundary for local use", with no mechanism. `architecture.md:273` says "Bind the UI to loopback by default". The only stop control named anywhere is "retain an emergency stop" (`copilot-integration.md:144`), with no mechanism behind it.
- "Do not claim production readiness before Phase 5" limits the claim, not the exposure. The operator runs Phases 1–4 against real repos.

**Failure scenario**
- In Phase 3 the scheduler runs parallel tasks.
- A Temporal retry after a start-to-close timeout starts attempt 2 while attempt 1's runtime and sandbox child are still alive. `architecture.md:174` itself says "a timeout alone does not stop an old attempt".
- No fence exists until Phase 5, so both attempts write and spend, and the operator has no run-level cancel.
- **[Hyp]** Binding to loopback is not authentication. Browser CSRF or DNS rebinding against `POST /api/runs` can start credit-spending runs from a web page.

**Minimal fix (reorder, no new scope)**
- **Phase 1:**
  - Add a minimal RUN-06: a global stop plus per-run cancel.
  - Add hard limits on every real session: `maxAiCredits` where supported, turn count, wall-clock deadline, concurrency 1.
  - Add a Host/Origin allowlist, CSRF for cookie sessions, and a generated per-install credential, not bare loopback.
- **Phase 2/3:** move the effect-ledger and lease/fence core (`worker_leases`, `effects`) ahead of parallel tasks (GIT-01) and PR creation. Keep the full chaos matrix in Phase 5.

**Test**
- **Phase 1 gate:**
  - A request with no credential, the wrong Host or a foreign Origin to any mutating endpoint creates no command row.
  - A stop during a live run issues no new model turn within 2 s and aborts the session within 5 s (`dashboard.md:230`).
- **Phase 2/3 gate:** kill the worker mid-tool with the sandbox child alive. A second attempt cannot write or publish.

### F2. High, Blocking: "factory cannot merge" depends on GitHub configuration that nothing specifies or checks

**Evidence**
- **[Doc]** GOV-01 (`requirements.md:48`): "The v1 factory cannot merge; human merge decisions bind to current revision and authorization in the protected external system". Its only evidence is "…branch-protection cases".
  - `architecture.md:168`: "the human performs the action in GitHub; the factory observes but cannot execute it".
  - `copilot-integration.md:88–89`: PRs come from "a least-privilege GitHub App", and merge uses "the human's own GitHub identity".
  - `dashboard.md` ≈`:166`: "An approval expires if the head, effective base, checks, policy, artifact, or environment changes."
- **[Doc]** I searched for rulesets, branch protection, required human review, dismiss-stale-approvals, bypass actors, CODEOWNERS and any preflight. There is no in-scope text on any of them.
- **[Ext]** Facts from GitHub's API and permissions data:
  - The merge endpoint needs `contents: write`, the same permission as pushing. A push-capable App token can therefore also merge. "Cannot merge" is not enforced by credential scope.
  - The only atomic merge precondition is the head SHA: REST `sha`, or GraphQL `expectedHeadOid`, which is optional.
  - Base movement, check state and approval state are not atomically conditionable.
  - REST `PATCH git/refs` has no expected-old-sha.
  - The App also holds `checks:write` and `statuses:write`.
- **[Ext]** Protected-branches docs: "approved by someone other than the pusher" and "dismiss stale approvals" are optional. Admins bypass unless the rule is applied to administrators. Bypass lists exist only for org-owned repos.
- **[Hyp]** A PR author can't approve their own PR (general GitHub rule, not fetched). The App must author PRs and a different human identity must review and merge.

**Failure scenario**
- A personal repo with default settings has no required review. A broker bug, an SDK built-in tool or any approval path that reaches a push-capable token merges to main. "Human approval" then existed only in the dashboard database.
- Alternatively, the operator opens PRs with their own PAT and can't approve their own PR. They disable required reviews "to make it work".

**Minimal fix**
- Add a fail-closed repository-posture preflight at project onboarding and before each PR (GOV-01). Record the observed ruleset snapshot and require:
  - at least one human review;
  - dismiss-stale-approvals;
  - required checks the App cannot write;
  - no App or admin bypass.
- If the repo can't satisfy this (a personal repo), mark it "degraded" and require merge by a separate human identity.
- The broker exposes no merge, auto-merge or base-ref update. Pass `sha`/`expectedHeadOid` on PR-scoped mutations.
- Update remote branches with `--force-with-lease=<ref>:<sha>` or `createCommitOnBranch(expectedHeadOid)`. **[Hyp]** Verify that GitHub honors the lease.
- Store the posture digest in `approvals`. The dashboard approval is evidence only. GitHub's review state is the authority.

**Test**
- With the App token, `PUT /pulls/{n}/merge` on a protected fixture repo is rejected. On an unprotected repo, the preflight blocks PR creation.
- Approve, then push: GitHub dismisses the approval and the dashboard approval expires.
- The App cannot approve its own PR.
- A check posted by the App is refused as a required check.

### F3. Medium: the cancellation and heartbeat contract can't meet its own targets

**Evidence**
- **[Doc]** `dashboard.md:230`: "signal running work within 5 seconds".
  - `architecture.md:174` acknowledges unlimited default retries, throttled or lost heartbeats, and "a timeout alone does not stop an old attempt".
  - `:180` has cancellation terminating "the named sandbox process group after a grace period".
  - I found no per-activity options anywhere in scope: no StartToClose, HeartbeatTimeout, cancellation type or retry table.
- **[Ext]** Temporal behavior:
  - Activity cancellation reaches the activity only through a heartbeat.
  - Heartbeats are throttled: about 30 s by default, 0.8× the heartbeat timeout if one is set, capped at 60 s.
  - With no heartbeat timeout, a dead worker is noticed only at StartToClose.
  - The TypeScript default `TRY_CANCEL` fails the call immediately while the activity may keep running. Compensation or retry "can overlap with an Activity that is still executing".

**Failure scenario**
- The operator cancels during a long `npm test`. The workflow moves to cleanup, or retries, while the first activity keeps writing the workspace for up to about 30 s.
- The 5 s target is missed by design.

**Minimal fix**
- Add a short table by activity class with:
  - StartToClose;
  - HeartbeatTimeout (≲6 s if Temporal alone must deliver a 5 s signal);
  - retry limits and non-retryable errors;
  - `cancellationType` (`WAIT_CANCELLATION_COMPLETED` for every mutating activity);
  - idempotency key;
  - where the fence is checked.
- Make cancel and pause independent of heartbeat cadence. The host supervisor watches a Postgres cancel flag or lease row and signals the process group.
- Add per-run command sequence numbers so duplicate or reordered signals can't act twice.

**Test**
- Cancel during a 60 s compile. The process group is signalled within 5 s as observed on the host.
- The workflow stays "cancelling" until the activity acknowledges.
- No second attempt writes before the first exits.

### F4. Medium: fencing guards local dispatch and publication, not a live runtime or session

**Evidence**
- **[Doc]** `architecture.md:176`: the fence guards "local dispatch and publication, but cannot revoke a remote request already sent".
  - `:174`: reattach is allowed "only after acquiring the session lease".
  - `copilot-integration.md:100`: the SDK treats concurrent access to a session as undefined, so ownership must be enforced by the factory.
  - Phase 5 `:191` tests "old holder cannot publish a result or start new brokered effects".
- **Not stated:**
  - the supervisor must kill the old runtime and sandbox process tree when a lease lapses;
  - the fence is compare-and-set at result and receipt publication, not only at dispatch;
  - what happens when a suspended holder resumes.

**Failure scenario [Hyp]**
- Laptop sleep or SIGSTOP pauses holder A past its lease TTL. B acquires the lease and resumes session S.
- A wakes with a pending model turn. It spends credits and sends tool callbacks into its own broker.
- If the fence was checked only at dispatch, before the pause, A's late result is published.

**Minimal fix**
- Add a rule: lease lost means the supervisor kills the runtime and sandbox process group and marks the session tainted. It is not resumed without a verified handoff.
- Check the fence by compare-and-set at every broker call and at receipt publication.
- Bind tool handlers to session, attempt and fence by closure at session creation, never from model-supplied arguments.
- Key effects by logical key plus fence. `copilot-integration.md:68` already says `(sessionId, toolCallId)` isn't an exactly-once key.
- Allow at most one in-flight model turn per session, to bound the unrevocable remote request.

**Test**
- SIGSTOP holder A past TTL, let B acquire, then SIGCONT A.
- A's runtime is killed within N seconds.
- A's late results are rejected and audited.
- No effect is duplicated, and spend is counted once.

### F5. Medium: budget reservations have no lifecycle for unknown or late charges

**Evidence**
- **[Doc]** `architecture.md:201` `budget_reservations` says only "reserved/settled envelope, policy version", with no states, TTL or unknown-hold rule.
  - `copilot-integration.md:134` and `:136` say to keep unknown usage and not replace it with zero.
  - `:142` says "Reconcile reservations when a task settles".
  - `:144` and `:146` acknowledge overshoot, a soft `maxAiCredits`, a minimum of 30 and post-call enforcement.
  - The test at `implementation-plan.md:136` covers only simultaneous admissions.
- **[Ext]** SDK `assistant.usage` events are ephemeral and not replayed. A quota refresh does not attribute a charge to the preceding call.

**Failure scenario**
- A crash mid-call settles the reservation at an observed 0. The charge posts later, and admission re-grants the envelope.
- With N parallel sessions the overshoot is about N × the single-call cost, while the dashboard shows positive "remaining".

**Minimal fix**
- Define the states `reserved → in_flight → settled | released | unknown_held`.
- A reservation with a dispatched call and no final usage becomes `unknown_held`. It stays counted until aggregate reconciliation or an explicit operator release.
- Publish a worst-case overshoot: max observed single-call cost × max concurrent sessions.
- Add one "stop admitting" flag.

**Test**
- Crash a session mid-call and deliver its usage 10 minutes late.
- The ledger never under-counts, admission shrinks while `unknown_held`, and concurrent admissions can't double-reserve.
- Phase 0 records the metering-latency distribution.

### F6. Medium: quality-gate anti-tamper is a principle, not a mechanism

**Evidence**
- **[Doc]** `architecture.md:219`: the verifier "uses factory/repository-approved check definitions. A coding agent cannot pass a gate merely by editing the test command, CI file, baseline, scanner configuration, or acceptance manifest."
  - QUAL-03 (`requirements.md:44`) is evidence-only: "Gate-tampering regression fixture".
  - `agent-skills.md:81` has `writeScope: "task-declared-paths"`.
  - SK-08 (`agent-skills.md:136`) lets agents write tests.
  - I found no definition of the protected file set and no flake, skip/xfail or test-count rules.

**Failure scenario**
- The "approved check" is `npm test` or `pytest`. What it actually runs lives in the candidate tree: package scripts, `conftest.py`, `pytest.ini`, `tox.ini`, a Makefile, jest config, snapshots, helpers, or the tests themselves.
- The agent adds a skip-all `conftest.py` or rewrites a snapshot. The verifier-owned run exits 0 and records a clean receipt.
- `writeScope` is enforceable at patch tools, not at shell writes in the workspace.

**Minimal fix**
- Enumerate a protected-path set per project pack, derived from the base revision.
- Make the post-execution diff against `writeScope` authoritative. Any out-of-scope or protected-path change fails the task or needs explicit review.
- Overlay the base revision's protected files onto the candidate when the verifier runs.
- Parse structured reports. Fail on a decreased test count or increased skip/xfail count against base. Require new tests to fail on base.
- Fix a rerun policy for flaky tests.

**Test**
- Extend the QUAL-03 fixture so a candidate adds a skip-all `conftest.py`, edits a snapshot, adds `@skip`, and rewrites the `package.json` test script.
- Each tamper fails with a specific reason.

### F7. Medium (High where PR-triggered CI can read deploy or publish secrets): GitHub Actions on factory pushes is unaddressed

**Evidence**
- **[Doc]** No in-scope doc mentions GitHub Actions, workflow files, the App's `workflows` permission, CI secrets or OIDC, or environment protection (searched).
  - Phase 4 (`:152–:153`): "typed idempotent PR creation…", "Ensure no agent can access a merge or production-deploy capability".
  - GOV-02 (`requirements.md:49`): production execution is disabled in v1.
- **[Ext]** GitHub docs:
  - PRs created or updated with an App installation token trigger `pull_request` workflows automatically, without the approval prompt that `GITHUB_TOKEN`-created PRs get.
  - `pull_request` runs against the PR merge ref, so PR-modified scripts and workflows execute.
  - The `pull_request_target` text says its base-context design prevents head code from stealing secrets.
  - From the earlier permissions check: pushing under `.github/workflows/**` needs `workflows` in addition to `contents: write`.
- **[Hyp]** Same-repo PR runs receive repo and environment secrets and OIDC by default. I couldn't confirm the fork-only withholding statement this session.

**Failure scenario**
- An issue-injected agent edits a test or build script to print CI secrets. The factory pushes the branch.
- CI runs it with the repo's secrets before any human review. Deploy-on-push jobs can also fire.
- The credential-free sandbox is bypassed by proxy. GOV-02 holds for the factory but not for the repo's CI.

**Minimal fix**
- Extend the F2 preflight with these checks:
  - the App lacks the `workflows` permission;
  - the broker denies diffs under `.github/workflows/**` and CI or deploy config unless a dedicated human-approved task covers them;
  - deploy and publish credentials live only in protected Environments, with required reviewers and branch restrictions, and are unreachable from non-default-branch jobs.
- Record the result in the project pack.
- Treat remote CI as advisory. The factory's own verifier is the gate (QUAL-01).

**Test**
- Use a fixture repo with a canary secret exposed to `pull_request` jobs and a `deploy` job on push to `factory/*`. The preflight fails closed.
- After remediation, a candidate that rewrites the test script to read the canary gets nothing and triggers no deploy.

### F8. Medium: "unattended" is untestable, and the one-machine story lacks bounds

**Evidence**
- **[Doc]** `README.md:11`: "bounded unattended work and recovery, not guaranteed uninterrupted operation".
  - `architecture.md` §11 (≈`:269`): an OS supervisor, a check on the locked Copilot credential store, and a blocked state.
  - OPS-01 (`requirements.md:51`) and the Phase 5 acceptance at `:195`.
- **[Doc]** None of the following appear in scope (I searched RPO, RTO, downtime, sleep, suspend, power, launchd, systemd, soak, email, Slack, pager):
  - acceptable downtime or data-loss bounds;
  - host sleep or power-loss behavior;
  - a single-disk-failure statement;
  - an alert delivery channel. `dashboard.md:~194–205` defines alerts, for example `:197` "Worker stale for three heartbeat intervals", but only inside the dashboard.
  - a polling baseline. "Poll/reconcile" appears only for PG notifications (`dashboard.md:136`).
- **[Doc]** Webhooks appear in the diagram (`architecture.md:37`), API and broker duties (`:89`, `:95`) and Phase 5 "webhook validation" (`:181`). The UI is loopback-only (`:273`), and no ingress or polling baseline is described.

**Failure scenario**
- The host sleeps overnight (macOS default, or a paused Docker Desktop VM). Leases expire.
- On wake the stack resumes, or blocks on a locked keychain, which the docs do document. Nobody is notified.
- GitHub webhooks to loopback were never delivered, so PR and CI state stay stale until an unspecified poll.
- No metric says how often crashes auto-recover versus block.

**Minimal fix**
- Add a paragraph that states:
  - acceptable v1 downtime;
  - RPO as the last committed checkpoint or backup;
  - RTO as an operator restart;
  - that one disk is a single point of failure, with the backup on a separate device.
- Add a sleep and wake case to OPS-01 and an install-checklist item on power management.
- State that a polling reconciler is the baseline and webhooks are optional acceleration, or specify the ingress.
- Add at least one outbound alert channel, for example email, ntfy or a Slack webhook, for auth, quota, stale-worker and pending-approval events.
- Define "unattended" as a gate: an N-hour fault-injected soak in which every run ends terminal, or explicitly blocked with an alert delivered. It must also show zero duplicated effects and report the auto-recovery rate by crash point.

**Test**
- Kill -9 each process class on a schedule for 8 hours and suspend/resume the host mid-run.
- Assert a terminal or blocked state, a delivered alert, no duplicate PR, commit or charge, and ledger reconciliation.

### F9. Medium: the runtime's inference-token scope, egress and OS identity are unspecified

**Evidence**
- **[Doc]** `copilot-integration.md:85–90` lists four separate identities. `:83` puts credentials in an OS keychain or secret store. `:160` says "An empty custom tools array is not proof that built-in tools disappeared". `:162` says the trusted runtime has "no source checkout mount, Docker socket, shell access to secrets, or production credential". `architecture.md:62` describes only what sandboxes can't reach.
- **Not stated:**
  - the scope of the token the runtime holds, which should be inference-only with no repo or merge scope;
  - the runtime's outbound egress;
  - its OS user and filesystem view.
- **[Ext]** The SDK token-provider path has constraints (`expiresIn` over 3600 s, refresh only before credential-consuming operations, no ambient fallback, classic `ghp_` PATs unsupported). So which token types the runtime accepts is itself a Phase 0 fact.

**Failure scenario [Hyp]**
- The runtime authenticates with the operator's broad GitHub token and runs as the operator's login user.
- A prompt-injected session invokes a built-in or default-enabled tool that reaches the GitHub API or a shell.
- The human-identity merge capability (identity #3) is then reachable from inside the "trusted" process, bypassing the broker.

**Minimal fix**
- Have ISO-01 require:
  - an inference-only credential, with its scopes recorded;
  - a dedicated unprivileged OS user or container for the runtime, with no home or keychain beyond that credential;
  - an egress allowlist of Copilot and GitHub endpoints only, denying RFC1918, link-local and metadata addresses, host loopback and the Docker socket.
- Keep built-ins denied by the permission handler and also unreachable by OS controls.

**Test**
- From the runtime's context, with its real token:
  - `GET /repos/{o}/{r}` and `PUT …/merge` return 403 or 404;
  - `curl` to an arbitrary host and to host loopback fails;
  - `cat ~/.ssh/*` fails.

### F10. Low: the SSE client contract is unspecified, and a 410 may be unreadable

**Evidence**
- **[Doc]** `dashboard.md:146`: "Expired cursor: explicit `410` with snapshot-refresh instructions". `:147` says "Reconnect: exponential backoff". `:140` takes a cursor or `Last-Event-ID`, and `:164` uses cookie sessions. The client mechanism is never named.
- **[Ext]** WHATWG HTML Standard (Server-sent events):
  - A non-200 response or the wrong Content-Type "fails the connection". `readyState` becomes CLOSED, a generic `error` event fires, no status is exposed, and there is no automatic reconnect.
  - Native EventSource can't set request headers, and its retry delay is the server's `retry:`.

**Failure scenario**
- The laptop sleeps past retention. A native EventSource reconnects with a stale id and gets the 410.
- The connection is permanently closed and the UI sits "reconnecting" or shows a generic error.
- After credential revocation, the auto-reconnect hits 401/403 and dies silently.

**Minimal fix**
- Specify the client state machine. On `error` with CLOSED, fetch the snapshot and watermark with a normal request, then open a new stream at the watermark.
- Alternatively, return 200 with an in-band `reset` event, or use a fetch-based stream where the 410 is readable and `Last-Event-ID` is manual.
- Fold it into the existing Phase 1 "cursor-expiry cases" acceptance.
- **[Hyp]** The Fleet overview (`dashboard.md:21`) may open one stream per project and hit the browser's roughly six-connection HTTP/1.1 cap. Use HTTP/2 or an aggregate stream.

**Test**
- In a browser test, expire the cursor and revoke the session mid-stream.
- Assert a snapshot resync without duplicates and a visible re-auth state.

### F11. Low: documentation consistency

- **[Doc]** `copilot-integration.md:55` is headed "Verified current API surfaces", but `:77` says "not tested locally". `requirements.md:3` reserves "Verified" for "a particular candidate revision and explicit check results". Rename the heading to "Documented (not yet verified locally)".
- **[Doc]** The `implementation-plan.md` §2 table still prints per-phase numbers, for example Phase 5 "5-8 engineer-days" (`:22`). It sits beside a Phase 5 that now owns 11 requirements (`:170`). The `:26` caveat is honest, but numbers get quoted. Replace them with "TBD after spike" and keep the re-estimate triggers.
- **[Doc]** `requirements.md:7` and `architecture.md:277` defer multi-user. OPS-03 says "project-authorized" but not "only the entitled owner". State that v1 accepts only the entitled owner as an authenticated principal, even for remote access. **[Hyp]** Seat terms not verified.

## 3. Phase 0 spike: additions and open proofs

`copilot-integration.md` §7 lists 11 steps (`:170–:180`). Add or sharpen these. Each needs an observed result, not a doc read.

1. **Hard-kill (SIGKILL) matrix:**
   - Kill after tool start, after tool result but before SDK acknowledgement, and before the first message (the SDK saves session state only after the first message).
   - Then `resumeSession`, and record the exact transcript and pending-tool state.
2. **Fail-closed permission handler** for unknown or newly added permission kinds, so an SDK upgrade can't silently grant.
3. **Default-enabled tools and MCP:**
   - Enumerate what is enabled by default with the operator's token present. Include any GitHub-capable tool.
   - Prove each is denied by the permission handler and unreachable by OS controls.
4. **Token facts** (F9):
   - Record which token types and scopes the runtime accepts, and the narrowest that works.
   - Test token-provider refresh across idle and sleep.
5. **Credential availability after an unattended reboot or sleep** on macOS and Linux (locked keychain, no login session, secret service).
6. **Temporal and PG on the target host:**
   - Measure real cancel and heartbeat latency with a spawned runtime.
   - Demonstrate `TRY_CANCEL` overlap, and confirm the F3 options table delivers a 5 s signal.
7. **SDK session storage under a concurrent snapshot:** compare a copy taken mid-turn with a quiesced copy, and check restore validity.
8. **Metering:** record `maxAiCredits` behavior, usage-event latency and shape, loss of `assistant.usage`, and the worst-case single-call overshoot.
9. **Egress allowlisting under rootless Docker and Docker Desktop**, including host-loopback reachability from containers.
10. **Entitlement:** confirm permitted automated use under the Copilot terms, which the stop/go gate at `implementation-plan.md:55` already names.
11. **GitHub posture** (F2 and F7):
    - The App authors PRs and a separate human approves.
    - Rulesets block an App-token merge.
    - Bypass settings behave as expected.
    - `--force-with-lease` is honored.
    - App-pushed branches trigger Actions, and show which secrets they can read.

## 4. What already works well

- **Calibrated honesty:**
  - The README caveat, "not tested locally", the Phase 0 go/no-go with "do not build a proxy or bypass the restriction", and the estimate caveat at `:26`.
  - The honest overshoot treatment (`copilot-integration.md:144`) and the refusal to promise a hard spend cap.
- **Effect discipline:**
  - Ledger plus reconcile-before-retry.
  - "never infer completion from a lost heartbeat" (`architecture.md:128`).
  - "Exactly-once effects are not guaranteed…" (`:170`).
  - "A marker or empty search result alone is not a uniqueness guarantee; ambiguity blocks" (`:164`).
  - "Unknown non-idempotent effects block automatic retry" (`:176`).
- **Restore story** (added mid-review):
  - New installation incarnation after restore (`:176`, `:203`).
  - OPS-02 reconcile-before-dispatch.
  - RUN-11 pinning of recovery state.
  - Honest "append-only to application roles, not tamper-proof against administrators".
- **Dashboard sequencing** (`dashboard.md:130–:148`):
  - A stream-head row lock gives commit-order sequence numbers.
  - A bare `BIGSERIAL` is rejected, with the reasoning stated.
  - Snapshots are replayed from a projection watermark.
  - Access is rechecked on reconnect.
  - PG NOTIFY is only a wake-up hint.
- **Credential separation:** merge and deploy are removed from the factory's capability set. The "Shell bypass of a tool-name blocklist" row relies on isolation, not blocklists.
- **SDK-specific cautions match the pinned docs:**
  - `(sessionId, toolCallId)` is not an exactly-once key (`:68`).
  - `allowTranscriptRecovery: false` and `continuePendingWork: false`.
  - `sessionFs` isolation.
  - An empty tools array does not prove built-ins are gone (`:160`).
  - Session locking is undefined (`:100`).
  - Unknown usage is not zero (`:136`).
- **Temporal hygiene:**
  - Network calls live in activities, never in workflow code (`:174`).
  - Continue-As-New is covered by RUN-10.
  - The test strategy includes replay and versioning.
- **Traceability:** 41 requirements, each with one owning phase and fault-injection evidence. The docs also say plainly that a worktree "is not a security sandbox" and that a rootless container is not a guarantee against malicious tenants.

## 5. What I cannot verify

- **Real SDK behavior.** I read the docs at the pinned commit and executed nothing. This covers kill and resume, built-in and MCP defaults, token scopes, metering latency and `maxAiCredits` accuracy.
- **GitHub behavior I did not fetch:**
  - the PR self-approval rule;
  - ruleset bypass semantics for Apps;
  - server-side `--force-with-lease` enforcement;
  - whether same-repo PR runs get secrets.
- **Temporal at your deployed version.** Its semantics were read from the docs, not run.
- **Platform behavior:** macOS sleep and keychain, and Docker Desktop VM networking.
- **`autonomous-operation.md`:** the checkpoint protocol and recovery procedure. F3 and F4 may be partly closed there.
- **Effort feasibility.** No estimate basis exists, and the doc now says so.
- **The docs are a moving target.** Re-check anything marked "≈" against the current files.
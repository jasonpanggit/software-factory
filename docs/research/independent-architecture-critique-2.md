# Independent review 2 — software-factory design (GPT-6.2 Sol)

## Verdict

The design is ready for a bounded Phase 0 spike on disposable repositories and synthetic data. It is not yet a sufficient contract for unattended PR delivery. The most consequential gaps are what repository data may enter Copilot, what makes a test verdict independent of candidate code, and what GitHub must enforce when the base advances after verification.

I read the nine primary documents: README, architecture, autonomous operation, Copilot integration, dashboard, agent skills, requirements, implementation plan, and GitHub landscape. I did not read the previous review reports or modify the workspace. This was a design review and targeted check of public primary sources, not a live SDK, billing, CI, or recovery test. I did not rerun the ten-project landscape survey.

## Blocking issues

### 1. Repository access is not permission to send repository data to Copilot

**Classification:** Real design defect.

**Evidence:** The Copilot integration separates credentials and limits tools, but brokered reads, command output, and artifacts lack an explicit model-disclosure policy. A file can be legitimate input to a local build yet forbidden in a hosted prompt. Redacting it before dashboard storage is too late. GitHub's [content-exclusion documentation](https://docs.github.com/en/copilot/concepts/security-governance-and-network-settings/content-exclusion) warns about indirect access; it does not establish protection for custom factory tools.

**Failure scenario:** A synthetic restricted marker in a build input is printed by a test command; the agent receives that output or a recovery summary and transmits it through hosted inference.

**Minimal correction:** Admit only repositories whose model-visible workspace is approved for hosted inference. If excluded data is needed locally, keep it out of the agent workspace and return only structured verdicts from that execution path. Apply the same rule to issues, diffs, logs, artifacts, and recovery handoffs.

**Test:** Put a synthetic restricted marker in a build input and make it appear in command output. Assert that neither direct reads nor output, artifact, or handoff paths put the marker in the captured model-bound payload.

### 2. A pinned harness is not necessarily an independent verdict

**Classification:** Real design defect.

**Evidence:** The architecture's independent-verification section and QUAL-03 pin tests and runners and check report identities and counts. They do not specify what happens when candidate code runs inside the process that owns the assertions or emits the report. An unchanged, read-only harness can still report incomplete checks as success; hashing that report only preserves the result.

**Failure scenario:** A candidate exits early during verification. The process exits successfully or emits a passing-looking report without trusted evidence that all required assertions ran, yet the factory declares PR-ready.

**Minimal correction:** Require decisive acceptance checks for the first certified pack to keep assertions and verdict generation outside the candidate process. Treat same-process tests as supplemental unless the pack demonstrates an equivalent boundary. Tie the receipt to the exact candidate and harness and require explicit completion of every required check.

**Test:** Run a fixture whose candidate exits early during verification. A clean process exit or passing-looking report without trusted evidence of the required assertions must not produce `PR ready`.

### 3. The base-revision rule is not enforced at the human merge boundary

**Classification:** Real design defect.

**Evidence:** The architecture says to reverify if the base advances, but admission does not explicitly require GitHub to enforce verification of the resulting merge tree. A nonconflicting base change can leave the PR head, merge base, and diff unchanged while changing integrated behavior. With loose required checks, a human can merge before the next poll using green evidence for the old combination. GitHub distinguishes [loose and strict checks](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches); a [merge queue](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue) instead requires checks on the merge group.

**Minimal correction:** For the first supported GitHub configuration, require strict up-to-date protection and a non-bypassable required check bound to the verified head and base. Treat merge queues as unsupported until the verifier can check the actual merge-group tree. Keep historical `PR ready` separate from current evidence freshness.

**Test:** After approval, land a nonconflicting base change that makes an acceptance check fail only in combination. Without waiting for a factory poll, GitHub must reject the merge until fresh required checks pass.

## Non-blocking issues for the spike

### 4. Continue-As-New bounds history, not copied state

**Classification:** Real design defect.

**Evidence:** The design carries command deduplication state forward and retains command identities for the project lifetime, but does not say how rollover payloads stay bounded. A per-command set can eventually make rollover fail even with a small current history. Temporal documents [handler draining](https://docs.temporal.io/develop/typescript/workflows/continue-as-new) and [separate payload limits](https://docs.temporal.io/troubleshooting/blob-size-limit-error).

**Minimal correction:** Keep full deduplication in PostgreSQL; carry a contiguous applied-command watermark, bounded pending state, and immutable references. Specify how out-of-order commands are held or reconciled and cap serialized payloads.

**Test:** Force repeated rollovers with duplicate and reordered commands and a small payload budget. Each accepted command must have one logical outcome, and carried state must not grow with lifetime command count.

### 5. Cursor expiry is defined at reconnect, not during replay

**Classification:** Real design defect.

**Evidence:** The dashboard uses a commit-ordered ledger and projection watermark, but retention can advance after cursor validation while a client paginates or already has a `200` stream. If the next read simply returns the first surviving row, the client can silently miss a critical transition; the server can no longer return `410` on that response.

**Minimal correction:** Coordinate pruning with projector progress and check replay continuity on each batch. If retention overtakes an open stream, explicitly reset it and require snapshot-plus-watermark recovery.

**Test:** Prune an event after the first page while a client is connected and the projector is lagging. The client must reset or obtain all required rows; it must never accept a sequence jump as complete history.

### 6. Phase 0 can pass without proving a useful inner loop

**Classification:** Residual risk.

**Evidence:** The implementation plan requires a real task and one mediated tool, then proceeds to infrastructure. That establishes connectivity and a narrow permission boundary, not that the restricted runtime can finish even one representative change.

**Minimal correction:** Add one disposable TypeScript issue with a prewritten failing acceptance check. Require the model to discover, patch, and pass it using only the intended mediated tools and approved budget. Interrupt after a published mutation: safe blocking is a safety pass, but report it separately from successful continuation or fresh-session handoff.

**Test:** The clean run reaches a verified local candidate; the interrupted run either reaches the same acceptance outcome without duplicate mutation or records a specific, actionable blocker.

## Strengths and evidence limits

- Durability claims are appropriately narrow: the design distinguishes orchestration history, committed receipts, workspace bytes, and conversation history. It recognizes that leases cannot revoke in-flight remote requests, that restores can lose intents, and that ambiguity is not permission to retry.
- The authority model is sound in direction: human merge and production execution remain external. Repository writes are treated as possible CI execution, not harmless publication. GitHub's [workflow-triggering](https://docs.github.com/actions/using-workflows/triggering-a-workflow) and [`pull_request_target` security](https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target) docs corroborate that risk.
- Copilot and dashboard claims mostly track the sources. The pinned SDK [README](https://github.com/microsoft/copilot-sdk/blob/d6df9a8f5298a740075c5dc8980512dccf7bf259/README.md) documents the package transition and spawned transport; its [streaming guide](https://github.com/microsoft/copilot-sdk/blob/d6df9a8f5298a740075c5dc8980512dccf7bf259/docs/features/streaming-events.md) confirms startup and ephemeral-event gaps. Its [session limits](https://github.com/microsoft/copilot-sdk/blob/d6df9a8f5298a740075c5dc8980512dccf7bf259/docs/features/session-limits.md) document a 30-credit minimum and post-call enforcement, not a hard spend cap. The landscape appropriately separates source inspection from demonstrated capability.
- Future validation, not additional defects: actual account entitlement and permitted unattended use; model availability, billing cohort, and usage attribution; restart authentication; denial of unmediated tools on the pinned runtime; GitHub rules and connected automation on each real target; and power-loss durability, restore time, and pilot quality. The documents identify these as unproven. Public documentation cannot substitute for live probes.

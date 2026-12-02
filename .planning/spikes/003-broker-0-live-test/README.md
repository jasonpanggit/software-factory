---
spike: 003
idea: agentic-software-factory
name: broker-0-live-test
type: standard
validates: "Given one synthetic Copilot test run, when Pi OAuth and a model turn pass through Broker-0, then every dispatched request is durably admitted, policy writes are denied, and no more than one bounded inference is sent"
verdict: PARTIAL
related: [001, 002]
tags: [pi, copilot, broker, bounded-test, isolation]
---

# Spike 003: Broker-0 and bounded live probe

## What this validates

Broker-0 is a disposable guard for offline tests and one tightly bounded feasibility attempt. It is not factory product code. Its SQLite ledger reserves each upstream request before dispatch, caps the total at 20 requests and one physical inference, caps each run at ten minutes, stops permanently when explicitly stopped or at its deadline, and retains uncertain attempts rather than refunding them. Each run configures exactly one inference route from the fixed protocol set: OpenAI Completions, OpenAI Responses, or Anthropic Messages. The Copilot model host is pinned from the token response; Anthropic Messages additionally requires the exact SDK `?beta=true` query.

The only allowed inference body is one user message containing the configured synthetic prompt, the protocol-specific catalog-confirmed model, streaming, and a bounded output cap. Responses requires exactly `model`, one `input_text` user item, `max_output_tokens` between 16 and 128, `stream: true`, and `store: false`; duplicate/non-canonical JSON and all other fields are denied. The Responses probe is fixed to `gpt-5.6-sol`, and the fresh catalog must report it as picker-enabled, policy-enabled, chat-capable and advertising `/responses`. OpenAI Completions and Anthropic Messages retain their protocol-specific allowlists. The broker denies model-policy endpoints and enforces catalog eligibility before selection. Bodies, headers, query strings, and credentials are excluded from the ledger.

## Run

```sh
node --experimental-sqlite --test .planning/spikes/003-broker-0-live-test/broker.test.mjs
PI_BROKER_INTEGRATION=1 sh .planning/spikes/002-pi-model-adapters/run.sh
```

Or run both commands with:

```sh
sh .planning/spikes/003-broker-0-live-test/run.sh
```

The integration command needs the spike-002 npm dependencies and downloads pinned Pi source at commit `c61040c273f36951e1df3fdd4338d6fc41239427` into a temporary directory. It adds a synthetic model catalog and removes the source tree on exit. All provider responses use a fake transport; no Copilot login, inference, account-policy change, or credential collection occurs.

The macOS-only live runner is separate from the offline suite:

```sh
sh .planning/spikes/003-broker-0-live-test/run-live-probe.sh --preflight-only
sh .planning/spikes/003-broker-0-live-test/run-live-probe.sh --self-test-only
sh .planning/spikes/003-broker-0-live-test/run-live-probe.sh --catalog-only
sh .planning/spikes/003-broker-0-live-test/run-live-probe.sh
```

Catalog-only mode authenticates and displays sanitized model IDs, picker and policy states, and recognized supported endpoints without selecting a model or dispatching inference. The normal mode is restricted to `gpt-5.6-sol` via `/responses` and requires the current catalog to confirm picker-enabled, policy-enabled, chat capability and the endpoint before it can send one synthetic inference. Use it only with explicit approval. Inference HTTP errors are reduced to status plus allowlisted error identifiers and fixed message-pattern signals; raw error bodies are not printed or persisted. Its sandbox preflight denies direct IPv4/IPv6 TCP and permits the exact Broker-0 Unix socket; this is a bounded host-specific check, not production isolation proof. The runner pauses OAuth polling until the operator types `authorized` in the visible terminal after GitHub confirms the device page.

## Results

**Verdict: PARTIAL.** Twenty-four broker tests and 25 pinned-Pi/adapter tests pass. The latter run includes the 20 existing adapter tests and five integration cases:

- Actual pinned Pi OAuth source attempted to enable an unconfigured model; Broker-0 denied the policy request before fake transport. Pi still listed the model in `availableModelIds`, while the broker correctly refused selection because the account catalog did not show it as enabled.
- Actual pinned Pi OAuth and the OpenAI Completions adapter used the broker against synthetic responses. The enabled-only selection succeeded, the output-token limit was fixed at 32, exactly one physical inference reached fake transport, and the ledger's attempt count matched every dispatched request.
- A synthetic Broker-0 route test admits a manually bound MAI-labeled Completions request when the catalog advertises it. This is not Pi-native model selection; Pi's pinned provider maps `mai-*` models to Responses, while the earlier live MAI request used Chat Completions.
- The pinned Pi Responses adapter generated an exact bounded request for `gpt-5.6-sol`; Broker-0 accepted one synthetic response and rejected a second inference. The fixture uses Pi's Copilot model metadata and asserts its static identity headers plus the adapter's dynamic headers.
- Actual pinned Pi OAuth and the Anthropic Messages adapter used the broker against synthetic responses. The enabled-only Claude selection succeeded, the request stayed within the exact synthetic prompt and 32-token cap, the `?beta=true` route was admitted, and exactly one physical inference reached fake transport.
- Offline tests verified that stopping, caller cancellation and expiry prevent subsequent admissions; altered route/limit configuration is refused; ledger write failures block dispatch; and uncertain requests consume their reservation.

The implementation fails closed against its mock transport; this does not prove complete OS-level isolation or that all real Pi traffic is intercepted. A mistakenly nested offline test briefly sent a synthetic device-code poll to GitHub; no credentials or inference were sent. The test was moved out of its parent and now denies unmocked global fetches. The live worker's bounded preflight denied direct IPv4 and IPv6 TCP requests with `EPERM` and reached the exact local broker socket. It does not establish protection against every host-service/XPC path or production isolation. Neither the accepted pinned client identity nor these tests establish that Pi's internal route is authorized for this account.

## Readiness decision

**One bounded live model call passed; unattended operation remains blocked.** The first bounded run reached GitHub's device-code flow and exhausted the 20-request ceiling while polling. A resumed run passed the macOS preflight and operator-confirmation gate: OAuth, Copilot token exchange, and catalog returned HTTP 200. It selected `claude-haiku-4.5` for the OpenAI Completions adapter; that single inference request returned HTTP 400 (`stopReason: error`, no output). The broker did not retry. The response body was not retained, so the cause is unknown; protocol mismatch is a risk, not a confirmed diagnosis. A subsequent run applied a GPT-4.1/4o compatibility guard, completed device authorization and catalog lookup (46 models), but found no already-enabled compatible model and sent no inference. A separate attempt was interrupted before a device-code event; request status at cancellation is unknown, but no inference occurred. After the user selected the Anthropic Messages route, a fresh authorized run made two OAuth requests, one token request, and one catalog request (all HTTP 200), then sent exactly one `claude-haiku-4.5` inference to `/v1/messages?beta=true`; it returned HTTP 400 with no output and no retry. Its response body was not retained, so the cause is unknown. Those two inferences both returned HTTP 400. No policy-write request was dispatched. Tokens and response bodies were not logged or persisted. These live endpoint responses do not establish authorization or entitlement for future use. Complete process/OS egress isolation and real transport coverage remain unproven.

Two later catalog-only reads sent no inference. The endpoint-aware read reported `mai-code-2-flash` as picker-enabled, policy-enabled, chat-capable and supporting `/chat/completions`. A catalog-guided run displayed a device code but was stopped after the user could not authorize it, before token polling, catalog selection or inference. Its final ledger summary was not emitted, so its exact request count is unknown. With a fresh device code, a user-approved retry completed OAuth, token exchange and a fresh catalog read (all HTTP 200), then sent exactly one `mai-code-2-flash` Chat Completions inference; it returned HTTP 400, with no output or retry. The error body was not retained, so the cause is unknown. No policy-write request was dispatched.

The user then requested a bounded test of `gpt-5.6-sol`. Its Responses run required a fresh device authorization: the first displayed code expired before authorization and that run stopped after one successful OAuth request with no inference. On retry, OAuth, token exchange and fresh catalog requests returned HTTP 200, the current catalog confirmed the model and endpoint, and exactly one `/responses` inference returned HTTP 400. The provider body was not JSON; only the safe diagnostic `format: non_json` was emitted, and no raw response body was retained. No retry or policy write occurred. A post-run fidelity audit found that the live worker hand-built a reduced model object and omitted Pi's four static Copilot identity headers. The route and bounded body matched the Responses adapter, but that live request did not fully match Pi's pinned provider configuration, so its HTTP 400 cannot diagnose the correctly configured native call.

After the user approved one corrected retry, fresh device authorization, token exchange and current catalog lookup succeeded. The pinned Pi Responses adapter, with the expected Copilot model headers, sent one bounded `gpt-5.6-sol` inference through Broker-0. GitHub returned HTTP 200 and the response exactly matched the synthetic prompt. The run made five upstream requests in total, sent no policy writes, and did not retry. This confirms one text-only model call, not the cause of the earlier 400, permission for future use, tool-call fidelity, complete isolation, or safe autonomous operation. A synthetic-only development slice may be proposed separately; the user's prior product-build hold remains until explicit approval.

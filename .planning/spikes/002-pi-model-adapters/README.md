---
spike: 002
idea: agentic-software-factory
name: pi-model-adapters
type: standard
validates: "Given Pi's pinned model adapters and synthetic transport, when inference attempts are retried or rejected, then pre-dispatch admission, protocol handling and usage limitations are observable"
verdict: PARTIAL
related: [001]
tags: [pi, copilot, protocols, broker]
---

# Spike 002: Pi Model Adapters

## Question and approach

Exercise actual pinned Pi adapter and authentication code against synthetic responses, without Copilot credentials, live inference, policy changes or a production broker. The fake fetch is an instrumented fixture, not an isolation boundary. See [spike 001](../001-pi-transport-boundary/README.md) for the separate OAuth transport and policy-write finding.

The source is Pi [`c61040c273f36951e1df3fdd4338d6fc41239427`](https://github.com/earendil-works/pi/tree/c61040c273f36951e1df3fdd4338d6fc41239427). The runner fetches that public source archive into a temporary directory, links its own `schema` and `telemetry` packages, executes the AI source directly with Node source conditions, and deletes the temporary directory on exit. Node 22.23.2 was used. Exact SDK versions and transitive integrity hashes are recorded in the isolated lockfile; its resolved URLs refer to the configured registry. The Pi npm packages were unavailable in that registry, so this is not a test of a published Pi package.

## Run

```sh
npm ci --ignore-scripts --no-audit --no-fund --prefix .planning/spikes/002-pi-model-adapters
sh .planning/spikes/002-pi-model-adapters/run.sh
```

The install is for this spike only. The runner needs network access to download the public source archive; its tests use synthetic credentials, `.invalid` model URLs and injected responses. A rejecting global `fetch` guards against unexpected global-fetch use in this process, but is not an OS-level network restriction.

The Broker-0 integration tests can be added to that run with:

```sh
PI_BROKER_INTEGRATION=1 sh .planning/spikes/002-pi-model-adapters/run.sh
```

This adds the two pinned-Pi OAuth/Completions integration tests from [spike 003](../003-broker-0-live-test/README.md).

## Results

**Verdict: PARTIAL.** Twenty tests passed with constructed model records:

- OpenAI Chat Completions, OpenAI Responses and Anthropic Messages each made two synthetic transport attempts after one 429 response, with an admission check immediately before each. In those retry fixtures `onPayload` ran once, so it alone cannot admit each physical request.
- Denied admission and a pre-aborted request produced no synthetic dispatch in each adapter, with retries disabled in those cases.
- Each adapter parsed one fragmented streamed tool call and included its ID and synthetic tool-result content in the following serialized turn. This checks a small fixture, not full protocol fidelity or actual harness interoperability.
- Both OpenAI adapter fixtures produced zero-valued result usage when no usage was returned; a broker must track whether provider usage was actually reported and treat absence as unknown.
- Anthropic's `strict: prefer` tool fallback made a second admitted request with `maxRetries: 0`, downgrading the tool after a synthetic 400 grammar-limit rejection. With `strict: require`, the same rejection caused no fallback in the fixture. Disabling ordinary retries alone is therefore insufficient to guarantee one upstream attempt.
- With message-thread support explicitly enabled on a synthetic model, a rejected Anthropic continuation caused a second request despite `maxRetries: 0`; `onPayload` ran once for that logical turn. In the corresponding fixture, `disableContinuation: true` omitted the thread and did not resend after the synthetic rejection. This does not establish that the real Copilot model catalog enables message threads or prove all continuation paths.
- Pi's in-memory credential store serialized eight concurrent expired-credential resolutions into one refresh in one process. A failing refresh propagated an error without using the synthetic ambient fallback. This does not establish secure storage, account binding, rotation/revocation safety or cross-process locking.

## Boundaries and next proof

No live Copilot authorization, account-specific model discovery, endpoint, billing, network isolation, secure credential storage, complete model-catalog coverage, or production broker was tested. Provider retry, strict-tool fallback and thread-continuation examples do not enumerate all physical request paths; interrupted streams, malformed arguments, overrides and other auxiliary calls remain untested. The fixtures do not implement durable request limiting, disclosure checks or identity binding. A real integration must independently compare all physical traffic with admissions, prove credentials and transport isolation, and either disable or mediate each resend path.

The separate user-selected Hermes integration and product-agent harness remain unproven. The direct Pi route remains blocked pending the documented editor-identity and authorization decision and all applicable readiness gates.

---
spike: 001
idea: agentic-software-factory
name: pi-transport-boundary
type: standard
validates: "Given Pi's pinned Copilot provider, when model calls and OAuth policy writes are inspected, then the broker can mediate each physical model attempt without an unmediated account mutation"
verdict: PARTIAL
related: []
tags: [pi, copilot, broker, transport]
---

# Spike 001: Pi Transport Boundary

## What This Validates

Given Pi's pinned Copilot provider, when model calls and OAuth policy writes are inspected, then the broker can mediate each physical model attempt without an unmediated account mutation.

## Research

Reviewed Pi at [`c61040c273f36951e1df3fdd4338d6fc41239427`](https://github.com/earendil-works/pi/tree/c61040c273f36951e1df3fdd4338d6fc41239427). No external dependency documentation was needed for this source-level transport-boundary question.

| Approach | Pros | Cons | Status |
|----------|------|------|--------|
| Pi OpenAI adapter's injected `fetch` | Lets the trusted broker gate model HTTP calls without changing API payload construction | Does not cover the separate OAuth/login code path | Present in pinned OpenAI Completions and Responses adapters |
| Process-wide `globalThis.fetch` wrapper or OS-level egress proxy | Could cover calls made through global `fetch`, including OAuth | Requires a separately proven isolation boundary; does not establish that all future transports are covered | Not implemented or tested against Pi |
| Factory-owned Pi fork with explicit transport and policy controls | Makes auth and inference transport seams explicit and can remove automatic policy writes | Maintains a fork and requires compatibility work | Candidate remediation; not tested |

**Chosen approach:** Test broker gate behavior using synthetic requests only, then compare the evidence against the pinned Pi source. Do not execute provider login or network requests.

Source observations:

- [`openai-completions.ts`](https://github.com/earendil-works/pi/blob/c61040c273f36951e1df3fdd4338d6fc41239427/packages/ai/src/api/openai-completions.ts) passes `options?.fetch` into its OpenAI client and calls the client from inside `retryProviderRequest`.
- [`openai-responses.ts`](https://github.com/earendil-works/pi/blob/c61040c273f36951e1df3fdd4338d6fc41239427/packages/ai/src/api/openai-responses.ts) likewise passes `options?.fetch` to the SDK client and wraps requests in `retryProviderRequest`.
- [`github-copilot.ts`](https://github.com/earendil-works/pi/blob/c61040c273f36951e1df3fdd4338d6fc41239427/packages/ai/src/providers/github-copilot.ts) registers multiple API families, so this finding does not prove complete coverage of every model path.
- [`github-copilot.ts` OAuth implementation](https://github.com/earendil-works/pi/blob/c61040c273f36951e1df3fdd4338d6fc41239427/packages/ai/src/auth/oauth/github-copilot.ts) calls global `fetch` for OAuth and catalog operations. During login it finds unconfigured models and automatically POSTs `{ state: "enabled" }` to each model's `/policy` endpoint. That path is not routed through the inference adapter's injected `options.fetch`.
- The OAuth source sets VS Code/editor-identifying headers. The operator subsequently approved preserving this pinned Pi identity for evaluation; the spike does not alter it. That decision does not establish applicable authorization for the route.

## How to Run

```sh
node --test .planning/spikes/001-pi-transport-boundary/transport-boundary.test.mjs
sh .planning/spikes/001-pi-transport-boundary/run-pinned-pi-source-tests.sh
```

The first test uses only in-memory `Request`/`Response` objects and a fake transport. The second downloads selected Pi source files from the pinned public GitHub commit to a temporary directory, supplies a synthetic model catalog, and executes the actual OAuth and retry-helper source with a mocked global `fetch`. It makes no Copilot requests, uses no credentials, installs no package, and cleans up the temporary source after the test.

## What to Expect

Two passing synthetic broker tests plus five tests against the pinned Pi source: OAuth login attempts the policy-enable POST; an admission gate records every OAuth/model-catalog HTTP attempt and denies the policy POST before fake transport; cancellation prevents later OAuth requests; and the retry helper invokes each retry attempt and stops on cancellation.

## Investigation Trail

1. Reused the pinned Pi source evidence from the prior design review; did not repeat authentication or Copilot access.
2. Compared the OpenAI API adapter's injected fetch with the OAuth implementation's global fetch.
3. Implemented an offline broker-fetch guard and exercised retry accounting and policy-write rejection using a fake transport.
4. Executed the pinned Pi OAuth and retry-helper source using synthetic fixtures. Confirmed the login policy write and confirmed a process-level fetch guard can block it in this fixture.
5. Kept the result partial because a mocked process-level fetch guard is not an OS-level egress boundary, the three model API adapters were not runtime-tested, and no account-specific authorization or entitlement was established.

## Results

**Verdict: PARTIAL.** The pinned Pi OAuth code was executed without credentials or Copilot network access. With a synthetic model catalog containing one unconfigured model, login attempted a POST to `/models/synthetic-model/policy` with `{ "state": "enabled" }`. The fake broker recorded an admission decision for each HTTP attempt, blocked the policy write before transport, and allowed the other fixture requests. Cancellation stopped the flow before token polling. The pinned retry helper invoked the request closure twice for one synthetic retry and did not issue another attempt after cancellation. A per-provider injected fetch alone therefore cannot satisfy the no-policy-mutation guarantee.

When the policy POST was denied, Pi still returned the synthetic picker-enabled model in `availableModelIds`. That list is therefore not evidence that policy enablement succeeded.

This spike did not test the three model API adapters. A [separate follow-up](../002-pi-model-adapters/README.md) exercises them with synthetic transports, but complete protocol fidelity, real global-fetch interception coverage, and an OS-level egress boundary remain untested. No live authentication, inference, or account mutation occurred. No Pi package was installed. This is not authorization or terms-of-service evidence and does not prove the model route works for the user's account.

**Build signal:** Keep the direct Pi route blocked. Before considering it, require a design that (1) prevents policy writes by construction, (2) mediates OAuth refresh/catalog traffic as well as model traffic, (3) proves every physical attempt including retries is admitted, and (4) establishes applicable authorization for the pinned client identity and internal endpoints. The operator approved preserving Pi's existing identity for evaluation; do not alter it or infer permission from that decision. A source change/fork or a separately proven process/OS egress control may be needed. Do not treat this synthetic fetch wrapper as a security boundary.

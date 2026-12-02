# Copilot authorization and parallel capacity research

> **Historical route research:** LiteLLM has since been removed from the factory design. The source observations and offline analyzer remain useful, but the routing recommendation below does not override the [current model contract](../model-runtime.md); account-wide limits still require separate evidence.

Research checked 2026-12-01. This is documentation research, not a live account, integration, billing or load test.

## Bottom line

GitHub documents parallel sessions for its own Copilot SDK, and LiteLLM documents a Copilot provider with per-user and organization-App authentication. Neither establishes that this user's subscription authorizes Hermes -> LiteLLM as a model-only automated client, nor how many simultaneous upstream requests this particular account and model can sustain. **Parallel development is a design capability, not a verified entitlement.** Do not assume a numeric GitHub concurrency limit from examples or third-party claims.

## Authorization evidence

| Route | What the sources establish | What remains unproven for this factory |
|---|---|---|
| GitHub Copilot SDK with user authentication | GitHub documents signed-in user and OAuth/GitHub App user-token authentication for SDK applications with a subscription. | This is an SDK-managed agent runtime, not a documented raw model-only API for Hermes. Switching harness needs the user's separate decision. |
| LiteLLM per-user OAuth | LiteLLM documents its own per-user connection and gateway model aliases. | LiteLLM's documentation and successful login do not establish GitHub support or permission for the specific automated Hermes/model-turn route, client identity, subscription terms or account. Confirm with GitHub for the exact route before use. |
| GitHub App installation | GitHub documents `Copilot Requests` read-only permission and an enabled organization for SDK server-to-server requests; usage is billed to that organization. LiteLLM documents an App provider configuration. | The GitHub SDK documentation does not itself endorse the LiteLLM model-turn path. Organization eligibility, policy, route support, billing authority and explicit operator approval are separate prerequisites; this is not personal-subscription quota. |
| GitHub third-party coding agents | GitHub documents specific Claude and Codex integrations in public preview, powered by Copilot under their stated conditions. | This is not a blanket authorization for Hermes, LiteLLM or an arbitrary model proxy. |

Use the agreement actually applicable to the account and confirm any ambiguous integration or automation terms with GitHub support. The old Copilot Product Specific Terms page marks itself deprecated for new subscriptions and renewals from 2026-03-05; do not treat it as the current universal agreement. GitHub's [Generative AI Services Terms](https://github.com/customer-terms/github-generative-ai-services-terms) distinguish volume-licensed customers from personal customers, who are instead directed to GitHub's Terms of Service and additional-products terms. The operator has explicitly approved the pinned Pi client identity as an evaluation exception; do not fabricate or alter client identity or attribution, and do not use that exception to work around account restrictions.

For an approved LiteLLM App route, pin `github_copilot_auth_type: github_app` on each deployment as well as the credential and test missing-credential failure. LiteLLM documents that otherwise a missing named credential can fall back to shared device login. Its example `rpm`/`tpm` values are gateway configuration examples, **not GitHub quotas**; its docs say separate Apps do not guarantee separate organization-level quotas. If a gateway has multiple workers, its documentation recommends shared Redis for its own routing counters; the factory's durable shared admission ledger remains authoritative and must not rely on independent per-worker counters.

## Capacity and billing evidence

- GitHub's [SDK scaling guide](https://docs.github.com/en/copilot/how-tos/copilot-sdk/setup/scaling) describes multiple concurrent sessions and explicitly requires locking shared sessions. Its illustrative session-pool size is not a service entitlement, nor evidence for Hermes.
- GitHub's [usage limits](https://docs.github.com/en/copilot/concepts/billing-and-usage/individuals/usage-limits) describe rate limits without publishing a numeric parallel-request allowance on that page. Limits can vary and change; local scheduling cannot override them.
- GitHub's current [individual billing documentation](https://docs.github.com/en/copilot/concepts/billing-and-usage/individuals/billing) describes AI credits based on model and token use, with additional usage potentially billed if enabled. A single autonomous task can involve multiple model calls. The user's plan, remaining allowance, policy, billing mode and rates were not inspected. Legacy premium-request rules and other plan/organization rules must not be mixed with current AI-credit calculations.
- SDK session credit limits are documented as post-call **soft** limits, and tool-turn limits do not include every retry or auxiliary call. These are SDK-specific observations, not proof that LiteLLM exposes equivalent controls or a hard shared-account spending cap.

## Account-specific proof protocol

Do not run inference, create credentials, change billing, or start a stress test merely from this research. First obtain the operator's explicit approval for the exact authentication path, permitted synthetic data, model, maximum requests/credits or spending envelope, additional-usage policy, duration and concurrency. Check the actual account and applicable terms without copying or exposing credentials. Obtain explicit written GitHub clarification for the intended Hermes -> LiteLLM route if documentation leaves support or permitted automation unclear.

After authorization and the safety prerequisites in the [implementation plan](../implementation-plan.md) are met:

1. Record the pinned software-development runtime and gateway versions, client identity, account/organization billing mode, available model and endpoint, configuration digests, host capacity and observation time. Use two synthetic, isolated user-project fixtures and no production repository. If separately measuring Hermes factory-improvement work, treat it as a different experiment; this result does not transfer between runtimes.
2. Establish a single-request baseline, then conduct a proposed bounded two-request overlap probe: ten paired rounds (20 physical requests), with a preapproved request/time/spend ceiling covering the baseline and probe. Monotonic upstream-dispatch-to-completion intervals recorded at the actual gateway boundary and distinct physical request IDs must show both requests were in flight at once in every pair; separate task IDs or overlapping broker queues alone are not proof. Verify both responses and project-specific tool/context canaries.
3. Stop immediately on authorization failures, rate limits, unexpected extra requests, isolation failures, unknown usage/outcomes, or the approved budget/time ceiling. Capture sanitized status/error, request IDs, timings, usage and GitHub billing observations without tokens or prompt bodies. Hold uncertain requests and usage until reconciled; do not automatically retry with a new identity or increase load.
4. Pass at two only if all ten approved pairs overlap and succeed, isolation and shared admission/budget tests pass, and required usage can be reconciled. A stopped, incomplete or unobservable probe is **inconclusive**, not a pass. This is a feasibility observation for the tested configuration and time, not an SLA or proof of a sustainable limit. If authorized and desired, test higher bounded levels separately; never deliberately seek throttling.
5. Before production enablement, repeat representative project work and crash/recovery, limit-reduction, quota/stop and shared-credential refresh tests under an approved envelope. A provider change, account/policy change, model change, or significant gateway upgrade invalidates the relevant evidence and requires revalidation.

Until proof passes, keep one model task active per account and queue other model work; independent non-model work may proceed within host and isolation limits. If the route is not supported or the test cannot safely establish two concurrent calls, present the precise blocker rather than switching harness, providers, billing identity, or claiming parallel inference.

## Offline evidence analyzer

The implemented `analyze:overlap` command reads one sanitized JSON document from standard input (maximum 1 MiB). It performs no network, authentication, inference, or billing operations. Build first with `npm install` and `npm run build`, then run:

```sh
npm run --silent analyze:overlap < evidence.json
```

The input must contain exactly the following fields; this deliberately incomplete example exits inconclusively:

```json
{
  "clock": "gateway-clock-1",
  "projects": ["fixture-a", "fixture-b"],
  "requests": [
    {
      "id": "request-0",
      "project": "fixture-a",
      "round": 0,
      "startNs": "100",
      "endNs": "200",
      "outcome": "success"
    }
  ]
}
```

Use only opaque, non-sensitive identifiers. Never include tokens, prompts, responses, personal data, or other sensitive material. Unknown or additional fields are rejected, and identifiers are not emitted in the report. Each request must have exactly the fields shown. `round: 0` is the single baseline; rounds 1–10 each contain one physical request per project. `startNs` and `endNs` are nonnegative decimal **strings** in nanoseconds from the same monotonic clock at the actual upstream-dispatch boundary, avoiding JavaScript number precision loss. The end must be strictly after the start. Outcomes are `success`, `error`, or `unknown`; an unknown outcome may have `endNs: null`.

The analyzer checks distinct request IDs, exact counts, project membership, successful outcomes, ordering between rounds, and strictly overlapping intervals within each pair. The JSON report exits **0** for `overlap_observed`, **1** for inconclusive observations, and **2** for malformed input or a processing error. An `overlap_observed` result is only arithmetic over supplied records: it does not verify their origin, completeness, actual physical dispatch, stop behavior, response/canary correctness, identity, authorization, project isolation, usage reconciliation, or approved budget. These require independent evidence and operator review. It does not change the one-task account limit or constitute a Phase 0 or Phase 3 go decision.

## Sources

- [GitHub SDK authentication](https://docs.github.com/en/copilot/how-tos/copilot-sdk/auth/authenticate) and [organization server-to-server authentication](https://docs.github.com/en/copilot/how-tos/copilot-sdk/auth/server-to-server-tokens).
- [GitHub SDK scaling and session isolation](https://docs.github.com/en/copilot/how-tos/copilot-sdk/setup/scaling).
- [GitHub Copilot usage limits](https://docs.github.com/en/copilot/concepts/billing-and-usage/individuals/usage-limits) and [individual billing](https://docs.github.com/en/copilot/concepts/billing-and-usage/individuals/billing).
- [GitHub third-party coding agents](https://docs.github.com/en/copilot/concepts/agent-capabilities/about-agents/about-third-party-coding-agents).
- [LiteLLM GitHub Copilot provider](https://docs.litellm.ai/docs/providers/github_copilot).
- [Copilot SDK session limits](https://github.com/microsoft/copilot-sdk/blob/main/docs/features/session-limits.md).
- [GitHub customer terms](https://github.com/customer-terms) and [archived Copilot product terms](https://github.com/customer-terms/github-copilot-product-specific-terms).

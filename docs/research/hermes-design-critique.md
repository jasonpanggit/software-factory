# Hermes + LiteLLM design critique

> **Historical review:** LiteLLM has since been removed from the factory design. The [current model contract](../model-runtime.md) supersedes this review's gateway-specific recommendations.

## Scope and verdict

This is an internal design critique of the then-proposed Hermes + LiteLLM direction and its documentation. It is not a new independent frontier-model review, and it does not validate a running integration. I reviewed the model/runtime, architecture, dashboard, requirements, frontend, implementation plan, and earlier review dispositions.

**Later whole-factory disposition:** the [whole-factory critique](whole-factory-critique.md) strengthens this review's gateway boundary with an admission broker and moves dashboard rendering evidence to later phases; Phase 0 captures normalized events without requiring the completed dashboard.

**Subsequent user clarification:** Hermes is the dedicated agent for self-learning and improving the factory, including proposing changes to any software-development agent's prompts/configuration. It is not the selected harness for ordinary user-project development. The product-agent runtime remains undecided. This review's Hermes-specific authorization, mediation and event requirements apply to the factory-improvement runtime; product-agent runtime selection and proof are separate.

**Verdict at review time:** retain Hermes as the then-selected general harness and LiteLLM as the preferred Copilot model gateway candidate, but treat the integration as blocked until an authorized account route and complete request/tool/telemetry mediation are proved. The historical findings are still relevant to Hermes as factory-improvement agent, but do not select Hermes for product development.

## Findings and dispositions

| ID | Severity | Finding | Disposition |
|---|---|---|---|
| H1 | High | At the time, an automatic managed-Copilot-runtime fallback conflicted with the then-understood decision to use Hermes. The SDK owns a separate agent loop and cannot be treated as a transparent model endpoint. | **Accepted at review time.** The current decision assigns Hermes only to factory improvement; software-development runtime is a separate open choice. A runtime change remains explicit, not an automatic fallback. |
| H2 | High | The dashboard maps Copilot SDK events as though they were the selected runtime, and CP-05 still speaks of SDK tool calls. This can yield misleading or incomplete activity evidence for Hermes + LiteLLM. | **Accepted.** Define the selected Hermes/LiteLLM event mapping separately from the SDK reference path; require cross-source correlation and visible telemetry gaps; make CP-05 harness-neutral. |
| H3 | High | A configured LiteLLM endpoint does not prove all Hermes inference uses it. Compaction, summaries, reflection, retries, or provider fallback could make hidden model calls, escape the approved disclosure filter, or evade usage accounting. | **Accepted.** Require the adapter/gateway as the only model egress, enumerate auxiliary calls, disable unsupported paths, and prove request identity, usage, and disclosure coverage. |
| H4 | High | The gateway and Hermes worker have different credential and network trust. The current component diagram does not make the Copilot credential boundary and Hermes's limited gateway authority explicit enough. | **Accepted and strengthened later.** Put Copilot credentials only in the isolated gateway; Hermes reaches the trusted admission broker, not the gateway directly. No sandbox credentials or direct provider egress. |
| H5 | Medium | Per-role model configuration lacks one explicit immutable contract for prompt revision, model/profile, context/output limits, skills/tools, and supported parameters. Context limits cannot be assumed configurable beyond actual model and harness capabilities. | **Accepted.** Pin the effective role profile in each run, validate limits against discovered capabilities, and show provenance in configuration and run details. |
| H6 | Medium | Runtime events and telemetry can expose sensitive prompt/repository content, while absence of events may be mistaken for absence of work. | **Accepted.** Persist sanitized operational metadata and content digests by default, not hidden reasoning or raw prompt bodies; represent unknown correlation and source gaps explicitly. |

## Required proof before implementation proceeds

1. Establish the exact Copilot authorization and billing route for the user's account. LiteLLM documentation, OAuth success, or editor-like request headers are not proof that a personal-subscription flow is authorized. An organization App route is a separate organization-eligible, organization-billed path.
2. In a disposable, synthetic-data task, prove every inference call, including auxiliary/context-management calls, passes through the trusted broker to the approved LiteLLM endpoint. Verify provider fallback and unmediated network access are disabled.
3. Demonstrate streamed model/tool lifecycle, model request IDs, tool-call IDs, usage/error outcomes, startup/restart behavior, cancellation limits, and event correlation for each runtime independently.
4. Capture normalized product-agent activity in Phase 0 and Hermes meta-agent activity before enabling factory improvement; prove dashboard rendering and visible incomplete/weak source identity in later phases. Do not infer completeness from SDK event names or a successful model response.
5. Demonstrate role-profile validation and pinning for prompt/skill versions, model capability, context reserve, output ceiling, tool policy, and shared budget. Omit unsupported knobs rather than claiming arbitrary model behavior is configurable.
6. If a runtime's selected route cannot pass authorization or mediation, block that runtime path and report the decision needed. Do not infer success or failure for the other agent system.

## Changes made from this critique

- Removed the official Copilot managed runtime as an automatic fallback; it remains a separately documented option only if the user explicitly changes the harness decision.
- Clarified gateway credential, network-egress, auxiliary-call, and per-role profile boundaries.
- Replaced the then-selected-stack observability mapping with Hermes/LiteLLM correlation requirements; retained SDK event mapping only as a distinct future path.
- Updated CP-05, ISO-01, and OBS-02 to match the selected architecture and require evidence rather than SDK-specific assumptions.
- Added Phase 0 go/no-go checks for exact authorized transport, hidden-call coverage, normalized telemetry capture, and role-profile capability limits; dashboard rendering is tested later.

The documentation changes are design corrections only. No account authorization, runtime, dashboard, or recovery integration has been executed or verified.

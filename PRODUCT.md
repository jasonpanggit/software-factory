# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The entitled factory operator submits requirements and oversees concurrent
software projects. The user confirmed a balanced experience: easy requirements
intake plus detailed engineering oversight.

## Product Purpose

An agentic software factory turns requirements into a reviewed specification
and bounded software-development loops, with evidence-backed human decisions.
The web frontend is the intended ordinary user interaction surface.

## Operating Context

Projects have separate folders, configurations, and isolated state. Users need
to understand current work, discovered plan gaps, repairs, decisions, delivery
evidence, and resource limits without reading raw logs.

## Capabilities and Constraints

- The architecture is proposed; only an offline evidence analyzer is implemented.
- Product-development agents handle user software. Hermes separately improves
  the factory, including agent prompts/configuration and the factory's UI/UX.
- Hermes stages enhancements and bug fixes for independent evaluation and exact
  human approval; it cannot change the live installation or approve itself.
- Users can configure the factory through natural-language chat and reviewed
  skills. Chat proposes governed configuration drafts, not arbitrary commands.
- Initial model access prefers evaluating Pi's direct Copilot provider behind
  the factory's admission broker; LiteLLM is removed from the factory design.
  Authorization, model availability, factory compatibility and capacity remain
  unproven. The existing gateway remains untouched for its other clients.
- Human approval requests explain the problem, authorized options, pros/cons,
  recommendation, evidence, uncertainty, and consequences.
- No factory self-merge, production deployment, arbitrary host shell, or
  relaxation of protected verification is authorized.
- Browser-only installation/recovery and external GitHub action exceptions
  remain design decisions; mockups must not imply these are solved.

## Evidence on Hand

Architecture and user journeys are in docs/frontend.md, docs/architecture.md,
and docs/self-learning.md. No live agent telemetry or frontend benchmarks exist.
Mockups use explicitly labeled synthetic projects, measurements, and events.
There is no established visual identity.

## Product Principles

- Lead with actionable decisions; reveal engineering detail progressively.
- Make the frontend interactive and intuitive, with clear next actions,
  contextual assistance, editable drafts and visible outcomes.
- Make both SDLC and factory-improvement loops inspectable.
- Distinguish observed facts, hypotheses, pending actions, and unknown outcomes.
- Preserve project isolation, explicit scope, and evidence-bound approval.
- Never mistake a mockup interaction for a durable factory command.

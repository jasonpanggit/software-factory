# Spike Manifest

## Ideas

### agentic-software-factory
An autonomous software factory using GitHub Copilot for model access, with an observable web dashboard and human-controlled merge/deployment.

**Requirements:**
- Keep LiteLLM out of the factory model-access architecture.
- The operator explicitly approved Pi's pinned VS Code-identifying client behavior as an evaluation exception; preserve the pinned identity without alteration. This does not establish applicable authorization or permit fabricated attribution.
- Any live Copilot authentication or inference requires separate explicit authorization; model-policy changes are disallowed.

## Spikes

| # | Idea | Name | Type | Validates | Verdict | Tags |
|---|------|------|------|-----------|---------|------|
| 001 | agentic-software-factory | pi-transport-boundary | standard | Given Pi's pinned Copilot provider, when model calls and OAuth policy writes are inspected, then the broker can mediate each physical model attempt without an unmediated account mutation | PARTIAL | pi, copilot, broker, transport |
| 002 | agentic-software-factory | pi-model-adapters | standard | Given Pi's pinned model adapters and synthetic transport, when inference attempts are retried or rejected, then pre-dispatch admission, protocol handling and usage limitations are observable | PARTIAL | pi, copilot, protocols, broker |
| 003 | agentic-software-factory | broker-0-live-test | standard | Given one synthetic Copilot test run, when Pi OAuth and a Responses model turn pass through Broker-0, then every dispatched request is durably admitted, policy writes are denied, and no more than one bounded inference is sent | PARTIAL | pi, copilot, broker, bounded-test, isolation |

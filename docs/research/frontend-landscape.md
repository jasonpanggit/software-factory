# Web control-plane research

> **Later model-access decision:** LiteLLM has been removed from the factory design; see the [current frontend contract](../frontend.md) for the proposed direct Copilot connection and secret boundary. The original frontend research below is historical.

Observed **2026-12-01 UTC**. This is a curated set of ten relevant repositories, not a global top-ten ranking. Stars measure accumulated popularity, not correctness, accessibility, security, adoption, or current velocity. Metadata, pinned revisions, and direct Trending observations are preserved in [the snapshot](frontend-snapshot.json).

The question is how to build a complete factory management application, not just charts or an agent chat window. Existing constraints remain: React/Vite, Fastify, PostgreSQL/Temporal, one entitled operator, Copilot-only inference, server-held model credentials, and no factory merge/production deployment.

## 1. Method and evidence limits

- Discover popular admin frameworks, UI primitives, workflow products, and agent observability tools; select for complementary implementation lessons.
- Retrieve live GitHub repository metadata and exact default-branch HEADs. Inspect selected source files at those commits, manifests, and root licenses. Inspection is bounded, not an audit or an execution test.
- Separate **source observations**, **README/product claims**, and **our recommendations**. A file's existence or a dependency is not proof of working behavior.
- Fetch GitHub's unfiltered daily, weekly, and monthly Trending pages directly. Record the displayed period-star gains separately from total stars. These are transient page observations, not independently computed growth measurements.
- No dependencies were installed and no upstream apps were run. Exact versions and browser compatibility must be selected and tested during implementation.
- License labels below are orientation, not legal clearance. Inspect the exact files and transitive dependencies before incorporating code. Enterprise/cloud features are not implied by a root license.

## 2. Ten core references

Ordered by accumulated stars **within this shortlist**. A small, directly relevant project such as Temporal UI can be more useful than a far more popular generic builder.

| Repository | Stars | Root license / caveat | Main lesson | Recommendation |
|---|---:|---|---|---|
| [Dify](https://github.com/langgenius/dify) | 162,188 | Modified Apache terms; additional tenancy and web branding restrictions | Draft/published workflow separation and typed run events | Pattern reference only; do not fork its provider/runtime architecture |
| [Langflow](https://github.com/langflow-ai/langflow) | 157,042 | MIT | Visual graph, settings shell, React/Vite ecosystem | Selective UI ideas; not the factory runtime |
| [shadcn/ui](https://github.com/shadcn-ui/ui) | 129,557 | MIT | Ownable, composable primitives and accessible form wiring | Recommended component foundation |
| [xyflow](https://github.com/xyflow/xyflow) | 39,214 | MIT core; separate Pro offerings | Controlled task graph with navigation and selection | Recommended read-only DAG renderer |
| [Langfuse](https://github.com/langfuse/langfuse) | 38,026 | MIT core; named `ee/` subtrees commercial | Trace drill-down and immutable prompt versions | Reference trace/config UX, not a new inference service |
| [Refine](https://github.com/refinedev/refine) | 36,094 | MIT core; enterprise offerings separate | Headless resource/auth/access/data contracts | Alternative for CRUD-heavy expansion |
| [react-admin](https://github.com/marmelab/react-admin) | 27,011 | MIT core; Enterprise Edition separate | Mature resource lists, forms, auth contracts | Alternative, not selected as application spine |
| [shadcn-admin](https://github.com/satnaing/shadcn-admin) | 17,040 | MIT | Vite shell, typed routes/search, table URL state | Pattern source; replace demonstration auth |
| [Trigger.dev](https://github.com/triggerdotdev/trigger.dev) | 16,853 | Apache-2.0 root; subtree terms not exhaustively checked | Run trace tree, server presenters, independently authorized operations | Reference operational information architecture |
| [Temporal UI](https://github.com/temporalio/ui) | 452 | MIT root | Explicit workflow operations and history navigation | Most relevant workflow semantics; Svelte, not React |

All ten were nonarchived at observation. `pushed_at` and exact SHAs are in the snapshot; neither proves release quality. Temporal UI's default branch was `codefreeze-bf-cm-2026`, not `main`; its inspected revision is pinned explicitly.

### A. shadcn/ui: primitives, not an admin product

**Observed source:** the [sidebar](https://github.com/shadcn-ui/ui/blob/c1ead5c92572ce6e95dc7bb3221feaf2b3aa59a7/apps/v4/registry/new-york-v4/ui/sidebar.tsx) separates mobile/open/collapsed state and keyboard handling. The [form primitives](https://github.com/shadcn-ui/ui/blob/c1ead5c92572ce6e95dc7bb3221feaf2b3aa59a7/apps/v4/registry/new-york-v4/ui/form.tsx) integrate React Hook Form with generated field/description/error IDs and `aria-invalid`. The [dialog](https://github.com/shadcn-ui/ui/blob/c1ead5c92572ce6e95dc7bb3221feaf2b3aa59a7/apps/v4/registry/new-york-v4/ui/dialog.tsx) wraps Radix dialog primitives.

**Decision:** own a small component layer and visual tokens. Preserve accessible labels/focus behavior and test the composed application; a primitive library does not make the entire product accessible. Its sidebar preference cookie is not an authentication pattern. See [MIT terms](https://github.com/shadcn-ui/ui/blob/c1ead5c92572ce6e95dc7bb3221feaf2b3aa59a7/LICENSE.md).

### B. shadcn-admin: useful shell, demonstration identity

**Observed source:** [package manifest](https://github.com/satnaing/shadcn-admin/blob/0b401cae16ef309cf79a1fe1638f46c4778f06fa/package.json) combines React/Vite, TanStack Router/Query/Table, Zod, React Hook Form, and Zustand. [URL-state hook](https://github.com/satnaing/shadcn-admin/blob/0b401cae16ef309cf79a1fe1638f46c4778f06fa/src/hooks/use-table-url-state.ts) maps pagination and filters to navigation. The [tasks route](https://github.com/satnaing/shadcn-admin/blob/0b401cae16ef309cf79a1fe1638f46c4778f06fa/src/routes/_authenticated/tasks/index.tsx) validates search parameters. The [auth store](https://github.com/satnaing/shadcn-admin/blob/0b401cae16ef309cf79a1fe1638f46c4778f06fa/src/stores/auth-store.ts) holds a JavaScript-readable token cookie.

**Decision:** borrow layout/search-state patterns, not its auth store. Fastify must authenticate and authorize requests independently. Invalid URL input should be corrected visibly where meaningful; do not copy silent fallback into safety-critical policy forms. [License](https://github.com/satnaing/shadcn-admin/blob/0b401cae16ef309cf79a1fe1638f46c4778f06fa/LICENSE).

### C. Refine: viable headless alternative

**Observed source:** [data contracts](https://github.com/refinedev/refine/blob/2352eb5b6539e2f39ad9aef652279ad1dcf2c467/packages/core/src/contexts/data/types.ts) expose CRUD, a `custom` operation, and pessimistic/optimistic/undoable modes. [Auth contracts](https://github.com/refinedev/refine/blob/2352eb5b6539e2f39ad9aef652279ad1dcf2c467/packages/core/src/contexts/auth/types.ts) and [access contracts](https://github.com/refinedev/refine/blob/2352eb5b6539e2f39ad9aef652279ad1dcf2c467/packages/core/src/contexts/accessControl/types.ts) are client extension points. [useTable](https://github.com/refinedev/refine/blob/2352eb5b6539e2f39ad9aef652279ad1dcf2c467/packages/core/src/hooks/useTable/index.ts) supports synchronized location state.

**Decision:** not selected because the defining operations are durable commands, revisions, and evidence, not record updates. This is a fit decision, not a claim Refine cannot support them: custom hooks/routes could do so. UI `can` checks never replace API authorization. [License](https://github.com/refinedev/refine/blob/2352eb5b6539e2f39ad9aef652279ad1dcf2c467/LICENSE).

### D. react-admin: resource maturity, custom command work remains

**Observed source:** [provider/auth types](https://github.com/marmelab/react-admin/blob/4bb189f53ef7021f0a6081ce534bf3317f51b719/packages/ra-core/src/types.ts), [useUpdate](https://github.com/marmelab/react-admin/blob/4bb189f53ef7021f0a6081ce534bf3317f51b719/packages/ra-core/src/dataProvider/useUpdate.ts), and [list parameters](https://github.com/marmelab/react-admin/blob/4bb189f53ef7021f0a6081ce534bf3317f51b719/packages/ra-core/src/controller/list/useListParams.ts) show auth hooks, mutation modes, query-string state, and resource-keyed persisted list state. `useUpdate` defaults to pessimistic operation; other call sites can select a different mode.

**Decision:** good for a resource-centric back office, but no reason to adopt its full conventions and then bypass them for the central factory workflows. Explicitly forbid optimistic success for protected commands regardless of framework defaults. [License](https://github.com/marmelab/react-admin/blob/4bb189f53ef7021f0a6081ce534bf3317f51b719/LICENSE.md).

### E. xyflow: visualize the authoritative DAG

**Observed source:** [ReactFlow](https://github.com/xyflow/xyflow/blob/9635a064f9d44cc10c460e3a0c9ca20ad0852450/packages/react/src/container/ReactFlow/index.tsx) and [component contracts](https://github.com/xyflow/xyflow/blob/9635a064f9d44cc10c460e3a0c9ca20ad0852450/packages/react/src/types/component-props.ts) expose controlled nodes/edges, selection/navigation, drag/connect flags, focusability, and visible-element rendering.

**Decision:** render the server-validated DAG with editing/connection/deletion disabled. A node click opens a task, never executes a tool. Always offer a keyboard-accessible task/dependency list. Layout is presentation, not workflow state. [README](https://github.com/xyflow/xyflow/blob/9635a064f9d44cc10c460e3a0c9ca20ad0852450/README.md) distinguishes MIT rights from its request for support when removing attribution; keep attribution and do not assume Pro examples/support are included. [License](https://github.com/xyflow/xyflow/blob/9635a064f9d44cc10c460e3a0c9ca20ad0852450/LICENSE).

### F. Temporal UI: operations need different semantics

**Observed source:** [workflow service](https://github.com/temporalio/ui/blob/89e536b03575d07dae8b490c318c28ad8251f591/src/lib/services/workflow-service.ts) has distinct cancel/terminate/signal/update/reset/start functions. [Start workflow](https://github.com/temporalio/ui/blob/89e536b03575d07dae8b490c318c28ad8251f591/src/lib/pages/start-workflow.svelte) handles payloads, errors, and initial values. [Schedule editing](https://github.com/temporalio/ui/blob/89e536b03575d07dae8b490c318c28ad8251f591/src/lib/pages/schedule-edit.svelte) separates loading, form, and service submission. [Manifest](https://github.com/temporalio/ui/blob/89e536b03575d07dae8b490c318c28ad8251f591/package.json) identifies Svelte/SvelteKit.

**Decision:** distinguish pause, cancel, stop dispatch, and recovery. Do not expose raw Temporal reset/terminate/signal payloads to factory users: they could bypass effect reconciliation. Keep Temporal UI private to administrators. Its UI is not evidence that the underlying workflows are stateless or automatically safe. [License](https://github.com/temporalio/ui/blob/89e536b03575d07dae8b490c318c28ad8251f591/LICENSE).

### G. Langfuse: versioned configuration and trace navigation

**Observed source:** [createPrompt](https://github.com/langfuse/langfuse/blob/b8bacc5be6d5081f944422e2a8bcd6ce20b2037c/web/src/features/prompts/server/actions/createPrompt.ts) allocates prompt versions, handles version conflicts, and moves labels off earlier versions. [tRPC middleware](https://github.com/langfuse/langfuse/blob/b8bacc5be6d5081f944422e2a8bcd6ce20b2037c/web/src/server/api/trpc.ts) and [project access checks](https://github.com/langfuse/langfuse/blob/b8bacc5be6d5081f944422e2a8bcd6ce20b2037c/web/src/features/rbac/utils/checkProjectAccess.ts) distinguish server checks from UI access hooks.

**Decision:** use immutable configuration versions plus a concurrency-controlled active pointer, with our own stricter validation/impact/run-pinning protocol. Label movement alone is not safe policy activation. Trace list/detail routes are a useful navigation reference, not proof of inspection of every trace component. Do not add a Langfuse backend just to render our own ledger. [Root terms](https://github.com/langfuse/langfuse/blob/b8bacc5be6d5081f944422e2a8bcd6ce20b2037c/LICENSE) explicitly exclude commercial enterprise subtrees.

### H. Dify: draft/publish and event-specific run UI

**Observed source:** [workflow service](https://github.com/langgenius/dify/blob/9ffb6a3e82eff7b0deabd0a131e75fa4a0d148d7/api/services/workflow_service.py) separates draft synchronization, publication, and published-to-draft restoration. [Console controllers](https://github.com/langgenius/dify/blob/9ffb6a3e82eff7b0deabd0a131e75fa4a0d148d7/api/controllers/console/app/workflow.py) apply setup/login/edit permission decorators. The [workflow-run hook](https://github.com/langgenius/dify/blob/9ffb6a3e82eff7b0deabd0a131e75fa4a0d148d7/web/app/components/workflow-app/hooks/use-workflow-run.ts) wires event-specific run/node/iteration/human-input handlers.

**Decision:** draft and active must be visibly distinct; approval/input waits deserve first-class states. Do not adopt Dify's provider-key configuration or assume its streaming protocol proves durable replay. [License restrictions](https://github.com/langgenius/dify/blob/9ffb6a3e82eff7b0deabd0a131e75fa4a0d148d7/LICENSE) mean it is not vanilla Apache-2.0. Use product ideas, not a branded frontend fork.

### I. Langflow: constrain the editor to the product

**Observed source:** [manifest](https://github.com/langflow-ai/langflow/blob/11a933756e089f53154fa58a9228a6fc938381af/src/frontend/package.json) includes React/Vite, Query, xyflow, Zustand, and form/UI libraries. [flowStore](https://github.com/langflow-ai/langflow/blob/11a933756e089f53154fa58a9228a6fc938381af/src/frontend/src/stores/flowStore.ts) imports graph editing operations and run bridges and tracks pending node updates before execution. The [settings shell](https://github.com/langflow-ai/langflow/blob/11a933756e089f53154fa58a9228a6fc938381af/src/frontend/src/pages/SettingsPage/index.tsx) uses nested routes and section-specific document titles.

**Decision:** transfer nested settings/navigation and graph inspection, not a full executable node editor. A generic model/provider/code-node marketplace would enlarge the trust boundary and contradict reviewed skills/Copilot-only inference. The inspected flow-store excerpt is not proof that all editing/run races are solved. [MIT terms](https://github.com/langflow-ai/langflow/blob/11a933756e089f53154fa58a9228a6fc938381af/LICENSE).

### J. Trigger.dev: run trace plus operation receipts

**Observed source:** [run route](https://github.com/triggerdotdev/trigger.dev/blob/94b5d19cca0b9658cdde553c4360db54ec864031/apps/webapp/app/routes/_app.orgs.$organizationSlug.projects.$projectParam.env.$envParam.runs.$runParam/route.tsx) combines a server presenter, task trace tree, and selected span panel. The [presenter](https://github.com/triggerdotdev/trigger.dev/blob/94b5d19cca0b9658cdde553c4360db54ec864031/apps/webapp/app/presenters/v3/RunPresenter.server.ts) separates query shaping from rendering. The [deployments route](https://github.com/triggerdotdev/trigger.dev/blob/94b5d19cca0b9658cdde553c4360db54ec864031/apps/webapp/app/routes/_app.orgs.$organizationSlug.projects.$projectParam.env.$envParam.deployments/route.tsx) authenticates its loader and explicitly notes that mutation actions authenticate separately.

**Decision:** adopt run list -> trace -> detail and shaped read models. Do not copy deployment execution, organization/environment tenancy, buffered-run success assumptions, or its Remix backend. Backend command acceptance is not execution completion. [Root license](https://github.com/triggerdotdev/trigger.dev/blob/94b5d19cca0b9658cdde553c4360db54ec864031/LICENSE); subtree terms remain an incorporation-time check.

## 3. What was actually trending?

None of the ten core references appeared in the captured **unfiltered** [daily](https://github.com/trending?since=daily), [weekly](https://github.com/trending?since=weekly), or [monthly](https://github.com/trending?since=monthly) lists. That is not evidence they were absent from language-specific lists or other dates. The complete captured repository lists are in the snapshot.

Three supplementary, directly observed references:

| Repository | Total stars | Observed period and page-displayed gain | Relevance and limit |
|---|---:|---|---|
| [AG-UI](https://github.com/ag-ui-protocol/ag-ui) | 22,294 | Weekly: 947 | Typed agent-to-UI events; not a durable orchestration/control-plane replacement |
| [Plannotator](https://github.com/backnotprop/plannotator) | 15,896 | Weekly: 1,258; monthly: 6,094 | Review inbox and annotation UX; not configuration authority |
| [Impeccable](https://github.com/pbakaus/impeccable) | 119,681 | Monthly: 22,149 | Design vocabulary and deterministic UI quality checks; not an admin framework |

These are **README-level supplementary observations**, not the same depth of source investigation as the core ten:

- [AG-UI at inspected HEAD](https://github.com/ag-ui-protocol/ag-ui/blob/1f969c43d02b336392bdd90c091e68fb7514396e/README.md) describes typed streaming/shared state/human input. Its generated quick start calls OpenAI; do not run it unchanged. An optional future factory-to-AG-UI adapter must retain our event identity, replay, policy, and command semantics and must not enable browser tool execution.
- [Plannotator at inspected HEAD](https://github.com/backnotprop/plannotator/blob/3ab09b5bc78c6fb82f17b20c614a1c5232ec3f6d/README.md) describes a local browser-based review surface and Copilot integration. This is a product claim, not verified compatibility with our runtime.
- [Impeccable at inspected HEAD](https://github.com/pbakaus/impeccable/blob/d0a9235405a0e7878f6dc674679806d580fd5d8e/README.md) describes design steering, review, and deterministic rules without a model key. Treat imported skills as reviewed, digest-pinned code/content; no automatic installation.

Do not treat their Trending placement as permission to install plugins, send source externally, use a separate provider key, or skip license review.

## 4. Build/adopt decision

**Build a custom React/Vite management application.** Reuse shadcn primitives and the shadcn-admin shell/search-state approach; use TanStack Router/Query/Table, React Hook Form/Zod, and xyflow only where needed. Learn operational/configuration UX from Temporal UI, Trigger.dev, Langfuse, Dify, and Langflow.

Refine/react-admin remain credible alternatives if CRUD becomes dominant. They do not remove the need for our command ledger, revision checks, immutable configuration, model-disclosure enforcement, SSE reset protocol, or independent verifier. Do not combine both frameworks, introduce a second agent runtime, add Next.js server execution alongside Fastify, or build a workflow designer before a real issue-to-PR vertical slice.

The resulting specification is [the management frontend design](../frontend.md). It is new design work, **not covered by the two earlier architecture reviews** and not implemented.

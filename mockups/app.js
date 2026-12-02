"use strict";

const state = {
  concept: "workshop",
  theme: "system",
  view: "overview",
  decision: null,
  dispatchStopped: false,
  configDraft: false,
  configApplied: false,
  configRequest: "",
  configValues: null,
  selectedStage: "implement",
  intake: null,
  intakeDraft: null,
};
const exampleRequest =
  "For Customer portal, limit future runs to one implementation task at a time and two repair attempts. Leave other projects unchanged.";
const directions = {
  workshop:
    "<strong>Selected · Workshop + guided chat.</strong> Projects on the left, evidence and artifacts in the center, contextual assistant on the right. Outcome-first conversation guides intake and configuration in the same workspace. Tradeoff: more panels on smaller displays.",
  control:
    "<strong>Layout reference · Control room.</strong> Execution-first dispatch board with project lanes and an evidence inspector. Best for supervising concurrent work. Tradeoff: a more technical starting point for occasional users.",
  conversation:
    "<strong>Layout reference · Conversation.</strong> Intent-first workspace with guided chat and reviewable artifacts. Best for requirements and natural-language configuration. Tradeoff: cross-project activity needs a deliberate drill-down.",
};
const workspace = document.querySelector("#workspace");
let toastTimer;

function loadTheme() {
  try {
    const savedTheme = localStorage.getItem("factory-theme");
    return ["system", "light", "dark"].includes(savedTheme)
      ? savedTheme
      : "system";
  } catch {
    return "system";
  }
}

function applyTheme() {
  document.body.dataset.theme = state.theme;
  document.querySelector("#theme-select").value = state.theme;
}

function escapeText(value) {
  return String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
}

function notify(message) {
  const toast = document.querySelector("#toast");
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.hidden = false;
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 8000);
}

function heading(title, description, action = "") {
  return `<div class="page-heading"><div><h1>${title}</h1><p>${description}</p></div>${action}</div>`;
}

function overview() {
  if (state.concept === "conversation") return conversationHome();
  const attention = state.decision
    ? `<div class="attention"><div class="attention-top"><span class="tag neutral">Demo decision recorded</span><span>Customer portal</span></div><h2>Your choice is preserved in this preview.</h2><p>No specification, plan or real run has changed. A connected factory would create the reviewed revision and show its durable command receipt.</p><a class="button" href="#decisions">Inspect demo choice →</a></div>`
    : `<div class="attention"><div class="attention-top"><span class="tag waiting">Decision needed</span><span>Customer portal · Run R-108</span></div><h2>What happens to active sessions after a password reset?</h2><p>The implementer found an undefined behavior. Authentication tasks are paused; independent work can continue.</p><div class="recommendation"><strong>Recommendation</strong> · End all existing sessions after a successful reset. Safer account recovery, with the tradeoff of signing users out on other devices.</div><div class="actions"><a class="button primary" href="#decisions">Review options &amp; evidence <span>→</span></a><a class="button" href="#loop">See affected work</a></div></div>`;
  const projects =
    state.concept === "control" ? dispatchBoard() : projectTable();
  return `${heading("Your factory, at a glance", "A sample of concurrent work. Attention goes to decisions, not a wall of charts.", '<a href="#intake" class="button primary">＋ New work</a>')}
    ${attention}${projects}
    <div class="resource-line"><span><b>2 / 3</b> sample work slots occupied</span><span><b>Usage:</b> unavailable in this mockup</span><span>No live capacity claim</span></div>
    <div class="section-head"><h2>Latest activity</h2><a href="#loop">Inspect run →</a></div>
    <ol class="timeline">
      <li><time>14:42</time><div><strong>Implementer reported a plan gap</strong><small>Customer portal · evidence E-27 · affected tasks checkpointed</small></div></li>
      <li><time>14:40</time><div><strong>Independent verifier started</strong><small>Inventory API · candidate tree pinned · result pending</small></div></li>
      <li><time>14:35</time><div><strong>Hermes staged a UI/UX candidate</strong><small>Factory meta-project · clearer stop-request status · not promoted</small></div></li>
    </ol>`;
}

function projectTable() {
  return `<div class="section-head"><h2>Across your projects</h2><span>Illustrative snapshot · not live</span></div>
    <table class="project-table"><thead><tr><th scope="col">Project</th><th scope="col">Current stage</th><th scope="col">Active role</th></tr></thead><tbody>
      <tr><td><a href="#loop">Customer portal</a><small>Isolated workspace · config v7</small></td><td><span class="tag waiting">${state.decision ? "Demo choice recorded" : "Waiting for decision"}</span><small>Plan v3 · spec v2</small></td><td>Implementer<small>Checkpoint preserved</small></td></tr>
      <tr><td><button class="plain-button" data-project="inventory">Inventory API</button><small>Isolated workspace · config v4</small></td><td><span class="tag good">Verifying</span><small>Independent checks running</small></td><td>Verifier<small>Result pending</small></td></tr>
      <tr><td><button class="plain-button" data-project="reports">Reports CLI</button><small>Isolated workspace · config v2</small></td><td><span class="tag neutral">Queued</span><small>Awaiting admission</small></td><td>Not assigned<small>No work started</small></td></tr>
    </tbody></table>`;
}

function dispatchBoard() {
  const track = (stages) =>
    `<div class="track">${stages.map(([label, status]) => `<span class="${status}">${label}</span>`).join("")}</div>`;
  return `<div class="section-head"><h2>Project dispatch</h2><span>Stage state, not percentage completion</span></div><div class="dispatch-grid">
    <div class="dispatch-lane"><div><strong>Customer portal</strong><small>Run R-108 · plan v3</small></div>${track(
      [
        ["Spec", "complete"],
        ["Plan", "complete"],
        ["Build ↺", "active"],
        ["Verify", ""],
        ["Deliver", ""],
      ],
    )}<a href="#loop" class="button">Inspect gap →</a></div>
    <div class="dispatch-lane"><div><strong>Inventory API</strong><small>Run R-109 · plan v2</small></div>${track(
      [
        ["Spec", "complete"],
        ["Plan", "complete"],
        ["Build", "complete"],
        ["Verify", "verifying"],
        ["Deliver", ""],
      ],
    )}<button class="button" data-project="inventory">Inspect state</button></div>
    <div class="dispatch-lane"><div><strong>Reports CLI</strong><small>Queued · no admission</small></div>${track(
      [
        ["Spec", "complete"],
        ["Plan", ""],
        ["Build", ""],
        ["Verify", ""],
        ["Deliver", ""],
      ],
    )}<button class="button" data-project="reports">Inspect queue</button></div>
  </div>`;
}

function conversationHome() {
  return `<div class="welcome-chat"><h1>Tell your factory what you want to achieve.</h1><p>Start with an outcome. Inspect the specification, plan and evidence as the work develops.</p>
    <div class="message assistant-reply"><strong><span class="assistant-mark">f</span> Factory assistant</strong><p>${state.decision ? "Your demo choice is recorded. No real specification or workflow has changed; you can inspect the selected option or start another demonstration." : "Your sample portfolio has one decision waiting. The portal team needs a session policy before it can continue authentication work."}</p></div>
    <div class="recommendation"><strong>Recommended next action</strong><br>${state.decision ? "Inspect your recorded demo choice and its limits." : "Review the tradeoffs for ending active sessions after a password reset."}<div class="actions"><a href="#decisions" class="button primary">${state.decision ? "Inspect recorded choice" : "Open decision packet"} →</a><a href="#loop" class="button">Inspect loop</a></div></div>
    <div class="compose"><strong>What would you like to do?</strong><p class="subtle">Choose a working demonstration below. No language model is connected.</p><div class="actions"><a class="button primary" href="#intake">Describe new software</a><a class="button" href="#configure">Configure with chat &amp; skills</a></div></div>
    <div class="section-head"><h2>Work continues within approved limits</h2></div><div class="quick-list">
      <a href="#loop"><span>Customer portal<small>${state.decision ? "Demo choice recorded · no real run changed" : "Planning feedback loop · human decision needed"}</small></span><span class="tag waiting">${state.decision ? "Not executed" : "Waiting"}</span></a>
      <a href="#hermes"><span>Hermes's factory UI/UX proposal<small>Make stop acknowledgements clearer · evaluation incomplete</small></span><span>→</span></a>
      <a href="#configure"><span>Project settings, in plain language<small>Reviewed skill → proposed diff → explicit decision</small></span><span>→</span></a>
    </div></div>`;
}

function loopView() {
  return `<div class="crumb">Customer portal <span>/</span> Run R-108 <span>/</span> Development loop</div>
    ${heading("A plan gap, not a failed project", "Affected work waits safely. Unrelated tasks continue only while their inputs remain valid.")}
    <div class="evidence-strip"><span>Approved spec v2</span><span>Plan v3</span><span>Config v7 · immutable run pin</span><span>Fixture snapshot · no live agent</span></div>
    <div class="loop" aria-label="Select a development stage"><div><button class="stage-button" data-stage="specify" aria-pressed="${state.selectedStage === "specify"}">Specify</button>Reviewed<small>Intake analyst → architect</small></div><div><button class="stage-button" data-stage="plan" aria-pressed="${state.selectedStage === "plan"}">Plan ↺</button>Reviewed v3<small>Planner ↔ plan reviewer</small></div><div class="current"><button class="stage-button" data-stage="implement" aria-pressed="${state.selectedStage === "implement"}">Implement ↺</button>Gap discovered<small>Implementer → controller</small></div><div><button class="stage-button" data-stage="verify" aria-pressed="${state.selectedStage === "verify"}">Verify ↺</button>Pending<small>Verifier ↔ repairer</small></div><div><button class="stage-button" data-stage="deliver" aria-pressed="${state.selectedStage === "deliver"}">Deliver</button>Pending<small>Integrator → final reverify</small></div></div>
    <div class="stage-inspector" id="stage-inspector" aria-live="polite">${stageDetails()}</div>
    <div class="loop-note"><strong>Return path:</strong> gap evidence → scope/intent decision → revised spec if needed → planner → independent plan review → validated tasks → implementation. Cumulative limits do not reset.</div>
    <div class="panel"><div class="attention-top"><h2>Gap G-12 · session invalidation</h2><span class="tag waiting">${state.decision ? "Demo choice recorded" : "Waiting for you"}</span></div><p>The plan assumed password reset behavior was defined. The implementer found that acceptance criterion AC-4 says “reset access securely” but does not state whether other sessions remain valid.</p><div class="two-col"><div><h3>Paused</h3><p class="subtle">Session invalidation and authentication tests. Their expected behavior depends on your decision.</p></div><div><h3>May continue</h3><p class="subtle">Profile-page accessibility work, if its inputs and permission envelope remain unchanged.</p></div></div><div class="actions"><a href="#decisions" class="button primary">Review decision packet →</a><button class="button" data-notice="Synthetic evidence E-27: AC-4 does not define existing-session behavior. No real repository was inspected.">Inspect source evidence</button></div></div>
    <div class="section-head"><h2>Tasks and accountable roles</h2><span>Equivalent list, no graph required</span></div>
    <div class="rows"><div class="task-row"><div><strong>Specify session reset behavior</strong><small>Depends on decision D-14 · impact: T-8, T-9</small></div><span>Planner</span><span class="tag waiting">Waiting</span></div><div class="task-row"><div><strong>Implement invalidation</strong><small>T-8 · checkpoint CP-31 · attempt 1</small></div><span>Implementer</span><span class="tag waiting">Paused</span></div><div class="task-row"><div><strong>Verify session policy</strong><small>T-9 · pending approved expectation</small></div><span>Verifier</span><span class="tag neutral">Blocked</span></div><div class="task-row"><div><strong>Check profile accessibility</strong><small>T-10 · independent input set</small></div><span>Verifier</span><span class="tag good">In progress</span></div></div>
    <p class="fine">Illustrative budget: repair attempts 1 of 3; plan revisions 1 of 2. These are sample configured limits, not live model usage. A decision does not itself execute a replan.</p>`;
}

function stageDetails() {
  const stages = {
    specify: [
      "Specify: preserve the user's intent",
      "The intake analyst asks blocking questions. The architect drafts a versioned specification and acceptance criteria. The user approves the exact handoff. A change to session behavior returns here for an explicit revision.",
    ],
    plan: [
      "Plan: review before execution",
      "The repository analyst establishes the baseline; the planner decomposes work. A separate reviewer checks the plan, then deterministic validation checks dependencies and policy. Gaps trigger bounded revision, not blind continuation.",
    ],
    implement: [
      "Implement: surface disproved assumptions",
      "The implementer found the undefined session policy. The controller checkpointed the affected tasks. Local fixes may proceed within approved intent; this ambiguity needs a human decision before reviewed replanning.",
    ],
    verify: [
      "Verify: evidence controls the repair loop",
      "The independent verifier records checks against an exact candidate. The reviewer examines findings. Failed checks route to bounded repair; exhausted limits or scope changes escalate. No result has been produced for the paused session work.",
    ],
    deliver: [
      "Deliver: reverify the final integrated tree",
      "The integrator reconciles approved changes and the independent verifier checks the final tree. PR-ready evidence includes exact revisions and unresolved risks. A human merges externally; delivery is not yet available in this sample.",
    ],
  };
  const [title, body] = stages[state.selectedStage];
  return `<strong>${title}</strong>${body}`;
}

function decisions() {
  if (state.decision)
    return `${heading("Demo choice recorded", "This only changes local preview state. No factory command, approved specification or project code changed.")}<div class="panel"><span class="tag neutral">Local simulation</span><h2 style="margin-top:16px">${escapeText(state.decision)}</h2><p>A real workflow would validate the exact request revision, create its durable decision receipt and show the next acknowledged state. That backend does not exist in this mockup.</p><div class="actions"><a href="#loop" class="button primary">Inspect the loop</a><button class="button" id="undo-decision">Reset demo decision</button></div></div>`;
  return `${heading("A clear decision, with tradeoffs", "Customer portal · authentication policy · only the affected work is waiting.")}
    <div class="panel"><span class="tag waiting">Your input is required</span><h2 style="margin-top:16px">End existing sessions after a password reset?</h2><p><strong>Why you:</strong> this changes user-visible account behavior. Agents cannot infer your policy from “reset access securely.”</p><p><strong>If you wait:</strong> authentication tasks remain checkpointed. Rejecting this change keeps the current spec and the ambiguity unresolved.</p><div class="decision-meta"><span>Request D-14 · revision 2</span><span>Spec v2 → proposed v3</span><span>Evidence E-27 · gap G-12</span><span>Expiry: not configured in fixture</span></div>
    <div class="recommendation"><strong>Recommendation: end all sessions.</strong> It gives the account owner a clear recovery boundary. Assumption: password reset is an account-recovery action. Expected extra effort is unknown until replanning; no cost or completion-time claim is available.</div>
    <form id="decision-form"><fieldset><legend>Authorized options</legend>
    <label class="choice"><span class="choice-title"><input type="radio" name="decision" value="End all existing sessions" required checked>End all existing sessions <span class="tag">Recommended</span></span><p><b>Pros:</b> previously issued sessions cannot retain access after recovery.<br><b>Cons:</b> legitimate users must sign in again on other devices.<br><b>Impact:</b> explicit spec revision; session-store behavior and regression checks must be replanned.</p></label>
    <label class="choice"><span class="choice-title"><input type="radio" name="decision" value="Keep existing sessions">Keep existing sessions</span><p><b>Pros:</b> avoids disrupting other signed-in devices.<br><b>Cons:</b> an unwanted active session may survive a password reset.<br><b>Impact:</b> the spec must explicitly accept this behavior; no security verdict is implied.</p></label>
    <label class="choice"><span class="choice-title"><input type="radio" name="decision" value="Defer and gather policy requirements">Defer and gather policy requirements</span><p><b>Pros:</b> resolve business/security expectations before changing behavior.<br><b>Cons:</b> dependent work stays blocked.<br><b>Impact:</b> no spec change; requires further input.</p></label>
    </fieldset><div class="actions"><button class="button primary" type="submit">Record selected option · demo</button><a href="#loop" class="button">Inspect affected tasks</a></div><p class="fine">This simulates a revision-bound decision. It does not merge, deploy, increase permissions or change a real run.</p></form></div>`;
}

function intake() {
  const draft = state.intakeDraft || {
    name: "Customer portal",
    goal: "Build a customer portal where users can manage their profile and securely reset their password.",
    constraints:
      "Use the admitted repository. Keep changes isolated. No production deployment.",
  };
  if (state.intake?.answer) {
    const endsSessions = state.intake.answer === "End all existing sessions";
    const keepsSessions = state.intake.answer === "Keep existing sessions";
    const policy = endsSessions
      ? "end all existing sessions."
      : keepsSessions
        ? "keep existing sessions active."
        : "remain unresolved until policy requirements are gathered.";
    const criterion = endsSessions
      ? "After a password reset, previously issued sessions are invalidated; verify with a session-invalidation test."
      : keepsSessions
        ? "After a password reset, explicitly retained sessions remain valid; verify with a policy regression test."
        : "Session invalidation behavior remains unresolved; dependent authentication work cannot be handed off.";
    return `${heading("Review your intake draft", "This sample clarification is answered. It is not an agent-written or approved specification.")}
    <div class="panel"><span class="tag neutral">Local preview · not handed off</span><h2 style="margin-top:16px">${escapeText(state.intake.name)}</h2><h3>Your original requirement</h3><p>${escapeText(state.intake.goal)}</p><h3>Clarification · sample policy question</h3><p>After a password reset, ${policy}</p><h3>Possible acceptance criterion</h3><p>${criterion}</p><ol class="checks"><li>Original requirement retained <span class="tag good">Local only</span></li><li>Question and answer linked to intake <span class="tag good">Preview</span></li><li>Criteria verified against repository <span class="tag waiting">Not done</span></li><li>Versioned specification approved <span class="tag neutral">Not created</span></li></ol><div class="recommendation"><strong>Before a real handoff:</strong> an intake analyst must validate proposed criteria against the admitted repository, show the version diff and evidence, then ask you to approve the exact specification.</div><div class="actions"><button class="button" id="edit-intake">Edit requirements</button><a href="#loop" class="button primary">Explore a separate sample development loop</a></div></div>`;
  }
  if (
    state.intake &&
    /customer portal/i.test(state.intake.goal) &&
    /password/i.test(state.intake.goal) &&
    /reset/i.test(state.intake.goal)
  ) {
    return `${heading("Clarify one behavior before planning", "The intake assistant has found a decision that changes account recovery.", '<span class="tag waiting">Sample question · demo</span>')}
    <div class="panel"><div class="message assistant-reply"><strong><span class="assistant-mark">f</span> Requirements assistant</strong><p>For this customer portal, after a password reset, should all other devices be signed out?</p></div><p><strong>Why this matters:</strong> “reset securely” does not specify whether other active sessions remain valid. Authentication work must wait until the policy is clear.</p><form id="intake-answer"><fieldset><legend>Choose an outcome</legend><label class="choice"><span class="choice-title"><input type="radio" name="answer" required value="End all existing sessions">End all existing sessions</span><p>Safer recovery boundary; users sign in again on other devices.</p></label><label class="choice"><span class="choice-title"><input type="radio" name="answer" value="Keep existing sessions">Keep existing sessions</span><p>Fewer interruptions; an existing session may retain access.</p></label><label class="choice"><span class="choice-title"><input type="radio" name="answer" value="Defer and gather policy requirements">I need more context first</span><p>Keep this requirement unresolved; dependent work cannot start.</p></label><div class="actions"><button type="submit" class="button primary">Save answer &amp; review draft · demo</button></div></fieldset></form><h3>Your original request</h3><p>${escapeText(state.intake.goal)}</p><p class="fine">This scripted question only applies to the portal example. A connected analyst would derive clarifications from your actual request and admitted repository.</p><div class="actions"><button class="button" id="edit-intake">Edit requirements</button></div></div>`;
  }
  if (state.intake) {
    return `${heading("Review your captured request", "This custom request is saved locally. No model or backend analyzed it.")}
    <div class="panel"><span class="tag neutral">Local only · no analysis</span><h2 style="margin-top:16px">${escapeText(state.intake.name)}</h2><h3>Your original requirement</h3><p>${escapeText(state.intake.goal)}</p><h3>Constraints and non-goals</h3><p>${escapeText(state.intake.constraints || "None supplied.")}</p><div class="recommendation"><strong>No scripted clarification is available for this request.</strong> A connected intake analyst would derive questions from your request and admitted repository. This mockup will not invent one.</div><div class="actions"><button class="button" id="edit-intake">Edit requirements</button><button class="button primary" id="load-intake-example">Explore the portal clarification example</button></div><p class="fine">No specification was generated and no agent handoff occurred.</p></div>`;
  }
  return `${heading("Start with what you want to achieve", "Write naturally. The assistant will help clarify intent before a plan exists.", '<span class="tag neutral">Guided intake · demo</span>')}
    <div class="panel intake-composer"><div class="message assistant-reply"><strong><span class="assistant-mark">f</span> Requirements assistant</strong><p>What should the software do? Mention the outcome, who it is for and any important constraints. Refine the request before anything is handed to agents.</p></div><div class="prompt-options" aria-label="Start from an example"><button type="button" class="button" data-intake-example="portal">Try the customer portal example</button><button type="button" class="button" data-intake-example="blank">Start with a blank request</button></div><form id="intake-form"><label class="form-field">Project name<input name="name" required maxlength="100" value="${escapeText(draft.name)}"><small>This becomes its isolated workspace. You can rename it before creation.</small></label><label class="form-field">Describe the outcome<textarea name="goal" required maxlength="5000" placeholder="For example: Build a customer portal where users can manage their profile and securely reset their password.">${escapeText(draft.goal)}</textarea><small>Use your own words. Do not include credentials or sensitive customer information.</small></label><label class="form-field">Constraints or things to avoid<textarea name="constraints" maxlength="3000" placeholder="Tell us what must stay unchanged, which systems are in scope, and any non-goals.">${escapeText(draft.constraints)}</textarea></label><div class="actions"><button type="submit" class="button primary">Continue to clarification →</button></div></form><p class="fine">Local demonstration only: contents stay in this browser and reset on reload. Nothing is sent to a model or backend.</p></div><div class="loop-note">Capture → clarify → review specification → approve handoff → supervise the bounded SDLC loop.</div>`;
}

function configure() {
  return `${heading("Configure in your own words", "Natural language chooses the intent. Reviewed skills propose changes. You approve the exact diff.")}
    <div class="evidence-strip"><span>Scope: Customer portal only</span><span>Base: config v7</span><span>Active runs remain pinned</span></div>
    <div class="transcript"><div class="message assistant-reply"><strong><span class="assistant-mark">f</span> Configuration assistant</strong><p>Tell me how to bound this project's implementation work. I'll turn supported requests into a draft, explain the tradeoffs, and wait for your review.</p><div class="skill-line"><span class="tag neutral">configure-project @ 1.2</span><span>Synthetic reviewed skill · pinned digest demo:cfg12</span></div></div></div>
    <div class="prompt-options" aria-label="Try a configuration request"><button class="button" data-prompt="concurrency">One implementation task at a time</button><button class="button" data-prompt="repairs">Limit repairs to two attempts</button><button class="button" data-prompt="both">Set both limits</button></div>
    <form id="config-form" class="compose"><label for="config-request">What would you like to change?</label><textarea id="config-request" required maxlength="3000">${escapeText(state.configRequest || exampleRequest)}</textarea><div class="compose-footer"><span>Customer portal only · reviewed skill pinned</span><button class="button primary" type="submit">Preview changes →</button></div></form>
    <details class="demo-limit"><summary>What can this demo understand?</summary><p class="fine">A local rule-based parser supports implementation concurrency and repair limits, using digits or one/two/three. Try a suggestion or edit its number. This is not an AI chat; ambiguous, unrelated or permission-changing requests are rejected. No input leaves your browser.</p></details>
    <div id="config-result" aria-live="polite">${state.configDraft ? configResult() : ""}</div>`;
}

function configResult() {
  if (state.configApplied)
    return `<div class="panel"><span class="tag neutral">Demo activation recorded</span><h2 style="margin-top:16px">No real settings have changed.</h2><p>A connected factory would atomically activate a new version, issue a durable receipt and report worker acknowledgement. This mockup has no backend and cannot demonstrate those guarantees.</p><div class="evidence-strip"><span>Simulated target: Customer portal</span><span>Other projects: unchanged</span><span>Live runs: unchanged</span></div></div>`;
  return `  <div class="panel"><div class="attention-top"><h2>Proposed configuration draft</h2><span class="tag">Ready for demo review</span></div><p><strong>Why review:</strong> you are changing the displayed future work limits for this project. Lower limits can reduce simultaneous work or repeated attempts, but may increase waiting or human interventions.</p>
    <table class="diff"><thead><tr><th scope="col">Setting</th><th scope="col">Current v7</th><th scope="col">Proposed</th></tr></thead><tbody>${state.configValues?.concurrency != null ? `<tr><td>implementation.concurrency</td><td>2</td><td>${state.configValues.concurrency}</td></tr>` : ""}${state.configValues?.repairs != null ? `<tr><td>repair.maxAttempts</td><td>3</td><td>${state.configValues.repairs}</td></tr>` : ""}</tbody></table>
    <div class="recommendation"><strong>Recommendation:</strong> apply only the displayed changes to future admissions. <strong>Pros:</strong> a bounded work envelope matching your request. <strong>Cons:</strong> lower limits may slow delivery or require earlier escalation. <strong>Unknown:</strong> actual latency/usage impact; no live capacity measurements exist.</div>
    <ul class="checks"><li>Project scope and supported fields <span class="tag good">Fixture valid</span></li><li>Existing runs and other projects <span class="tag neutral">Unchanged</span></li><li>Operator authority / live capacity <span class="tag waiting">Not verified here</span></li></ul>
    <div class="decision-meta"><span>Draft CD-8 · revision 1</span><span>Base v7 · demo diff cfg8</span><span>Skill demo:cfg12</span></div>
    <div class="actions"><button class="button primary" id="activate-demo">Approve this draft · demo</button><button class="button" id="discard-config">Keep current settings</button></div><p class="fine">Approval here is local simulation only. Real activation must revalidate authorization, exact digest/base and policy server-side. Defer leaves v7 unchanged. Rollback would create another reviewed version.</p></div>`;
}

function hermes() {
  return `${heading("Hermes improves the factory", "A separate outer loop for agent behavior, factory bugs and the UI/UX itself.")}
    <div class="evidence-strip"><span>Factory meta-project only</span><span>Sanitized, read-only observations</span><span>No live edits or self-approval</span></div>
    <div class="loop"><div><strong>Observe</strong>Scoped evidence<small>Frontend + agent outcomes</small></div><div><strong>Diagnose</strong>Hypothesis<small>Sources and counterexamples</small></div><div><strong>Propose</strong>Staged candidate<small>Factory code or profile</small></div><div class="current"><strong>Evaluate</strong>Incomplete<small>Independent verifier</small></div><div><strong>Review</strong>Human gate<small>PR → human release</small></div></div>
    <div class="panel"><div class="attention-top"><span class="tag">UI/UX candidate · H-17</span><span class="tag waiting">Evaluation incomplete</span></div><h2>Make “stop requested” distinct from “agents stopped.”</h2><p><strong>Observed defect in this synthetic fixture:</strong> a stop button can be read as proof of termination even when a command has not been acknowledged.</p><p><strong>Proposed change:</strong> keep the control accessible, show request delivery and quiescence separately, and link to remaining effects. This improves truthfulness; easier comprehension remains a hypothesis.</p>
    <div class="preview-comparison"><div class="mini-preview"><small>BEFORE · SAMPLE</small><p><strong>Stop dispatch</strong></p><p>No acknowledgement or remaining-work state.</p></div><div class="mini-preview after"><small>PROPOSED · SAMPLE</small><p><strong>Stop requested · awaiting acknowledgement</strong></p><p>Existing work may still run. Termination not confirmed.</p></div></div>
    <h3>Evidence and independent evaluation</h3><ul class="checks"><li>Command-state semantics <span class="tag good">Synthetic fixture passed</span></li><li>Keyboard / narrow-screen journey <span class="tag good">Sample report only</span></li><li>Comprehension with representative users <span class="tag waiting">Not measured</span></li><li>Protected controls and authorization <span class="tag neutral">Must not change</span></li></ul>
    <div class="recommendation"><strong>Recommendation: gather the missing evidence.</strong> <strong>Pros:</strong> avoids promoting an unverified usability claim. <strong>Cons:</strong> delays the proposal. Existing production behavior does not change. An independent report and exact human review are required before a factory PR can be accepted.</div>
    <div class="actions"><button class="button" data-notice="Demo only: a real request would schedule bounded, independently evaluated journey checks. No evaluation was started.">Request further evaluation · demo</button></div><p class="fine">Rollback plan: human-managed revert/release of the approved UI build. Hermes cannot merge, deploy, rewrite its evaluator or patch this live interface. No screenshots, session replay, form contents or keystrokes are collected by this prototype.</p></div>`;
}

function projectView(project) {
  const inventory = project === "inventory";
  return `${heading(inventory ? "Inventory API" : "Reports CLI", "A separate project with its own workspace, configuration and evidence.")}
    <div class="panel"><span class="tag ${inventory ? "good" : "neutral"}">${inventory ? "Independent verification" : "Queued for admission"}</span><h2 style="margin-top:16px">${inventory ? "Waiting for evidence, not an agent's success claim." : "Nothing has started yet."}</h2><p>${inventory ? "The sample implementer submitted a candidate. The independent verifier has not returned a result. Delivery stays unavailable until the required checks and final integration verification finish." : "The sample request has an approved specification but no admitted execution. Closing this browser would not cancel a real durable queue entry; this preview has no queue or worker."}</p><div class="evidence-strip"><span>Config ${inventory ? "v4" : "v2"} · project-specific</span><span>${inventory ? "Verifier result: pending" : "Assigned agent: none"}</span><span>Usage: unknown in fixture</span></div><div class="actions"><a href="#overview" class="button primary">Back to all projects</a><a href="#loop" class="button">Explore portal feedback loop</a></div></div>`;
}

function parseDemoRequest(request) {
  const text = request
    .toLowerCase()
    .replace(/\bone\b/g, "1")
    .replace(/\btwo\b/g, "2")
    .replace(/\bthree\b/g, "3");
  if (
    /\b(not|don't|do not|except|unless|ignore|unlimited|disable|enable|tool|permission|secret|token|key|model|other project|inventory|reports|global|installation)\b/.test(
      text.replace(/leave other projects unchanged\.?/g, ""),
    )
  ) {
    return {
      error:
        "This request includes an unsupported scope, conditional rule or permission change. Nothing changed. Try a project-only limit below.",
    };
  }
  const concurrencyMatch = text.match(
    /\b([1-9]\d*)\s+(?:concurrent\s+)?implementation\s+tasks?\b/,
  );
  const repairsMatch = text.match(/\b([1-9]\d*)\s+repair\s+attempts?\b/);
  const concurrency = concurrencyMatch ? Number(concurrencyMatch[1]) : null;
  const repairs = repairsMatch ? Number(repairsMatch[1]) : null;
  const residual = text
    .replace(/for customer portal[,:]?/g, "")
    .replace(/leave other projects unchanged/g, "")
    .replace(
      /(?:limit|set|future runs|to|and|at a time|please|use|allow|only|maximum|of)/g,
      "",
    )
    .replace(/\b[1-9]\d*\s+(?:concurrent\s+)?implementation\s+tasks?\b/g, "")
    .replace(/\b[1-9]\d*\s+repair\s+attempts?\b/g, "")
    .replace(/[.,:;\s]/g, "");
  if (residual || (concurrency === null && repairs === null)) {
    return {
      error:
        "I need a supported limit. Try “Use one implementation task” or “Allow two repair attempts.” Other natural-language requests need a connected assistant; no draft was created.",
    };
  }
  if (
    (text.match(/implementation\s+tasks?\b/g) || []).length > 1 ||
    (text.match(/repair\s+attempts?\b/g) || []).length > 1
  ) {
    return {
      error:
        "You gave more than one value for a limit. Choose one value per setting before reviewing a draft.",
    };
  }
  if (
    (concurrency !== null && concurrency > 2) ||
    (repairs !== null && repairs > 3)
  ) {
    return {
      error:
        "That raises the current envelope. This demo cannot verify authority, capacity or budget. No approvable draft was created; try the bounded examples.",
    };
  }
  if (
    (concurrency === null || concurrency === 2) &&
    (repairs === null || repairs === 3)
  ) {
    return {
      error:
        "Those are already the current values. There is no change to approve.",
    };
  }
  return { concurrency, repairs };
}

function render(focus = false) {
  document.body.dataset.concept = state.concept;
  applyTheme();
  document.querySelector("#concept-note").innerHTML = directions[state.concept];
  document.querySelectorAll(".concepts button").forEach((button) => {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.concept === state.concept),
    );
  });
  document.querySelectorAll(".main-nav a").forEach((link) => {
    if (link.dataset.view === state.view)
      link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  document.querySelector(".main-nav b").textContent = state.decision
    ? "0"
    : "1";
  document.querySelector('[data-project="portal"] small').textContent =
    state.decision ? "Demo choice recorded" : "Needs your decision";
  const views = {
    overview,
    intake,
    loop: loopView,
    decisions,
    configure,
    hermes,
    inventory: () => projectView("inventory"),
    reports: () => projectView("reports"),
  };
  workspace.innerHTML = views[state.view]();
  document.querySelector("#assistant-scope").textContent =
    {
      hermes: "Factory meta-project",
      inventory: "Inventory API",
      reports: "Reports CLI",
      intake: "New requirements",
    }[state.view] || "Customer portal";
  document.querySelector("#assistant-message").textContent = {
    overview:
      "The portal run found a gap in its plan. I can explain the options; I cannot decide the session policy for you.",
    intake:
      "Requirements are the source of intent. A specification is a reviewable interpretation, not permission to broaden scope.",
    loop: "A plan gap routes back to planning. Human consultation is required when the approved intent is ambiguous or must change.",
    decisions:
      "The recommendation is advisory. Your choice binds to the exact request and evidence revision, not an open-ended permission.",
    configure:
      "Chat and reviewed skills create typed drafts. The same authorization and approval rules apply as in the structured editor.",
    hermes:
      "Hermes can propose factory UI/UX changes and bug fixes. Independent evaluation and exact human review still gate every candidate.",
    inventory:
      "Independent verification is pending. A submitted candidate is not yet a verified delivery.",
    reports:
      "This work is queued. No model call or implementation has been admitted in the sample state.",
  }[state.view];
  const evidence = document.querySelector(".assistant-evidence");
  const contextEvidence = {
    configure: [
      "Configuration is scoped to Customer portal. Only the displayed draft can be reviewed; other projects and live run pins remain unchanged.",
      "#configure",
      "Inspect configuration draft",
    ],
    hermes: [
      "The UI/UX candidate has not demonstrated better comprehension with representative users. Evaluation is incomplete.",
      "#hermes",
      "Inspect the candidate",
    ],
    inventory: [
      "The candidate is awaiting an independent verdict. No verification result is available.",
      "#inventory",
      "Inspect project state",
    ],
    reports: [
      "The request is queued with no assigned agent. Admission has not occurred.",
      "#reports",
      "Inspect queue state",
    ],
    intake: [
      state.intake?.answer
        ? "Your answer is shown in a local intake preview. It has not been validated against a repository or handed to an agent."
        : state.intake
          ? "This custom request is only captured locally. No agent analyzed it or generated a clarification."
          : "Start with an outcome. Your text stays in this browser; nothing is sent to a model.",
      "#intake",
      state.intake ? "Review intake draft" : "Edit requirements",
    ],
  }[state.view] || [
    "The approved spec does not define whether password resets end existing sessions.",
    "#decisions",
    "Inspect the decision packet",
  ];
  evidence.querySelector("p").textContent = contextEvidence[0];
  evidence.querySelector("a").href = contextEvidence[1];
  evidence.querySelector("a").textContent = contextEvidence[2] + " →";
  document.querySelector("#stop").innerHTML = state.dispatchStopped
    ? "Demo stop requested <span>Not acknowledged</span>"
    : "Stop dispatch <span>Demo</span>";
  if (focus) workspace.focus({ preventScroll: true });
}

function navigate(view) {
  if (
    ![
      "overview",
      "intake",
      "loop",
      "decisions",
      "configure",
      "hermes",
      "inventory",
      "reports",
    ].includes(view)
  )
    return;
  if (location.hash === `#${view}`) {
    state.view = view;
    render(true);
  } else location.hash = view;
}

document.addEventListener("click", (event) => {
  const target = event.target.closest("button, a");
  if (!target) return;
  if (target.matches(".concepts button")) {
    state.concept = target.dataset.concept;
    const url = new URL(location.href);
    url.searchParams.set("concept", state.concept);
    if (location.protocol !== "file:") history.replaceState(null, "", url);
    render();
  } else if (target.dataset.view && target.tagName === "BUTTON")
    navigate(target.dataset.view);
  else if (target.dataset.notice) notify(target.dataset.notice);
  else if (target.dataset.project) {
    if (target.dataset.project === "portal") navigate("loop");
    else navigate(target.dataset.project);
  } else if (target.dataset.prompt) {
    const prompts = {
      concurrency:
        "For Customer portal, use one implementation task at a time.",
      repairs: "For Customer portal, allow two repair attempts.",
      both: exampleRequest,
    };
    state.configRequest = prompts[target.dataset.prompt];
    document.querySelector("#config-request").value = state.configRequest;
    document.querySelector("#config-form").requestSubmit();
  } else if (target.dataset.intakeExample === "portal") {
    const form = document.querySelector("#intake-form");
    form.elements.name.value = "Customer portal";
    form.elements.goal.value =
      "Build a customer portal where users can manage their profile and securely reset their password.";
    form.elements.constraints.value =
      "Use the admitted repository. Keep changes isolated. No production deployment.";
    state.intakeDraft = {
      name: form.elements.name.value,
      goal: form.elements.goal.value,
      constraints: form.elements.constraints.value,
    };
  } else if (target.dataset.intakeExample === "blank") {
    const form = document.querySelector("#intake-form");
    form.elements.name.value = "";
    form.elements.goal.value = "";
    form.elements.constraints.value = "";
    state.intakeDraft = { name: "", goal: "", constraints: "" };
    form.elements.name.focus();
  } else if (target.dataset.stage) {
    state.selectedStage = target.dataset.stage;
    document
      .querySelectorAll(".stage-button")
      .forEach((button) =>
        button.setAttribute(
          "aria-pressed",
          String(button.dataset.stage === state.selectedStage),
        ),
      );
    document.querySelector("#stage-inspector").innerHTML = stageDetails();
  } else if (target.id === "stop") {
    state.dispatchStopped = true;
    render();
    notify(
      "Demo stop requested. No backend received it; no agents have been stopped. A real UI must show delivery failure or acknowledgement separately.",
    );
  } else if (target.id === "reset") {
    state.decision = null;
    state.dispatchStopped = false;
    state.configDraft = false;
    state.configApplied = false;
    state.intake = null;
    state.intakeDraft = null;
    state.configRequest = "";
    state.configValues = null;
    render();
    notify("Local demonstration reset. No real factory state changed.");
  } else if (target.id === "undo-decision") {
    state.decision = null;
    render();
  } else if (target.id === "edit-intake") {
    const intakeDraft = state.intake;
    state.intake = null;
    render();
    const form = document.querySelector("#intake-form");
    form.elements.name.value = intakeDraft.name;
    form.elements.goal.value = intakeDraft.goal;
    form.elements.constraints.value = intakeDraft.constraints;
  } else if (target.id === "load-intake-example") {
    state.intake = null;
    state.intakeDraft = {
      name: "Customer portal",
      goal: "Build a customer portal where users can manage their profile and securely reset their password.",
      constraints:
        "Use the admitted repository. Keep changes isolated. No production deployment.",
    };
    render();
  } else if (target.id === "activate-demo") {
    state.configApplied = true;
    render();
    notify(
      "Local demo approval recorded. No durable command, configuration activation or worker acknowledgement occurred.",
    );
  } else if (target.id === "discard-config") {
    state.configDraft = false;
    state.configApplied = false;
    render();
    notify("Demo draft discarded. Current settings are unchanged.");
  }
});

document.addEventListener("submit", (event) => {
  event.preventDefault();
  if (event.target.id === "decision-form") {
    const data = new FormData(event.target);
    state.decision = String(data.get("decision"));
    render(true);
  } else if (event.target.id === "config-form") {
    const request = document.querySelector("#config-request").value.trim();
    state.configRequest = request;
    const parsed = parseDemoRequest(request);
    if (parsed.error) {
      state.configDraft = false;
      state.configValues = null;
      document.querySelector("#config-result").textContent = parsed.error;
      return;
    }
    state.configValues = parsed;
    state.configDraft = true;
    state.configApplied = false;
    document.querySelector("#config-result").innerHTML = configResult();
  } else if (event.target.id === "intake-form") {
    const data = new FormData(event.target);
    state.intake = {
      name: String(data.get("name")),
      goal: String(data.get("goal")),
      constraints: String(data.get("constraints")),
    };
    render(true);
  } else if (event.target.id === "intake-answer") {
    const data = new FormData(event.target);
    state.intake.answer = String(data.get("answer"));
    render(true);
  }
});

document.addEventListener("input", (event) => {
  if (event.target.form?.id === "intake-form") {
    const form = event.target.form;
    state.intakeDraft = {
      name: form.elements.name.value,
      goal: form.elements.goal.value,
      constraints: form.elements.constraints.value,
    };
    return;
  }
  if (event.target.id !== "config-request") return;
  state.configRequest = event.target.value;
  if (!state.configDraft) return;
  state.configDraft = false;
  state.configApplied = false;
  state.configValues = null;
  document.querySelector("#config-result").textContent =
    "Request changed. Preview the new draft before reviewing or approving it.";
});

function restoreView() {
  const view = location.hash.slice(1);
  state.view = [
    "overview",
    "intake",
    "loop",
    "decisions",
    "configure",
    "hermes",
    "inventory",
    "reports",
  ].includes(view)
    ? view
    : "overview";
  render();
}

window.addEventListener("hashchange", () => {
  restoreView();
  workspace.focus({ preventScroll: true });
});
const initialConcept = new URLSearchParams(location.search).get("concept");
if (Object.hasOwn(directions, initialConcept)) state.concept = initialConcept;
state.theme = loadTheme();
restoreView();
document.querySelector("#theme-select").addEventListener("change", (event) => {
  state.theme = event.target.value;
  applyTheme();
  try {
    localStorage.setItem("factory-theme", state.theme);
  } catch {
    notify("Theme changed for this page, but browser storage is unavailable; it will not persist.");
  }
});

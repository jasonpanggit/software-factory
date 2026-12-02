import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";
import { Broker0 } from "./broker.mjs";

globalThis.fetch = async () => {
	throw new Error("Unexpected global fetch outside the synthetic Broker-0 transport");
};

const sourceRoot = process.env.PI_SOURCE_ROOT;
if (!sourceRoot) throw new Error("PI_SOURCE_ROOT must identify the pinned Pi source tree");

const source = (path) => import(pathToFileURL(join(sourceRoot, path)).href);
const [{ githubCopilotOAuth }, { GITHUB_COPILOT_MODELS }, { normalizeContext }, completionsAdapter, responsesAdapter, anthropicAdapter] = await Promise.all([
	source("auth/oauth/github-copilot.ts"),
	source("providers/github-copilot.models.ts"),
	source("utils/transcript.ts"),
	source("api/openai-completions.ts"),
	source("api/openai-responses.ts"),
	source("api/anthropic-messages.ts"),
]);
const modelId = Object.keys(GITHUB_COPILOT_MODELS)[0];
if (!modelId) throw new Error("Pinned Pi source has no Copilot models to use in the synthetic fixture");
const anthropicModelId = "claude-haiku-4.5";
const responsesModelId = "gpt-5.6-sol";
if (!GITHUB_COPILOT_MODELS[anthropicModelId]) {
	throw new Error("Pinned Pi source has no Claude model for the synthetic Anthropic fixture");
}
const prompt = "synthetic prompt";
const routes = [
	{ host: "github.com", path: "/login/device/code", method: "POST", kind: "oauth" },
	{ host: "github.com", path: "/login/oauth/access_token", method: "POST", kind: "oauth" },
	{ host: "api.github.com", path: "/copilot_internal/v2/token", method: "GET", kind: "token" },
	{ host: "$copilot-api", path: "/models", method: "GET", kind: "catalog" },
	{ host: "$copilot-api", path: "/chat/completions", method: "POST", kind: "inference" },
];
const anthropicRoutes = [
	...routes.filter(({ kind }) => kind !== "inference"),
	{ host: "$copilot-api", path: "/v1/messages", method: "POST", kind: "inference" },
];
const responsesRoutes = [
	...routes.filter(({ kind }) => kind !== "inference"),
	{ host: "$copilot-api", path: "/responses", method: "POST", kind: "inference" },
];

function jsonResponse(value) {
	return Response.json(value);
}

function sse() {
	const chunks = [
		{ id: "synthetic", object: "chat.completion.chunk", created: 0, model: modelId, choices: [{ index: 0, delta: { role: "assistant", content: "synthetic answer" }, finish_reason: null }] },
		{ id: "synthetic", object: "chat.completion.chunk", created: 0, model: modelId, choices: [{ index: 0, delta: {}, finish_reason: "stop" }], usage: { prompt_tokens: 2, completion_tokens: 2, total_tokens: 4 } },
	];
	return new Response(chunks.map((chunk) => `data: ${JSON.stringify(chunk)}\n\n`).join("") + "data: [DONE]\n\n", {
		status: 200,
		headers: { "content-type": "text/event-stream" },
	});
}

function anthropicSse() {
	const events = [
		{ type: "message_start", message: { id: "synthetic", type: "message", role: "assistant", model: anthropicModelId, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 2, output_tokens: 0 } } },
		{ type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
		{ type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "synthetic answer" } },
		{ type: "content_block_stop", index: 0 },
		{ type: "message_delta", delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 2 } },
		{ type: "message_stop" },
	];
	return new Response(events.map((event) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join(""), {
		status: 200,
		headers: { "content-type": "text/event-stream" },
	});
}

function responsesSse() {
	const events = [
		{ type: "response.output_item.added", output_index: 0, item: { id: "item", type: "message", role: "assistant", content: [] } },
		{ type: "response.content_part.added", item_id: "item", output_index: 0, content_index: 0, part: { type: "output_text", text: "", annotations: [] } },
		{ type: "response.output_text.delta", item_id: "item", output_index: 0, content_index: 0, delta: "synthetic answer" },
		{ type: "response.completed", response: { id: "response", status: "completed" } },
	];
	return new Response(events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join(""), {
		status: 200,
		headers: { "content-type": "text/event-stream" },
	});
}

function createBroker(catalogState, { models = [{ id: modelId }], configuredRoutes = routes } = {}) {
	const directory = mkdtempSync(join(tmpdir(), "broker0-pi-integration-"));
	const transported = [];
	const broker = new Broker0({
		databasePath: join(directory, "ledger.sqlite"),
		runId: "pi-synthetic-integration",
		deadlineAtMs: Date.now() + 60_000,
		maxTotalRequests: 20,
		routes: configuredRoutes,
		syntheticPrompt: prompt,
		transport: async (input, init) => {
			const request = input instanceof Request ? input : new Request(input, init);
			transported.push({
				method: request.method,
				path: new URL(request.url).pathname,
				body: request.method === "POST" ? await request.clone().text() : undefined,
				authorization: request.headers.get("authorization"),
				headers: Object.fromEntries(
					[
						"user-agent",
						"editor-version",
						"editor-plugin-version",
						"copilot-integration-id",
						"x-initiator",
						"openai-intent",
					]
						.map((name) => [name, request.headers.get(name)])
						.filter(([, value]) => value !== null),
				),
			});
			const path = new URL(request.url).pathname;
			if (path === "/login/device/code") {
				return jsonResponse({
					device_code: "synthetic-device-code",
					user_code: "SYNTHETIC",
					verification_uri: "https://github.com/login/device",
					interval: 1,
					expires_in: 60,
				});
			}
			if (path === "/login/oauth/access_token") return jsonResponse({ access_token: "synthetic-github-access-token" });
			if (path === "/copilot_internal/v2/token") {
				return jsonResponse({
					token: "synthetic;proxy-ep=proxy.individual.githubcopilot.com;",
					expires_at: Math.floor(Date.now() / 1000) + 3600,
				});
			}
			if (path === "/models") {
				return jsonResponse({
					data: models.map(({ id, supported_endpoints }) => ({
						id,
						model_picker_enabled: true,
						policy: { state: catalogState },
						capabilities: { type: "chat" },
						supported_endpoints,
					})),
				});
			}
			if (path === "/chat/completions") return sse();
			if (path === "/responses") return responsesSse();
			if (path === "/v1/messages") return anthropicSse();
			throw new Error(`Unexpected synthetic transport request: ${request.method} ${path}`);
		},
	});
	return { broker, directory, transported };
}

function interaction(signal) {
	return { prompt: async () => "", notify: () => {}, signal };
}

async function loginWithBroker(broker) {
	const originalFetch = globalThis.fetch;
	globalThis.fetch = broker.fetch.bind(broker);
	try {
		return await githubCopilotOAuth.login(interaction(new AbortController().signal));
	} finally {
		globalThis.fetch = originalFetch;
	}
}

test("pinned Pi OAuth cannot enable an unconfigured model through Broker-0", async () => {
	const { broker, directory, transported } = createBroker("unconfigured");
	try {
		const credential = await loginWithBroker(broker);
		assert.ok(credential.availableModelIds.includes(modelId));
		assert.equal(broker.snapshot().denials.some(({ reason }) => reason === "model_policy_mutation"), true);
		assert.equal(transported.some(({ path }) => path.endsWith("/policy")), false);
		assert.equal(
			broker.snapshot().attempts.length,
			transported.length,
			"every transported OAuth/catalog request must have a durable reservation",
		);
		assert.throws(() => broker.selectModel(modelId), /already-enabled model for its inference route/u);
		assert.equal(broker.snapshot().attempts.some(({ kind }) => kind === "inference"), false);
	} finally {
		broker.close();
		rmSync(directory, { recursive: true, force: true });
	}
});

test("pinned Pi OAuth and Completions adapter use the single approved Broker-0 inference slot", async () => {
	const { broker, directory, transported } = createBroker("enabled");
	try {
		const credential = await loginWithBroker(broker);
		assert.ok(credential.availableModelIds.includes(modelId));
		assert.equal(broker.snapshot().catalog[0].capability_type, "chat");
		broker.selectModel(modelId);

		const model = {
			id: modelId,
			name: modelId,
			api: "openai-completions",
			provider: "github-copilot",
			baseUrl: "https://api.individual.githubcopilot.com",
			reasoning: false,
			input: ["text"],
			cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
			contextWindow: 8192,
			maxTokens: 32,
		};
		const context = normalizeContext({
			messages: [{ role: "user", content: prompt, timestamp: 1 }],
		});

		const inferenceBodies = [];
		const result = await completionsAdapter.stream(model, context, {
			apiKey: "synthetic-only",
			fetch: async (input, init) => {
				const request = input instanceof Request ? input : new Request(input, init);
				inferenceBodies.push(JSON.parse(await request.clone().text()));
				return broker.fetch(input, init);
			},
			maxRetries: 0,
			onPayload: (params) => ({ ...params, max_tokens: 32 }),
		}).result();

		assert.equal(result.stopReason, "stop", `${result.errorMessage}; payload=${JSON.stringify(inferenceBodies[0])}`);
		assert.deepEqual(result.content.filter((part) => part.type === "text").map((part) => part.text), ["synthetic answer"]);
		assert.equal(transported.filter(({ path }) => path === "/chat/completions").length, 1);
		assert.equal(broker.snapshot().attempts.filter(({ kind }) => kind === "inference").length, 1);
		assert.equal(broker.snapshot().attempts.length, transported.length);
		assert.equal(JSON.stringify(broker.snapshot()).includes("synthetic-github-access-token"), false);
		assert.equal(JSON.stringify(broker.snapshot()).includes("synthetic-only"), false);
	} finally {
		broker.close();
		rmSync(directory, { recursive: true, force: true });
	}
});

test("Broker-0 admits a synthetic MAI-labeled Completions binding only when the catalog confirms it", async () => {
	const id = "mai-code-2-flash";
	const { broker, directory, transported } = createBroker("enabled", {
		models: [{ id, supported_endpoints: ["/chat/completions"] }],
	});
	try {
		const credential = await loginWithBroker(broker);
		assert.ok(credential.availableModelIds.includes(id));
		broker.selectModel(id);
		const model = {
			id, name: id, api: "openai-completions", provider: "github-copilot",
			baseUrl: "https://api.individual.githubcopilot.com", reasoning: false,
			input: ["text"], cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
			contextWindow: 8192, maxTokens: 32,
		};
		const context = normalizeContext({ messages: [{ role: "user", content: prompt, timestamp: 1 }] });
		const result = await completionsAdapter.stream(model, context, {
			apiKey: "synthetic-only",
			fetch: broker.fetch.bind(broker),
			maxRetries: 0,
			onPayload: (params) => ({ ...params, max_tokens: 32 }),
		}).result();
		assert.equal(result.stopReason, "stop", result.errorMessage);
		assert.equal(transported.filter(({ path }) => path === "/chat/completions").length, 1);
		assert.equal(broker.snapshot().attempts.filter(({ kind }) => kind === "inference").length, 1);
	} finally {
		broker.close();
		rmSync(directory, { recursive: true, force: true });
	}
});

test("pinned Pi OAuth and Responses adapter use the single approved GPT-5.6 Broker-0 inference slot", async () => {
	const id = responsesModelId;
	const { broker, directory, transported } = createBroker("enabled", {
		models: [{ id, supported_endpoints: ["/responses"] }],
		configuredRoutes: responsesRoutes,
	});
	try {
		const credential = await loginWithBroker(broker);
		assert.ok(credential.availableModelIds.includes(id));
		broker.selectModel(id);
		const model = {
			...GITHUB_COPILOT_MODELS[id],
			baseUrl: "https://api.individual.githubcopilot.com",
			maxTokens: 128,
		};
		assert.equal(model.api, "openai-responses");
		assert.equal(model.headers["Copilot-Integration-Id"], "vscode-chat");
		const context = normalizeContext({ messages: [{ role: "user", content: prompt, timestamp: 1 }] });
		const observedBodies = [];
		const result = await responsesAdapter.stream(model, context, {
			apiKey: "synthetic-only",
			fetch: async (input, init) => {
				const request = input instanceof Request ? input : new Request(input, init);
				observedBodies.push(await request.clone().text());
				return broker.fetch(input, init);
			},
			maxRetries: 0,
			maxTokens: 128,
			cacheRetention: "none",
		}).result();
		assert.equal(result.stopReason, "stop", result.errorMessage);
		assert.deepEqual(result.content.filter((part) => part.type === "text").map((part) => part.text), ["synthetic answer"]);
		assert.equal(observedBodies.length, 1);
		assert.deepEqual(JSON.parse(observedBodies[0]), {
			model: id,
			input: [{ role: "user", content: [{ type: "input_text", text: prompt }] }],
			stream: true,
			store: false,
			max_output_tokens: 128,
		});
		assert.equal(transported.filter(({ path }) => path === "/responses").length, 1);
		const inference = transported.find(({ path }) => path === "/responses");
		assert.deepEqual(inference.headers, {
			"user-agent": "GitHubCopilotChat/0.35.0",
			"editor-version": "vscode/1.107.0",
			"editor-plugin-version": "copilot-chat/0.35.0",
			"copilot-integration-id": "vscode-chat",
			"x-initiator": "user",
			"openai-intent": "conversation-edits",
		});
		assert.equal(broker.snapshot().attempts.filter(({ kind }) => kind === "inference").length, 1);
	} finally {
		broker.close();
		rmSync(directory, { recursive: true, force: true });
	}
});

test("pinned Pi Anthropic Messages uses the single approved Claude Broker-0 inference slot", async () => {
	const { broker, directory, transported } = createBroker("enabled", {
		models: [{ id: anthropicModelId }],
		configuredRoutes: anthropicRoutes,
	});
	try {
		const credential = await loginWithBroker(broker);
		assert.ok(credential.availableModelIds.includes(anthropicModelId));
		assert.equal(broker.snapshot().catalog[0].policy_state, "enabled");
		broker.selectModel(anthropicModelId);

		const model = {
			id: anthropicModelId,
			name: anthropicModelId,
			api: "anthropic-messages",
			provider: "github-copilot",
			baseUrl: "https://api.individual.githubcopilot.com",
			reasoning: false,
			input: ["text"],
			cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
			contextWindow: 8192,
			maxTokens: 32,
		};
		const context = normalizeContext({
			messages: [{ role: "user", content: prompt, timestamp: 1 }],
		});
		const inferenceBodies = [];
		const result = await anthropicAdapter.stream(model, context, {
			apiKey: "synthetic-only",
			fetch: async (input, init) => {
				const request = input instanceof Request ? input : new Request(input, init);
				inferenceBodies.push(JSON.parse(await request.clone().text()));
				return broker.fetch(input, init);
			},
			maxRetries: 0,
			cacheRetention: "none",
			onPayload: (params) => ({ ...params, max_tokens: 32 }),
		}).result();

		assert.equal(result.stopReason, "stop", `${result.errorMessage}; payload=${JSON.stringify(inferenceBodies[0])}`);
		assert.deepEqual(result.content.filter((part) => part.type === "text").map((part) => part.text), ["synthetic answer"]);
		assert.equal(transported.filter(({ path }) => path === "/v1/messages").length, 1);
		assert.equal(broker.snapshot().attempts.filter(({ kind }) => kind === "inference").length, 1);
		assert.equal(broker.snapshot().attempts.length, transported.length);
		assert.equal(JSON.stringify(broker.snapshot()).includes("synthetic-github-access-token"), false);
		assert.equal(JSON.stringify(broker.snapshot()).includes("synthetic-only"), false);
	} finally {
		broker.close();
		rmSync(directory, { recursive: true, force: true });
	}
});

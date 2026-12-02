import assert from "node:assert/strict";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";

const root = process.env.PI_SOURCE_ROOT;
if (!root) throw new Error("PI_SOURCE_ROOT must identify the pinned Pi source directory");

globalThis.fetch = async () => {
	throw new Error("Unexpected global fetch: only the synthetic injected transport is allowed");
};

const source = (path) => import(pathToFileURL(join(root, path)).href);
const adapters = [
	{ api: "openai-completions", module: await source("api/openai-completions.ts"), path: "/chat/completions" },
	{ api: "openai-responses", module: await source("api/openai-responses.ts"), path: "/responses" },
	{ api: "anthropic-messages", module: await source("api/anthropic-messages.ts"), path: "/v1/messages" },
];
const { normalizeContext } = await source("utils/transcript.ts");
const { InMemoryCredentialStore } = await source("auth/credential-store.ts");
const { resolveProviderAuth } = await source("auth/resolve.ts");

function model(api) {
	return {
		id: "synthetic-model",
		name: "Synthetic model",
		api,
		provider: "github-copilot",
		baseUrl: "https://synthetic.invalid",
		reasoning: false,
		input: ["text"],
		cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
		contextWindow: 8192,
		maxTokens: 100,
	};
}

const context = normalizeContext({
	messages: [{ role: "user", content: "synthetic prompt", timestamp: 1 }],
});

function sse(events, named = false) {
	return new Response(
		events.map((event) => `${named ? `event: ${event.type}\n` : ""}data: ${JSON.stringify(event)}\n\n`).join(""),
		{ status: 200, headers: { "content-type": "text/event-stream" } },
	);
}

function success(api, includeUsage = true) {
	if (api === "openai-completions") {
		return sse([
			{ id: "synthetic", object: "chat.completion.chunk", created: 0, model: "synthetic-model", choices: [{ index: 0, delta: { role: "assistant", content: "synthetic answer" }, finish_reason: null }] },
			{ id: "synthetic", object: "chat.completion.chunk", created: 0, model: "synthetic-model", choices: [{ index: 0, delta: {}, finish_reason: "stop" }], ...(includeUsage ? { usage: { prompt_tokens: 3, completion_tokens: 2, total_tokens: 5 } } : {}) },
		]);
	}
	if (api === "openai-responses") {
		return sse([
			{ type: "response.output_item.added", output_index: 0, item: { id: "item", type: "message", role: "assistant", content: [] } },
			{ type: "response.content_part.added", item_id: "item", output_index: 0, content_index: 0, part: { type: "output_text", text: "", annotations: [] } },
			{ type: "response.output_text.delta", item_id: "item", output_index: 0, content_index: 0, delta: "synthetic answer" },
			{ type: "response.completed", response: { id: "response", status: "completed", ...(includeUsage ? { usage: { input_tokens: 3, output_tokens: 2, total_tokens: 5, input_tokens_details: { cached_tokens: 0 } } } : {}) } },
		]);
	}
	return sse([
		{ type: "message_start", message: { id: "message", model: "synthetic-model", usage: { input_tokens: 3, output_tokens: 0 } } },
		{ type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
		{ type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "synthetic answer" } },
		{ type: "content_block_stop", index: 0 },
		{ type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 2 } },
		{ type: "message_stop" },
	], true);
}

function fakeTransport(api, { failFirst = false, deny = false, includeUsage = true, responder } = {}) {
	const admissions = [];
	const sent = [];
	return {
		admissions,
		sent,
		fetch: async (input, init = {}) => {
			const request = input instanceof Request ? input : new Request(input, init);
			const payload = JSON.parse(await request.clone().text());
			const info = { url: request.url, method: request.method, payload };
			admissions.push(info);
			if (deny) throw new Error("synthetic admission denied");
			sent.push(info);
			if (failFirst && sent.length === 1) {
				return Response.json(
					{ type: "error", error: { type: "rate_limit_error", message: "synthetic 429" } },
					{ status: 429, headers: { "retry-after-ms": "0" } },
				);
			}
			return responder ? responder(sent.length) : success(api, includeUsage);
		},
	};
}

function toolCall(api) {
	const call = { id: "call_1", name: "read_file", arguments: '{"path":"example.txt"}' };
	if (api === "openai-completions") {
		return sse([
			{ id: "synthetic", object: "chat.completion.chunk", created: 0, model: "synthetic-model", choices: [{ index: 0, delta: { tool_calls: [{ index: 0, id: call.id, type: "function", function: { name: call.name, arguments: '{"path":' } }] }, finish_reason: null }] },
			{ id: "synthetic", object: "chat.completion.chunk", created: 0, model: "synthetic-model", choices: [{ index: 0, delta: { tool_calls: [{ index: 0, function: { arguments: '"example.txt"}' } }] }, finish_reason: null }] },
			{ id: "synthetic", object: "chat.completion.chunk", created: 0, model: "synthetic-model", choices: [{ index: 0, delta: {}, finish_reason: "tool_calls" }] },
		]);
	}
	if (api === "openai-responses") {
		const item = { type: "function_call", id: "fc_1", call_id: call.id, name: call.name, arguments: "" };
		return sse([
			{ type: "response.output_item.added", output_index: 0, item },
			{ type: "response.function_call_arguments.delta", item_id: item.id, output_index: 0, delta: '{"path":' },
			{ type: "response.function_call_arguments.delta", item_id: item.id, output_index: 0, delta: '"example.txt"}' },
			{ type: "response.output_item.done", output_index: 0, item: { ...item, arguments: call.arguments } },
			{ type: "response.completed", response: { id: "response", status: "completed" } },
		]);
	}
	return sse([
		{ type: "message_start", message: { id: "message", model: "synthetic-model", usage: { input_tokens: 3, output_tokens: 0 } } },
		{ type: "content_block_start", index: 0, content_block: { type: "tool_use", id: call.id, name: call.name, input: {} } },
		{ type: "content_block_delta", index: 0, delta: { type: "input_json_delta", partial_json: '{"path":' } },
		{ type: "content_block_delta", index: 0, delta: { type: "input_json_delta", partial_json: '"example.txt"}' } },
		{ type: "content_block_stop", index: 0 },
		{ type: "message_delta", delta: { stop_reason: "tool_use" }, usage: { output_tokens: 2 } },
		{ type: "message_stop" },
	], true);
}

for (const adapter of adapters) {
	test(`${adapter.api}: one admission per attempt across a retry`, async () => {
		const fixture = fakeTransport(adapter.api, { failFirst: true });
		let payloadCallbacks = 0;
		const responses = [];
		const result = await adapter.module.stream(model(adapter.api), context, {
			apiKey: "synthetic-only",
			fetch: fixture.fetch,
			maxRetries: 1,
			onPayload: () => { payloadCallbacks += 1; },
			onResponse: (response) => responses.push(response.status),
		}).result();

		assert.equal(result.stopReason, "stop", result.errorMessage);
		assert.deepEqual(result.content.filter((part) => part.type === "text").map((part) => part.text), ["synthetic answer"]);
		assert.equal(fixture.admissions.length, 2);
		assert.equal(fixture.sent.length, 2);
		assert.equal(payloadCallbacks, 1);
		assert.deepEqual(responses, [429, 200]);
		assert.ok(fixture.sent.every((request) => new URL(request.url).pathname === adapter.path));
		assert.ok(fixture.sent.every((request) => request.method === "POST" && request.payload.model === "synthetic-model"));
		assert.equal(result.usage.input, 3);
		assert.equal(result.usage.output, 2);
	});

	test(`${adapter.api}: denied admission does not dispatch`, async () => {
		const fixture = fakeTransport(adapter.api, { deny: true });
		const result = await adapter.module.stream(model(adapter.api), context, {
			apiKey: "synthetic-only",
			fetch: fixture.fetch,
			maxRetries: 0,
		}).result();
		assert.equal(result.stopReason, "error");
		assert.equal(fixture.admissions.length, 1);
		assert.equal(fixture.sent.length, 0);
	});

	test(`${adapter.api}: pre-aborted request does not dispatch`, async () => {
		const fixture = fakeTransport(adapter.api);
		const controller = new AbortController();
		controller.abort();
		const result = await adapter.module.stream(model(adapter.api), context, {
			apiKey: "synthetic-only",
			fetch: fixture.fetch,
			maxRetries: 0,
			signal: controller.signal,
		}).result();
		assert.equal(result.stopReason, "aborted");
		assert.equal(fixture.sent.length, 0);
	});

	test(`${adapter.api}: fragmented tool call and tool result survive a second turn`, async () => {
		const fixture = fakeTransport(adapter.api, {
			responder: (count) => count === 1 ? toolCall(adapter.api) : success(adapter.api),
		});
		const tools = [{
			name: "read_file",
			description: "Read a synthetic file",
			parameters: { type: "object", properties: { path: { type: "string" } }, required: ["path"] },
		}];
		const first = await adapter.module.stream(model(adapter.api), normalizeContext({ messages: context.messages, tools }), {
			apiKey: "synthetic-only", fetch: fixture.fetch, maxRetries: 0,
		}).result();
		assert.equal(first.stopReason, "toolUse", first.errorMessage);
		const call = first.content.find((part) => part.type === "toolCall");
		assert.ok(call);
		assert.equal(call.name, "read_file");
		assert.match(call.id, /^call_1(?:\|fc_1)?$/u);
		assert.deepEqual(call.arguments, { path: "example.txt" });

		const toolResult = {
			role: "toolResult",
			toolCallId: call.id,
			toolName: call.name,
			content: [{ type: "text", text: "synthetic file contents" }],
			isError: false,
			timestamp: 2,
		};
		const second = await adapter.module.stream(model(adapter.api), normalizeContext({
			messages: [...context.messages, first, toolResult], tools,
		}), { apiKey: "synthetic-only", fetch: fixture.fetch, maxRetries: 0 }).result();
		assert.equal(second.stopReason, "stop", second.errorMessage);
		assert.equal(fixture.sent.length, 2);
		const secondBody = JSON.stringify(fixture.sent[1].payload);
		assert.ok(secondBody.includes("call_1"));
		assert.ok(secondBody.includes("synthetic file contents"));
	});
}

for (const adapter of adapters.filter(({ api }) => api.startsWith("openai-"))) {
	test(`${adapter.api}: missing usage remains indistinguishable from zero in Pi result`, async () => {
		const fixture = fakeTransport(adapter.api, { includeUsage: false });
		const result = await adapter.module.stream(model(adapter.api), context, {
			apiKey: "synthetic-only",
			fetch: fixture.fetch,
			maxRetries: 0,
		}).result();
		assert.equal(result.stopReason, "stop", result.errorMessage);
		assert.equal(result.usage.totalTokens, 0);
		assert.equal(result.usage.input, 0);
		assert.equal(result.usage.output, 0);
	});
}

test("Anthropic preferred-strict fallback makes two admitted requests even with maxRetries zero", async () => {
	const adapter = adapters.find(({ api }) => api === "anthropic-messages");
	const fixture = fakeTransport(adapter.api, {
		responder: (count) => count === 1
			? Response.json(
				{ type: "error", error: { type: "invalid_request_error", message: "The compiled grammar is too large" } },
				{ status: 400 },
			)
			: success(adapter.api),
	});
	const tools = [{
		name: "read_file",
		description: "Read a synthetic file",
		parameters: { type: "object", properties: { path: { type: "string" } }, required: ["path"] },
		constrainedSampling: { type: "json_schema", strict: "prefer" },
	}];
	const result = await adapter.module.stream(
		{ ...model(adapter.api), compat: { supportsStrictTools: true } },
		normalizeContext({ messages: context.messages, tools }),
		{ apiKey: "synthetic-only", fetch: fixture.fetch, maxRetries: 0 },
	).result();

	assert.equal(result.stopReason, "stop", result.errorMessage);
	assert.equal(fixture.admissions.length, 2);
	assert.equal(fixture.sent.length, 2);
	assert.equal(fixture.sent[0].payload.tools[0].strict, true);
	assert.equal(fixture.sent[1].payload.tools[0].strict, undefined);
	assert.equal(result.diagnostics[0].type, "anthropic_strict_tools_fallback");
});

test("Anthropic required-strict tools do not take the preferred-strict fallback", async () => {
	const adapter = adapters.find(({ api }) => api === "anthropic-messages");
	const fixture = fakeTransport(adapter.api, {
		responder: () => Response.json(
			{ type: "error", error: { type: "invalid_request_error", message: "The compiled grammar is too large" } },
			{ status: 400 },
		),
	});
	const tools = [{
		name: "read_file",
		description: "Read a synthetic file",
		parameters: { type: "object", properties: { path: { type: "string" } }, required: ["path"] },
		constrainedSampling: { type: "json_schema", strict: "require" },
	}];
	const result = await adapter.module.stream(
		{ ...model(adapter.api), compat: { supportsStrictTools: true } },
		normalizeContext({ messages: context.messages, tools }),
		{ apiKey: "synthetic-only", fetch: fixture.fetch, maxRetries: 0 },
	).result();

	assert.equal(result.stopReason, "error");
	assert.equal(fixture.admissions.length, 1);
	assert.equal(fixture.sent.length, 1);
	assert.equal(fixture.sent[0].payload.tools[0].strict, true);
});

test("Anthropic thread fallback resends after a rejected continuation with maxRetries zero", async () => {
	const adapter = adapters.find(({ api }) => api === "anthropic-messages");
	const fixture = fakeTransport(adapter.api, {
		responder: (count) => count === 2
			? Response.json(
				{ type: "error", error: { type: "not_found_error", message: "synthetic thread rejected", details: { error_code: "thread_not_found" } } },
				{ status: 404 },
			)
			: success(adapter.api),
	});
	const threadModel = { ...model(adapter.api), compat: { supportsMessageThreads: true } };
	let payloads = 0;
	const options = {
		apiKey: "synthetic-only", fetch: fixture.fetch, maxRetries: 0,
		sessionId: "synthetic-thread-session", onPayload: () => { payloads += 1; },
	};
	const first = await adapter.module.stream(threadModel, context, options).result();
	assert.equal(first.stopReason, "stop", first.errorMessage);
	const secondContext = normalizeContext({
		messages: [...context.messages, first, { role: "user", content: "synthetic follow-up", timestamp: 2 }],
	});
	const second = await adapter.module.stream(threadModel, secondContext, options).result();

	assert.equal(second.stopReason, "stop", second.errorMessage);
	assert.equal(fixture.sent.length, 3);
	assert.equal(fixture.admissions.length, 3);
	assert.equal(payloads, 2);
	assert.equal(fixture.sent[0].payload.thread.type, "create");
	assert.equal(fixture.sent[1].payload.thread.type, "continue");
	assert.equal(fixture.sent[2].payload.thread.type, "create");
	assert.equal(second.diagnostics[0].type, "anthropic_thread_fallback");
});

test("disabling Anthropic continuation prevents thread resend in the same fixture", async () => {
	const adapter = adapters.find(({ api }) => api === "anthropic-messages");
	const fixture = fakeTransport(adapter.api, {
		responder: (count) => count === 2
			? Response.json(
				{ type: "error", error: { type: "not_found_error", message: "synthetic thread rejected", details: { error_code: "thread_not_found" } } },
				{ status: 404 },
			)
			: success(adapter.api),
	});
	const threadModel = { ...model(adapter.api), compat: { supportsMessageThreads: true } };
	const options = {
		apiKey: "synthetic-only", fetch: fixture.fetch, maxRetries: 0,
		sessionId: "synthetic-thread-disabled", disableContinuation: true,
	};
	const first = await adapter.module.stream(threadModel, context, options).result();
	assert.equal(first.stopReason, "stop", first.errorMessage);
	const second = await adapter.module.stream(threadModel, normalizeContext({
		messages: [...context.messages, first, { role: "user", content: "synthetic follow-up", timestamp: 2 }],
	}), options).result();

	assert.equal(second.stopReason, "error");
	assert.equal(fixture.sent.length, 2);
	assert.equal(fixture.admissions.length, 2);
	assert.equal(fixture.sent[0].payload.thread, undefined);
	assert.equal(fixture.sent[1].payload.thread, undefined);
});

test("injected in-memory credential store serializes concurrent refreshes", async () => {
	const store = new InMemoryCredentialStore();
	const providerId = "synthetic-provider";
	const oldCredential = { type: "oauth", access: "synthetic-old", refresh: "synthetic-refresh", expires: 0 };
	await store.modify(providerId, async () => oldCredential);
	let refreshes = 0;
	const provider = {
		id: providerId,
		auth: {
			oauth: {
				refresh: async (old) => {
					refreshes += 1;
					await new Promise((resolve) => setTimeout(resolve, 5));
					return { ...old, access: "synthetic-new", expires: Date.now() + 3600000 };
				},
				toAuth: async (credential) => ({ apiKey: credential.access }),
			},
		},
	};
	const context = { env: async () => undefined, fileExists: async () => false };
	const results = await Promise.all(Array.from({ length: 8 }, () => resolveProviderAuth(provider, store, context)));
	assert.equal(refreshes, 1);
	assert.ok(results.every((result) => result.auth.apiKey === "synthetic-new"));
	assert.equal((await store.read(providerId)).access, "synthetic-new");
	assert.deepEqual(await store.list(), [{ providerId, type: "oauth" }]);
});

test("failed refresh does not fall back to ambient credentials", async () => {
	const store = new InMemoryCredentialStore();
	await store.modify("synthetic-provider", async () => ({
		type: "oauth", access: "synthetic-old", refresh: "synthetic-refresh", expires: 0,
	}));
	let fallbackCalls = 0;
	const provider = {
		id: "synthetic-provider",
		auth: {
			oauth: {
				refresh: async () => { throw new Error("synthetic refresh failed"); },
				toAuth: async () => { throw new Error("must not derive stale auth"); },
			},
			apiKey: { resolve: async () => { fallbackCalls += 1; return { auth: { apiKey: "synthetic-fallback" } }; } },
		},
	};
	await assert.rejects(
		resolveProviderAuth(provider, store, { env: async () => "synthetic-fallback", fileExists: async () => false }),
		/OAuth refresh failed/u,
	);
	assert.equal(fallbackCalls, 0);
});

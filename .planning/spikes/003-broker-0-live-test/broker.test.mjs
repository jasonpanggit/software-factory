import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { Broker0, summarizeInferenceError } from "./broker.mjs";

const modelId = "gpt-4.1";
const prompt = "Reply with exactly: broker-0 bounded probe.";
const baseRoutes = [
	{ host: "github.com", path: "/login/device/code", method: "POST", kind: "oauth" },
	{ host: "github.com", path: "/login/oauth/access_token", method: "POST", kind: "oauth" },
	{ host: "api.github.com", path: "/copilot_internal/v2/token", method: "GET", kind: "token" },
	{ host: "$copilot-api", path: "/models", method: "GET", kind: "catalog" },
	{ host: "$copilot-api", path: "/chat/completions", method: "POST", kind: "inference" },
];
const anthropicRoutes = [
	...baseRoutes.filter(({ kind }) => kind !== "inference"),
	{ host: "$copilot-api", path: "/v1/messages", method: "POST", kind: "inference" },
];
const responsesRoutes = [
	...baseRoutes.filter(({ kind }) => kind !== "inference"),
	{ host: "$copilot-api", path: "/responses", method: "POST", kind: "inference" },
];

function makeBroker({
	routes = baseRoutes,
	transport,
	now = () => Date.now(),
	maxTotalRequests = 20,
	catalogPolicy = "enabled",
	additionalModels = [],
} = {}) {
	const directory = mkdtempSync(join(tmpdir(), "broker0-test-"));
	const limitedTransport = async (input, init) => {
		const url = new URL(input instanceof Request ? input.url : input);
		if (url.pathname === "/copilot_internal/v2/token") {
			return Response.json({ token: "synthetic;proxy-ep=proxy.individual.githubcopilot.com;" });
		}
		if (url.pathname === "/models") {
			return new Response(JSON.stringify({
				data: [
					{
						id: modelId,
						model_picker_enabled: true,
						policy: { state: catalogPolicy },
						capabilities: { type: "chat" },
					},
					...additionalModels,
				],
			}), { status: 200, headers: { "content-type": "application/json" } });
		}
		return transport ? transport(input, init) : new Response("ok", { status: 200 });
	};
	const broker = new Broker0({
		databasePath: join(directory, "ledger.sqlite"),
		runId: "test-run",
		deadlineAtMs: now() + 60_000,
		maxTotalRequests,
		routes,
		syntheticPrompt: prompt,
		transport: limitedTransport,
		now,
	});
	let closed = false;
	return {
		broker,
		close() {
			broker.close();
			closed = true;
		},
		cleanup() {
			if (!closed) broker.close();
			rmSync(directory, { recursive: true, force: true });
		},
	};
}

async function selectTestModel(broker, selectedModelId = modelId) {
	await broker.fetch("https://api.github.com/copilot_internal/v2/token");
	await broker.fetch("https://api.individual.githubcopilot.com/models");
	broker.selectModel(selectedModelId);
}

function inferenceRequest({ body, headers = {} } = {}) {
	return [
		"https://api.individual.githubcopilot.com/chat/completions",
		{
			method: "POST",
			headers: { Authorization: "Bearer synthetic-secret", ...headers },
			body: body ?? JSON.stringify({
				model: modelId,
				messages: [{ role: "user", content: prompt }],
				max_tokens: 32,
				stream: true,
			}),
		},
	];
}

test("denies every model policy operation before transport", async () => {
	let sent = 0;
	const { broker, cleanup } = makeBroker({ transport: async () => { sent += 1; return new Response(); } });
	try {
		await assert.rejects(
			broker.fetch("https://api.individual.githubcopilot.com/models/synthetic-model/policy", {
				method: "POST",
				body: '{"state":"enabled"}',
			}),
			/model_policy_mutation/u,
		);
		assert.equal(sent, 0);
		assert.equal(broker.snapshot().attempts.length, 0);
		assert.equal(broker.snapshot().denials[0].reason, "model_policy_mutation");
	} finally {
		cleanup();
	}
});

test("blocks unapproved origins, methods, redirects, and non-HTTPS destinations", async () => {
	let sent = 0;
	let redirectMode;
	const { broker, cleanup } = makeBroker({
		transport: async (_input, init) => {
			sent += 1;
			redirectMode = init.redirect;
			if (init.redirect === "error") throw new TypeError("redirect rejected");
			return new Response(null, { status: 302 });
		},
	});
	try {
		await assert.rejects(broker.fetch("https://example.invalid/steal"), /route_not_allowlisted/u);
		await assert.rejects(broker.fetch("http://github.com/login/device/code", { method: "POST" }), /untrusted_origin/u);
		await assert.rejects(broker.fetch("https://github.com/login/device/code", { method: "POST" }), /redirect rejected/u);
		assert.equal(redirectMode, "error");
		assert.equal(sent, 1);
	} finally {
		cleanup();
	}
});

test("one physical inference is reserved before dispatch; retry cannot exceed the limit", async () => {
	let sent = 0;
	const { broker, cleanup } = makeBroker({
		transport: async () => {
			sent += 1;
			return new Response("rate limited", { status: 429 });
		},
	});
	try {
		await selectTestModel(broker);
		const response = await broker.fetch(...inferenceRequest());
		assert.equal(response.status, 429);
		await assert.rejects(broker.fetch(...inferenceRequest()), /physical inference limit reached/u);
		assert.equal(sent, 1);
		assert.equal(broker.snapshot().attempts.filter(({ kind }) => kind === "inference").length, 1);
		assert.equal(broker.snapshot().attempts.find(({ kind }) => kind === "inference").state, "response");
	} finally {
		cleanup();
	}
});

test("uncertain transport failure consumes the reservation and is never retried", async () => {
	let sent = 0;
	const { broker, cleanup } = makeBroker({
		transport: async () => {
			sent += 1;
			throw new Error("synthetic transport failure");
		},
	});
	try {
		await selectTestModel(broker);
		await assert.rejects(broker.fetch(...inferenceRequest()), /synthetic transport failure/u);
		await assert.rejects(broker.fetch(...inferenceRequest()), /physical inference limit reached/u);
		assert.equal(sent, 1);
		assert.equal(broker.snapshot().attempts.find(({ kind }) => kind === "inference").state, "unknown");
	} finally {
		cleanup();
	}
});

test("concurrent admissions cannot reserve more than one inference", async () => {
	let sent = 0;
	const { broker, cleanup } = makeBroker({
		transport: async () => {
			sent += 1;
			await new Promise((resolve) => setTimeout(resolve, 5));
			return new Response("ok", { status: 200 });
		},
	});
	try {
		await selectTestModel(broker);
		const results = await Promise.allSettled([
			broker.fetch(...inferenceRequest()),
			broker.fetch(...inferenceRequest()),
		]);
		assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
		assert.equal(results.filter((result) => result.status === "rejected").length, 1);
		assert.equal(sent, 1);
		assert.equal(broker.snapshot().attempts.filter(({ kind }) => kind === "inference").length, 1);
	} finally {
		cleanup();
	}
});

test("rejects prompt, model, tools, extra content, and unbounded output", async () => {
	let sent = 0;
	const { broker, cleanup } = makeBroker({ transport: async () => { sent += 1; return new Response(); } });
	const base = {
		model: modelId,
		messages: [{ role: "user", content: prompt }],
		max_tokens: 32,
		stream: true,
	};
	try {
		await selectTestModel(broker);
		for (const body of [
			{ ...base, messages: [{ role: "user", content: "repository data" }] },
			{ ...base, model: "another-model" },
			{ ...base, tools: [{ type: "function" }] },
			{ ...base, max_tokens: 129 },
			{ ...base, system: "unapproved instructions" },
		]) {
			await assert.rejects(broker.fetch(...inferenceRequest({ body: JSON.stringify(body) })));
		}
		assert.equal(sent, 0);
		assert.equal(broker.snapshot().attempts.filter(({ kind }) => kind === "inference").length, 0);
	} finally {
		cleanup();
	}
});

test("refuses a model that the account catalog marks unconfigured", async () => {
	const { broker, cleanup } = makeBroker({ catalogPolicy: "unconfigured" });
	try {
		await broker.fetch("https://api.github.com/copilot_internal/v2/token");
		await broker.fetch("https://api.individual.githubcopilot.com/models");
		assert.throws(() => broker.selectModel(modelId), /already-enabled model for its inference route/u);
		await assert.rejects(broker.fetch(...inferenceRequest()), /model_not_confirmed_enabled/u);
		assert.equal(broker.snapshot().attempts.filter(({ kind }) => kind === "inference").length, 0);
	} finally {
		cleanup();
	}
});

test("refuses a Claude model for the OpenAI Completions probe", async () => {
	const { broker, cleanup } = makeBroker({
		additionalModels: [{
			id: "claude-haiku-4.5",
			model_picker_enabled: true,
			policy: { state: "enabled" },
			capabilities: { type: "chat" },
		}],
	});
	try {
		await broker.fetch("https://api.github.com/copilot_internal/v2/token");
		await broker.fetch("https://api.individual.githubcopilot.com/models");
		assert.equal(broker.snapshot().catalog.find(({ model_id }) => model_id === "claude-haiku-4.5").capability_type, "chat");
		assert.throws(
			() => broker.selectModel("claude-haiku-4.5"),
			/already-enabled model for its inference route/u,
		);
		assert.equal(broker.snapshot().run.selected_model_id, null);
	} finally {
		cleanup();
	}
});

test("records only known inference endpoints from the live catalog", async () => {
	const { broker, cleanup } = makeBroker({
		additionalModels: [{
			id: "test-model",
			model_picker_enabled: true,
			policy: { state: "enabled" },
			capabilities: { type: "chat" },
			supported_endpoints: ["/responses", "/chat/completions", "/v1/messages", "untrusted-value"],
		}],
	});
	try {
		await broker.fetch("https://api.github.com/copilot_internal/v2/token");
		await broker.fetch("https://api.individual.githubcopilot.com/models");
		const item = broker.snapshot().catalog.find(({ model_id }) => model_id === "test-model");
		assert.deepEqual(JSON.parse(item.supported_endpoints_json), ["/responses", "/chat/completions", "/v1/messages"]);
		assert.deepEqual(JSON.parse(broker.snapshot().catalog.find(({ model_id }) => model_id === modelId).supported_endpoints_json), []);
	} finally {
		cleanup();
	}
});

test("selects the MAI candidate only when the catalog confirms its Completions endpoint", async () => {
	for (const endpoints of [[], ["/responses"], ["/chat/completions"]]) {
		const { broker, cleanup } = makeBroker({
			additionalModels: [{
				id: "mai-code-2-flash",
				model_picker_enabled: true,
				policy: { state: "enabled" },
				capabilities: { type: "chat" },
				supported_endpoints: endpoints,
			}],
		});
		try {
			await broker.fetch("https://api.github.com/copilot_internal/v2/token");
			await broker.fetch("https://api.individual.githubcopilot.com/models");
			if (endpoints.includes("/chat/completions")) {
				broker.selectModel("mai-code-2-flash");
				assert.equal(broker.snapshot().run.selected_model_id, "mai-code-2-flash");
			} else {
				assert.throws(() => broker.selectModel("mai-code-2-flash"), /already-enabled model/u);
			}
		} finally {
			cleanup();
		}
	}
});

test("selects the GPT Responses model only when every current catalog condition is satisfied", async () => {
	const eligible = {
		id: "gpt-5.6-sol",
		model_picker_enabled: true,
		policy: { state: "enabled" },
		capabilities: { type: "chat" },
		supported_endpoints: ["/responses"],
	};
	for (const [model, accepted] of [
		[eligible, true],
		[{ ...eligible, id: "gpt-6-sol" }, false],
		[{ ...eligible, model_picker_enabled: false }, false],
		[{ ...eligible, policy: { state: "disabled" } }, false],
		[{ ...eligible, policy: {} }, false],
		[{ ...eligible, capabilities: { type: "embedding" } }, false],
		[{ ...eligible, supported_endpoints: ["/chat/completions"] }, false],
		[{ ...eligible, supported_endpoints: undefined }, false],
	]) {
		const { broker, cleanup } = makeBroker({ routes: responsesRoutes, additionalModels: [model] });
		try {
			await broker.fetch("https://api.github.com/copilot_internal/v2/token");
			await broker.fetch("https://api.individual.githubcopilot.com/models");
			if (accepted) {
				broker.selectModel(model.id);
				assert.equal(broker.snapshot().run.selected_model_id, model.id);
			} else {
				assert.throws(() => broker.selectModel(model.id), /already-enabled model/u);
			}
		} finally {
			cleanup();
		}
	}
});

test("admits only one exact bounded synthetic Responses request", async () => {
	let sent = 0;
	const { broker, cleanup } = makeBroker({
		routes: responsesRoutes,
		additionalModels: [{
			id: "gpt-5.6-sol",
			model_picker_enabled: true,
			policy: { state: "enabled" },
			capabilities: { type: "chat" },
			supported_endpoints: ["/responses"],
		}],
		transport: async () => {
			sent += 1;
			return new Response("synthetic response");
		},
	});
	const base = {
		model: "gpt-5.6-sol",
		input: [{ role: "user", content: [{ type: "input_text", text: prompt }] }],
		max_output_tokens: 128,
		stream: true,
		store: false,
	};
	const send = (body, url = "https://api.individual.githubcopilot.com/responses") =>
		broker.fetch(url, { method: "POST", body });
	try {
		await selectTestModel(broker, "gpt-5.6-sol");
		for (const value of [
			{ ...base, model: "gpt-6-sol" },
			{ ...base, input: [{ role: "user", content: [{ type: "input_text", text: "repository data" }] }] },
			{ ...base, input: [{ role: "system", content: [{ type: "input_text", text: prompt }] }] },
			{ ...base, input: [{ role: "user", content: [{ type: "input_image", text: prompt }] }] },
			{ ...base, input: [...base.input, ...base.input] },
			{ ...base, max_output_tokens: 15 },
			{ ...base, max_output_tokens: 129 },
			{ ...base, stream: false },
			{ ...base, store: true },
			{ ...base, store: undefined },
			{ ...base, tools: [{ type: "function" }] },
			{ ...base, previous_response_id: "unapproved" },
		]) {
			await assert.rejects(send(JSON.stringify(value)));
		}
		const duplicateModel = JSON.stringify(base).replace(
			'"model":"gpt-5.6-sol"',
			'"model":"other","model":"gpt-5.6-sol"',
		);
		await assert.rejects(send(duplicateModel), /non-canonical/u);
		await assert.rejects(send(JSON.stringify(base), "https://api.individual.githubcopilot.com/responses?extra=1"));
		assert.equal(sent, 0);
		assert.equal(broker.snapshot().attempts.filter(({ kind }) => kind === "inference").length, 0);
		assert.equal((await send(JSON.stringify(base))).status, 200);
		await assert.rejects(send(JSON.stringify(base)), /physical inference limit reached/u);
		assert.equal(sent, 1);
	} finally {
		cleanup();
	}
});

test("error diagnostics expose only fixed allowlisted values and signals", () => {
	const secret = "synthetic-private-token";
	const diagnostic = summarizeInferenceError(Buffer.from(JSON.stringify({
		error: {
			type: "invalid_request_error",
			code: "unsupported_parameter",
			param: "max_output_tokens",
			message: `Unsupported parameter: ${secret}`,
		},
	})));
	assert.deepEqual(diagnostic, {
		format: "json",
		type: "invalid_request_error",
		code: "unsupported_parameter",
		parameter: "max_output_tokens",
		messageSignals: ["parameter_rejected"],
	});
	const untrusted = summarizeInferenceError(Buffer.from(JSON.stringify({
		error: { type: secret, code: secret, param: secret, message: secret },
	})));
	assert.deepEqual(untrusted, {
		format: "json", type: "other", code: "other", parameter: "other", messageSignals: [],
	});
	assert.equal(JSON.stringify([diagnostic, untrusted]).includes(secret), false);
	assert.deepEqual(summarizeInferenceError(Buffer.from(secret)), { format: "non_json" });
});

test("allows only a bounded Claude Anthropic Messages request on the configured route", async () => {
	let sent = 0;
	const { broker, cleanup } = makeBroker({
		routes: anthropicRoutes,
		additionalModels: [{
			id: "claude-haiku-4.5",
			model_picker_enabled: true,
			policy: { state: "enabled" },
			capabilities: { type: "chat" },
		}],
		transport: async () => {
			sent += 1;
			return new Response("ok", { status: 200 });
		},
	});
	const base = {
		model: "claude-haiku-4.5",
		max_tokens: 32,
		messages: [{ role: "user", content: prompt }],
		stream: true,
	};
	try {
		await selectTestModel(broker, "claude-haiku-4.5");
		await assert.rejects(
			broker.fetch("https://api.individual.githubcopilot.com/v1/messages?beta=true&other=value", {
				method: "POST",
				body: JSON.stringify(base),
			}),
			/unexpected_url_component/u,
		);
		await assert.rejects(
			broker.fetch("https://api.individual.githubcopilot.com/chat/completions", {
				method: "POST",
				body: JSON.stringify(base),
			}),
			/route_not_allowlisted/u,
		);
		for (const body of [
			{ ...base, messages: [{ role: "user", content: "repository data" }] },
			{ ...base, max_tokens: 129 },
			{ ...base, system: "unapproved system prompt" },
			{ ...base, tools: [{ name: "unapproved" }] },
			{ ...base, stream: false },
			{ ...base, extra_body: {} },
		]) {
			await assert.rejects(
				broker.fetch("https://api.individual.githubcopilot.com/v1/messages?beta=true", {
					method: "POST",
					body: JSON.stringify(body),
				}),
			);
		}
		assert.equal(sent, 0);
		assert.equal(broker.snapshot().attempts.filter(({ kind }) => kind === "inference").length, 0);
		const response = await broker.fetch("https://api.individual.githubcopilot.com/v1/messages?beta=true", {
			method: "POST",
			body: JSON.stringify(base),
		});
		assert.equal(response.status, 200);
		assert.equal(sent, 1);
		assert.equal(broker.snapshot().attempts.filter(({ kind }) => kind === "inference").length, 1);
	} finally {
		cleanup();
	}
});

test("pins model endpoints only from the Copilot token response", async () => {
	const directory = mkdtempSync(join(tmpdir(), "broker0-test-"));
	const routes = [
		{ host: "api.github.com", path: "/copilot_internal/v2/token", method: "GET", kind: "token" },
		{ host: "$copilot-api", path: "/models", method: "GET", kind: "catalog" },
		{ host: "$copilot-api", path: "/chat/completions", method: "POST", kind: "inference" },
	];
	const broker = new Broker0({
		databasePath: join(directory, "ledger.sqlite"),
		runId: "pinned-endpoint",
		deadlineAtMs: Date.now() + 60_000,
		routes,
		syntheticPrompt: prompt,
		transport: async (input) => {
			const url = new URL(input);
			if (url.pathname === "/copilot_internal/v2/token") {
				return new Response(JSON.stringify({
					token: "synthetic;proxy-ep=proxy.individual.githubcopilot.com;",
				}), { status: 200 });
			}
			return new Response(JSON.stringify({
				data: [{
					id: modelId,
					model_picker_enabled: true,
					policy: { state: "enabled" },
					capabilities: { type: "chat" },
				}],
			}), { status: 200 });
		},
	});
	try {
		await assert.rejects(broker.fetch("https://api.individual.githubcopilot.com/models"), /route_not_allowlisted/u);
		await broker.fetch("https://api.github.com/copilot_internal/v2/token");
		assert.equal(broker.snapshot().run.copilot_api_host, "api.individual.githubcopilot.com");
		await broker.fetch("https://api.individual.githubcopilot.com/models");
		broker.selectModel(modelId);
		assert.equal(broker.snapshot().run.selected_model_id, modelId);
	} finally {
		broker.close();
		rmSync(directory, { recursive: true, force: true });
	}
});

test("all upstream attempts, including auth and catalog, share a durable total-request ceiling", async () => {
	let sent = 0;
	const { broker, cleanup } = makeBroker({
		maxTotalRequests: 2,
		transport: async () => { sent += 1; return new Response("ok", { status: 200 }); },
	});
	try {
		await broker.fetch("https://github.com/login/device/code", { method: "POST" });
		await broker.fetch("https://api.github.com/copilot_internal/v2/token");
		assert.equal(sent, 1);
		await assert.rejects(
			broker.fetch("https://api.individual.githubcopilot.com/models"),
			/request limit reached/u,
		);
		assert.equal(broker.snapshot().attempts.length, 2);
	} finally {
		cleanup();
	}
});

test("stop and deadline fail closed before dispatch", async () => {
	let sent = 0;
	let nowValue = 1_000;
	const { broker, cleanup } = makeBroker({
		now: () => nowValue,
		transport: async () => { sent += 1; return new Response(); },
	});
	try {
		broker.stop();
		await assert.rejects(broker.fetch("https://github.com/login/device/code", { method: "POST" }), /stopped/u);
		assert.equal(sent, 0);
	} finally {
		cleanup();
	}

	const timed = makeBroker({ now: () => nowValue, transport: async () => { sent += 1; return new Response(); } });
	try {
		nowValue = 61_000;
		await assert.rejects(timed.broker.fetch("https://github.com/login/device/code", { method: "POST" }), /time limit reached/u);
		assert.equal(sent, 0);
	} finally {
		timed.cleanup();
	}
});

test("caller cancellation stops the run and prevents subsequent admissions", async () => {
	let sent = 0;
	const { broker, cleanup } = makeBroker({
		transport: async (_input, init) => {
			sent += 1;
			return new Promise((_resolve, reject) => {
				init.signal.addEventListener("abort", () => reject(init.signal.reason), { once: true });
			});
		},
	});
	const controller = new AbortController();
	try {
		const pending = broker.fetch("https://github.com/login/device/code", {
			method: "POST",
			signal: controller.signal,
		});
		await new Promise((resolve) => setImmediate(resolve));
		controller.abort(new Error("synthetic cancellation"));
		await assert.rejects(pending, /synthetic cancellation/u);
		await assert.rejects(broker.fetch("https://github.com/login/device/code", { method: "POST" }), /stopped/u);
		assert.equal(sent, 1);
		assert.equal(broker.snapshot().run.stopped, 1);
	} finally {
		cleanup();
	}
});

test("stopped and expired runs remain stopped across ledger reopen", async () => {
	const directory = mkdtempSync(join(tmpdir(), "broker0-test-"));
	let nowValue = 1_000;
	const options = {
		databasePath: join(directory, "ledger.sqlite"),
		runId: "persistent-stop",
		deadlineAtMs: 2_000,
		routes: baseRoutes,
		syntheticPrompt: prompt,
		transport: async () => new Response("unexpected dispatch"),
		now: () => nowValue,
	};
	let broker = new Broker0(options);
	try {
		nowValue = 2_000;
		await assert.rejects(broker.fetch("https://github.com/login/device/code", { method: "POST" }), /time limit reached/u);
		nowValue = 1_000;
		broker.close();
		broker = new Broker0(options);
		await assert.rejects(broker.fetch("https://github.com/login/device/code", { method: "POST" }), /stopped/u);
		assert.equal(broker.snapshot().run.stopped, 1);
	} finally {
		broker.close();
		rmSync(directory, { recursive: true, force: true });
	}
});

test("ledger contains no request bodies, headers, query strings, or credentials", async () => {
	const { broker, cleanup } = makeBroker();
	try {
		await assert.rejects(
			broker.fetch("https://github.com/login/device/code?private-query=do-not-log"),
			/unexpected_url_component/u,
		);
		await broker.fetch(
			"https://github.com/login/device/code",
			{ method: "POST", headers: { Authorization: "Bearer do-not-log" }, body: "do-not-log" },
		);
		const ledger = JSON.stringify(broker.snapshot());
		assert.ok(!ledger.includes("do-not-log"));
		assert.ok(!ledger.includes("Authorization"));
		assert.ok(!ledger.includes("private-query"));
	} finally {
		cleanup();
	}
});

test("rejects route rules outside the fixed live-test route set", () => {
	const directory = mkdtempSync(join(tmpdir(), "broker0-test-"));
	try {
		assert.throws(
			() => new Broker0({
				databasePath: join(directory, "ledger.sqlite"),
				runId: "invalid-route",
				deadlineAtMs: Date.now() + 60_000,
				routes: [...baseRoutes, { host: "example.invalid", path: "/collect", method: "POST", kind: "inference" }],
				syntheticPrompt: prompt,
				transport: globalThis.fetch,
			}),
			/fixed live-test route set/u,
		);
	} finally {
		rmSync(directory, { recursive: true, force: true });
	}
});

test("ledger write failures prevent transport dispatch", async () => {
	let sent = 0;
	const { broker, close, cleanup } = makeBroker({ transport: async () => { sent += 1; return new Response(); } });
	close();
	try {
		await assert.rejects(broker.fetch("https://github.com/login/device/code", { method: "POST" }));
		assert.equal(sent, 0);
	} finally {
		cleanup();
	}
});

test("refuses to reopen a ledger with different bounds", () => {
	const directory = mkdtempSync(join(tmpdir(), "broker0-test-"));
	const options = {
		databasePath: join(directory, "ledger.sqlite"),
		runId: "persistent-run",
		deadlineAtMs: Date.now() + 60_000,
		routes: baseRoutes,
		syntheticPrompt: prompt,
		transport: globalThis.fetch,
	};
	const first = new Broker0(options);
	first.close();
	try {
		assert.throws(
			() => new Broker0({ ...options, maxTotalRequests: 19 }),
			/ledger run configuration does not match/u,
		);
	} finally {
		rmSync(directory, { recursive: true, force: true });
	}
});

test("refuses request ceilings or deadlines beyond the live-test bounds", () => {
	const directory = mkdtempSync(join(tmpdir(), "broker0-test-"));
	const options = {
		databasePath: join(directory, "ledger.sqlite"),
		runId: "bounded-config",
		deadlineAtMs: Date.now() + 60_000,
		routes: baseRoutes,
		syntheticPrompt: prompt,
		transport: globalThis.fetch,
	};
	try {
		assert.throws(() => new Broker0({ ...options, maxTotalRequests: 21 }), /total-request limit/u);
		assert.throws(
			() => new Broker0({ ...options, deadlineAtMs: Date.now() + 11 * 60 * 1000 }),
			/within the next ten minutes/u,
		);
	} finally {
		rmSync(directory, { recursive: true, force: true });
	}
});

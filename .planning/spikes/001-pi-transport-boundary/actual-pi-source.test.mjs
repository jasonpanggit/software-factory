import assert from "node:assert/strict";
import test from "node:test";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const sourceRoot = process.env.PI_SOURCE_ROOT;
if (!sourceRoot) {
	throw new Error("PI_SOURCE_ROOT must point to the pinned Pi packages/ai/src directory");
}

const { githubCopilotOAuth } = await import(
	pathToFileURL(join(sourceRoot, "auth/oauth/github-copilot.ts")).href
);
const { retryProviderRequest } = await import(
	pathToFileURL(join(sourceRoot, "utils/provider-retry.ts")).href
);

const modelId = "synthetic-model";
const policyPath = `/models/${modelId}/policy`;

function jsonResponse(value) {
	return new Response(JSON.stringify(value), {
		status: 200,
		headers: { "content-type": "application/json" },
	});
}

function createSyntheticCopilotFetch({ blockPolicy = false } = {}) {
	const attempted = [];
	const admitted = [];
	const transported = [];

	const fetch = async (input, init = {}) => {
		const url = new URL(input);
		const method = (init.method ?? "GET").toUpperCase();
		const call = { url: url.href, path: url.pathname, method, body: init.body };
		attempted.push(call);

		if (blockPolicy && method === "POST" && url.pathname === policyPath) {
			admitted.push({ call, decision: "deny" });
			throw new Error("Synthetic broker denied Copilot model policy writes");
		}

		admitted.push({ call, decision: "allow" });
		transported.push(call);

		if (url.pathname === "/login/device/code") {
			return jsonResponse({
				device_code: "synthetic-device-code",
				user_code: "SYNTHETIC",
				verification_uri: "https://github.com/login/device",
				interval: 1,
				expires_in: 60,
			});
		}
		if (url.pathname === "/login/oauth/access_token") {
			return jsonResponse({ access_token: "synthetic-github-access-token" });
		}
		if (url.pathname === "/copilot_internal/v2/token") {
			return jsonResponse({
				token: "synthetic;proxy-ep=proxy.individual.githubcopilot.com;",
				expires_at: Math.floor(Date.now() / 1000) + 3600,
			});
		}
		if (url.pathname === "/models" && method === "GET") {
			return jsonResponse({
				data: [
					{
						id: modelId,
						model_picker_enabled: true,
						policy: { state: "unconfigured" },
						capabilities: { type: "chat", supports: { tool_calls: true } },
					},
				],
			});
		}
		if (url.pathname === policyPath && method === "POST") {
			return jsonResponse({ state: "enabled" });
		}

		throw new Error(`Unexpected synthetic request: ${method} ${url.pathname}`);
	};

	return { fetch, attempted, admitted, transported };
}

async function withSyntheticFetch(syntheticFetch, run) {
	const originalFetch = globalThis.fetch;
	globalThis.fetch = syntheticFetch;
	try {
		return await run();
	} finally {
		globalThis.fetch = originalFetch;
	}
}

function makeInteraction(signal, notify = () => {}) {
	return {
		prompt: async () => "",
		notify,
		signal,
	};
}

test("pinned Pi OAuth login attempts to enable an unconfigured catalog model", async () => {
	const fixture = createSyntheticCopilotFetch();
	const credential = await withSyntheticFetch(fixture.fetch, () =>
		githubCopilotOAuth.login(makeInteraction(new AbortController().signal)),
	);

	const policyAttempt = fixture.attempted.find((call) => call.path === policyPath);
	assert.equal(policyAttempt?.method, "POST");
	assert.deepEqual(JSON.parse(policyAttempt.body), { state: "enabled" });
	assert.equal(fixture.transported.includes(policyAttempt), true);
	assert.equal(fixture.attempted.length, fixture.admitted.length);
	assert.equal(fixture.admitted.every(({ decision }) => decision === "allow"), true);
	assert.deepEqual(credential.availableModelIds, [modelId]);
});

test("a global-fetch policy guard blocks Pi OAuth before the fake transport", async () => {
	const fixture = createSyntheticCopilotFetch({ blockPolicy: true });
	const credential = await withSyntheticFetch(fixture.fetch, () =>
		githubCopilotOAuth.login(makeInteraction(new AbortController().signal)),
	);

	assert.equal(fixture.attempted.some((call) => call.path === policyPath), true);
	assert.equal(fixture.transported.some((call) => call.path === policyPath), false);
	assert.equal(fixture.attempted.length, fixture.admitted.length);
	assert.equal(
		fixture.admitted.find(({ call }) => call.path === policyPath)?.decision,
		"deny",
	);
	assert.equal(
		fixture.admitted.filter(({ decision }) => decision === "allow").length,
		fixture.transported.length,
	);
	assert.deepEqual(credential.availableModelIds, [modelId]);
});

test("cancelling after the device-code response prevents later OAuth requests", async () => {
	const fixture = createSyntheticCopilotFetch();
	const controller = new AbortController();

	await withSyntheticFetch(fixture.fetch, () =>
		assert.rejects(
			githubCopilotOAuth.login(
				makeInteraction(controller.signal, (event) => {
					if (event.type === "device_code") controller.abort();
				}),
			),
			/Login cancelled/u,
		),
	);

	assert.deepEqual(
		fixture.attempted.map(({ path }) => path),
		["/login/device/code"],
	);
});

test("pinned Pi retry helper invokes the request closure for every attempt", async () => {
	let attempts = 0;
	const responseEvents = [];

	const result = await retryProviderRequest(
		async () => {
			attempts += 1;
			if (attempts === 1) {
				throw Object.assign(new Error("synthetic 429"), {
					status: 429,
					headers: new Headers({ "retry-after-ms": "0" }),
				});
			}
			return "synthetic-success";
		},
		{
			maxRetries: 1,
			onErrorResponse: (response) => responseEvents.push(response.status),
		},
	);

	assert.equal(result, "synthetic-success");
	assert.equal(attempts, 2);
	assert.deepEqual(responseEvents, [429]);
});

test("pinned Pi retry helper stops before another attempt when cancelled", async () => {
	const controller = new AbortController();
	let attempts = 0;
	const cancelTimer = setTimeout(() => controller.abort(), 1);

	try {
		await assert.rejects(
			retryProviderRequest(
				async () => {
					attempts += 1;
					throw Object.assign(new Error("synthetic 429"), {
						status: 429,
						headers: new Headers({ "retry-after-ms": "50" }),
					});
				},
				{
					maxRetries: 2,
					maxRetryDelayMs: 100,
					signal: controller.signal,
				},
			),
			(error) => error.name === "AbortError",
		);
	} finally {
		clearTimeout(cancelTimer);
	}

	assert.equal(attempts, 1);
});

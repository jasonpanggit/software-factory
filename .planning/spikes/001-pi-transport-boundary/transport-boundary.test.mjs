import assert from "node:assert/strict";
import test from "node:test";

const policyPath = /\/models\/[^/]+\/policy$/u;

function createBrokerFetch({ admit, transport }) {
	return async (input, init = {}) => {
		const url = new URL(input);
		const method = (init.method ?? "GET").toUpperCase();

		if (method === "POST" && policyPath.test(url.pathname)) {
			throw new Error("Copilot model policy writes are disabled");
		}

		await admit({ method, url: url.toString() });
		return transport(input, init);
	};
}

test("each retry attempt is admitted before its physical transport call", async () => {
	const admitted = [];
	const sent = [];
	const fetch = createBrokerFetch({
		admit: async (request) => admitted.push(request),
		transport: async (input, init) => {
			sent.push({ input, init });
			return new Response(null, { status: sent.length === 1 ? 429 : 200 });
		},
	});

	let response;
	for (let attempt = 0; attempt < 2; attempt += 1) {
		response = await fetch("https://copilot.invalid/chat/completions", { method: "POST" });
		if (response.status !== 429) break;
	}

	assert.equal(response.status, 200);
	assert.equal(admitted.length, 2);
	assert.equal(sent.length, 2);
});

test("policy-enable POST is rejected before admission or transport", async () => {
	let admissionCount = 0;
	let transportCount = 0;
	const fetch = createBrokerFetch({
		admit: async () => {
			admissionCount += 1;
		},
		transport: async () => {
			transportCount += 1;
			return new Response(null, { status: 200 });
		},
	});

	await assert.rejects(
		fetch("https://copilot.invalid/models/model-a/policy", {
			method: "POST",
			body: JSON.stringify({ state: "enabled" }),
		}),
		/Copilot model policy writes are disabled/u,
	);
	assert.equal(admissionCount, 0);
	assert.equal(transportCount, 0);
});

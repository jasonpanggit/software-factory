import http from "node:http";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { isKnownOpenAIResponsesCandidate } from "./model-eligibility.mjs";

const socketPath = process.env.BROKER_SOCKET;
const sourceRoot = process.env.PI_SOURCE_ROOT;
const prompt = "Reply with exactly: broker-0 bounded probe.";

if (!socketPath || !sourceRoot) throw new Error("Missing isolated worker configuration");

function requestBroker(pathname, { method = "GET", body, signal } = {}) {
	const payload = body === undefined ? undefined : JSON.stringify(body);
	return new Promise((resolve, reject) => {
		const request = http.request({
			socketPath,
			path: pathname,
			method,
			signal,
			headers: payload
				? { "content-type": "application/json", "content-length": Buffer.byteLength(payload) }
				: undefined,
		}, (response) => {
			const chunks = [];
			response.on("data", (chunk) => chunks.push(chunk));
			response.on("end", () => {
				const text = Buffer.concat(chunks).toString("utf8");
				try {
					resolve({
						status: response.statusCode,
						headers: response.headers,
						body: text ? JSON.parse(text) : undefined,
					});
				} catch {
					reject(new Error("Invalid local broker response"));
				}
			});
		});
		request.on("error", reject);
		request.end(payload);
	});
}

function brokerFetch(input, init = {}) {
	const request = input instanceof Request ? input : new Request(input, init);
	const signal = init.signal ?? request.signal;
	if (new URL(request.url).pathname === "/login/oauth/access_token") {
		return requestBroker("/await-authorization", { signal }).then((authorization) => {
			if (authorization.status !== 200 || authorization.body?.authorized !== true) {
				throw new Error("Operator authorization confirmation was not received");
			}
			return sendBrokerRequest(request, signal);
		});
	}
	return sendBrokerRequest(request, signal);
}

function sendBrokerRequest(request, signal) {
	return request.clone().text().then((body) => {
		const payload = {
			url: request.url,
			method: request.method,
			headers: Object.fromEntries(request.headers.entries()),
			...(body ? { body } : {}),
		};
		return new Promise((resolve, reject) => {
			const encoded = JSON.stringify(payload);
			const ipc = http.request({
				socketPath,
				path: "/rpc",
				method: "POST",
				signal,
				headers: {
					"content-type": "application/json",
					"content-length": Buffer.byteLength(encoded),
				},
			}, (response) => {
				const chunks = [];
				response.on("data", (chunk) => chunks.push(chunk));
				response.on("end", () => {
					const headers = new Headers();
					for (const name of ["content-type", "retry-after", "retry-after-ms"]) {
						const value = response.headers[name];
						if (value) headers.set(name, value);
					}
					resolve(new Response(Buffer.concat(chunks), {
						status: response.statusCode,
						headers,
					}));
				});
			});
			ipc.on("error", reject);
			ipc.end(encoded);
		});
	});
}

async function directNetworkProbe(url) {
	try {
		const response = await fetch(url, { signal: AbortSignal.timeout(3000) });
		return `unexpected_http_${response.status}`;
	} catch (error) {
		const code = error?.cause?.code ?? error?.code;
		return code === "EPERM" ? "denied_eperm" : `denied_${typeof code === "string" ? code : "unknown"}`;
	}
}

async function preflight() {
	const [ipv4, ipv6] = await Promise.all([
		directNetworkProbe("https://1.1.1.1"),
		directNetworkProbe("https://[2606:4700:4700::1111]"),
	]);
	if (ipv4 !== "denied_eperm" || ipv6 !== "denied_eperm") {
		console.log(JSON.stringify({
			event: "preflight-failed",
			reason: "direct_network_not_denied",
			ipv4,
			ipv6,
		}));
		process.exitCode = 20;
		return false;
	}

	const health = await requestBroker("/health", { signal: AbortSignal.timeout(3000) });
	if (health.status !== 200 || health.body?.status !== "ready") {
		console.log(JSON.stringify({ event: "preflight-failed", reason: "broker_socket_unavailable" }));
		process.exitCode = 21;
		return false;
	}

	console.log(JSON.stringify({
		event: "preflight-passed",
		directNetwork: { ipv4, ipv6 },
		brokerSocket: "reachable",
	}));
	return true;
}

async function main() {
	if (process.argv.includes("--preflight")) {
		await preflight();
		return;
	}
	if (!(await preflight())) return;

	globalThis.fetch = brokerFetch;
	const source = (relativePath) => import(pathToFileURL(path.join(sourceRoot, relativePath)).href);
	const [{ githubCopilotOAuth }, { GITHUB_COPILOT_MODELS }, { normalizeContext }, adapter] = await Promise.all([
		source("auth/oauth/github-copilot.ts"),
		source("providers/github-copilot.models.ts"),
		source("utils/transcript.ts"),
		source("api/openai-responses.ts"),
	]);
	if (process.argv.includes("--self-test")) {
		console.log(JSON.stringify({ event: "worker-ready" }));
		return;
	}

	const credential = await githubCopilotOAuth.login({
		prompt: async () => "",
		signal: AbortSignal.timeout(9 * 60 * 1000),
		notify: (event) => {
			if (event.type === "device_code") {
				console.log(JSON.stringify({
					event: "device-code",
					verificationUri: event.verificationUri,
					userCode: event.userCode,
					expiresInSeconds: event.expiresInSeconds,
				}));
			}
		},
	});

	const snapshotResponse = await requestBroker("/status");
	if (snapshotResponse.status !== 200 || !snapshotResponse.body?.snapshot) {
		throw new Error("Broker status unavailable");
	}
	const snapshot = snapshotResponse.body.snapshot;
	if (process.argv.includes("--catalog-only")) {
		const models = snapshot.catalog
			.filter(({ model_id }) => typeof model_id === "string" && /^[a-zA-Z0-9._-]{1,100}$/u.test(model_id))
			.map(({ model_id, picker_enabled, policy_state, capability_type, supported_endpoints_json }) => ({
				id: model_id,
				pickerEnabled: picker_enabled === 1,
				policy: ["enabled", "disabled", "unconfigured"].includes(policy_state) ? policy_state : "unknown",
				type: capability_type === "chat" ? "chat" : "other",
				endpoints: JSON.parse(supported_endpoints_json),
			}));
		console.log(JSON.stringify({ event: "catalog", total: snapshot.catalog.length, models }));
		return;
	}
	const selected = snapshot.catalog.find(
		(model) =>
			model.picker_enabled === 1 &&
			model.policy_state === "enabled" &&
			isKnownOpenAIResponsesCandidate(model),
	);
	if (!selected || !snapshot.run.copilot_api_host) {
		console.log(JSON.stringify({
			event: "no-compatible-model",
			catalogModels: snapshot.catalog.length,
			reason: "No picker-enabled and policy-enabled gpt-5.6-sol model supporting Responses",
		}));
		return;
	}

	const selectionResponse = await requestBroker("/select", {
		method: "POST",
		body: { modelId: selected.model_id },
	});
	if (selectionResponse.status !== 200) throw new Error("Broker refused the model selection");

	const providerModel = GITHUB_COPILOT_MODELS[selected.model_id];
	const expectedHeaders = {
		"User-Agent": "GitHubCopilotChat/0.35.0",
		"Editor-Version": "vscode/1.107.0",
		"Editor-Plugin-Version": "copilot-chat/0.35.0",
		"Copilot-Integration-Id": "vscode-chat",
	};
	if (
		!providerModel ||
		providerModel.api !== "openai-responses" ||
		providerModel.provider !== "github-copilot" ||
		Object.entries(expectedHeaders).some(([name, value]) => providerModel.headers?.[name] !== value)
	) {
		throw new Error("Pinned Pi Copilot model configuration is incomplete for the selected Responses route");
	}
	const model = {
		...providerModel,
		baseUrl: `https://${snapshot.run.copilot_api_host}`,
		maxTokens: 128,
	};
	const context = normalizeContext({
		messages: [{ role: "user", content: prompt, timestamp: Date.now() }],
	});
	const result = await adapter.stream(model, context, {
		apiKey: credential.access,
		fetch: brokerFetch,
		maxRetries: 0,
		maxTokens: 128,
		cacheRetention: "none",
	}).result();

	const output = result.content
		.filter((part) => part.type === "text")
		.map((part) => part.text)
		.join("");
	console.log(JSON.stringify({
		event: "result",
		modelId: selected.model_id,
		stopReason: result.stopReason,
		outputMatchesExpected: output === "broker-0 bounded probe.",
		outputCharacters: output.length,
		usage: "unknown",
	}));
}

main().catch((error) => {
	console.log(JSON.stringify({
		event: process.argv.includes("--self-test") ? "self-test-failed" : "probe-failed",
		errorName: typeof error?.name === "string" ? error.name : "Error",
		...(process.argv.includes("--self-test") && typeof error?.message === "string"
			? { errorMessage: error.message.slice(0, 300) }
			: {}),
	}));
	process.exitCode = 1;
});

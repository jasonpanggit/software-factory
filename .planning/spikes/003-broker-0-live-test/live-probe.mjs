import { createServer } from "node:http";
import { chmodSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { Broker0, summarizeInferenceError } from "./broker.mjs";
import { isKnownOpenAIResponsesCandidate } from "./model-eligibility.mjs";

const spikeDir = dirname(fileURLToPath(import.meta.url));
const sourceRoot = process.env.PI_SOURCE_ROOT;
const dependencyRoot = join(spikeDir, "../002-pi-model-adapters/node_modules");
const catalogOnly = process.argv.includes("--catalog-only");
if (!sourceRoot) throw new Error("PI_SOURCE_ROOT must identify the pinned Pi source tree");

const canonicalTmp = realpathSync("/tmp");
const runDirectory = mkdtempSync(join(canonicalTmp, "b0live-"));
chmodSync(runDirectory, 0o700);
const socketPath = join(runDirectory, "broker.sock");
const profilePath = join(runDirectory, "worker.sb");
const databasePath = join(runDirectory, "ledger.sqlite");
const deadlineAtMs = Date.now() + 10 * 60 * 1000;
const routes = [
	{ host: "github.com", path: "/login/device/code", method: "POST", kind: "oauth" },
	{ host: "github.com", path: "/login/oauth/access_token", method: "POST", kind: "oauth" },
	{ host: "api.github.com", path: "/copilot_internal/v2/token", method: "GET", kind: "token" },
	{ host: "$copilot-api", path: "/models", method: "GET", kind: "catalog" },
	{ host: "$copilot-api", path: "/responses", method: "POST", kind: "inference" },
];

const broker = new Broker0({
	databasePath,
	runId: `bounded-live-${Date.now()}`,
	deadlineAtMs,
	maxTotalRequests: 20,
	maxInferenceRequests: 1,
	routes,
	syntheticPrompt: "Reply with exactly: broker-0 bounded probe.",
	transport: globalThis.fetch,
});

function sendJson(response, status, value) {
	const body = JSON.stringify(value);
	response.writeHead(status, {
		"content-type": "application/json",
		"content-length": Buffer.byteLength(body),
		"cache-control": "no-store",
	});
	response.end(body);
}

async function readJson(request, maxBytes = 1024 * 1024) {
	const chunks = [];
	let bytes = 0;
	for await (const chunk of request) {
		bytes += chunk.length;
		if (bytes > maxBytes) throw new Error("request_too_large");
		chunks.push(chunk);
	}
	return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

async function readResponse(response, maxBytes = 4 * 1024 * 1024) {
	if (!response.body) return Buffer.alloc(0);
	const chunks = [];
	let bytes = 0;
	for await (const chunk of response.body) {
		const buffer = Buffer.from(chunk);
		bytes += buffer.length;
		if (bytes > maxBytes) throw new Error("response_too_large");
		chunks.push(buffer);
	}
	return Buffer.concat(chunks);
}

let deviceAuthorizationIssued = false;
let deviceAuthorizationConfirmed = false;
let authorizationInputListener;
let releaseDeviceCodeGate;
let releaseAuthorizationGate;
const deviceCodeGate = new Promise((resolve) => {
	releaseDeviceCodeGate = resolve;
});
const authorizationGate = new Promise((resolve) => {
	releaseAuthorizationGate = resolve;
});

function enableAuthorizationInput() {
	if (!process.stdin.isTTY) throw new Error("The live probe requires an interactive terminal");
	let buffered = "";
	process.stdin.setEncoding("utf8");
	authorizationInputListener = (chunk) => {
		buffered += chunk;
		if (buffered.length > 256) buffered = buffered.slice(-256);
		while (buffered.includes("\n") || buffered.includes("\r")) {
			const newline = buffered.search(/[\r\n]/u);
			const line = buffered.slice(0, newline).trim().toLowerCase();
			buffered = buffered.slice(newline + 1);
			if (line === "authorized" && deviceAuthorizationIssued && !deviceAuthorizationConfirmed) {
				deviceAuthorizationConfirmed = true;
				releaseAuthorizationGate();
				console.log(JSON.stringify({ event: "authorization_confirmed_by_operator" }));
			} else if (line) {
				console.log(JSON.stringify({
					event: "authorization_waiting",
					instructions: "After GitHub confirms the device authorization, type authorized and press Enter.",
				}));
			}
		}
	};
	process.stdin.on("data", authorizationInputListener);
}

async function handleRequest(request, response) {
	if (request.method === "GET" && request.url === "/health") {
		return sendJson(response, 200, { status: "ready" });
	}
	if (request.method === "GET" && request.url === "/await-authorization") {
		const aborted = new Promise((resolve) => response.once("close", resolve));
		if (!deviceAuthorizationIssued) await Promise.race([deviceCodeGate, aborted]);
		if (response.destroyed || response.writableEnded) return;
		if (deviceAuthorizationConfirmed) return sendJson(response, 200, { authorized: true });
		await Promise.race([authorizationGate, aborted]);
		if (response.destroyed || response.writableEnded) return;
		if (!deviceAuthorizationConfirmed) return sendJson(response, 409, { error: "authorization_not_confirmed" });
		return sendJson(response, 200, { authorized: true });
	}
	if (request.method === "GET" && request.url === "/status") {
		return sendJson(response, 200, { snapshot: broker.snapshot() });
	}
	if (request.method === "POST" && request.url === "/select") {
		if (catalogOnly) return sendJson(response, 403, { error: "catalog_only" });
		let body;
		try {
			body = await readJson(request, 4096);
		} catch {
			return sendJson(response, 400, { error: "invalid_selection" });
		}
		const model = broker.snapshot().catalog.find(({ model_id }) => model_id === body?.modelId);
		if (!isKnownOpenAIResponsesCandidate(model)) {
			return sendJson(response, 403, { error: "model_not_eligible" });
		}
		try {
			broker.selectModel(body.modelId);
		} catch {
			return sendJson(response, 500, { error: "selection_persistence_failed" });
		}
		return sendJson(response, 200, { selected: true });
	}
	if (request.method !== "POST" || request.url !== "/rpc") {
		return sendJson(response, 404, { error: "not_found" });
	}

	const controller = new AbortController();
	request.on("aborted", () => controller.abort(new Error("worker_disconnected")));
	response.on("close", () => {
		if (!response.writableEnded) controller.abort(new Error("worker_disconnected"));
	});
	try {
		const input = await readJson(request);
		if (
			typeof input?.url !== "string" ||
			typeof input?.method !== "string" ||
			!input.headers ||
			typeof input.headers !== "object" ||
			(input.body !== undefined && typeof input.body !== "string")
		) {
			return sendJson(response, 400, { error: "invalid_request" });
		}
		const upstreamRequest = new Request(input.url, {
			method: input.method,
			headers: input.headers,
			...(input.body === undefined ? {} : { body: input.body }),
			signal: controller.signal,
		});
		if (catalogOnly && new URL(upstreamRequest.url).pathname === "/responses") {
			return sendJson(response, 403, { error: "catalog_only" });
		}
		const upstreamResponse = await broker.fetch(upstreamRequest);
		const body = await readResponse(upstreamResponse);
		if (new URL(upstreamRequest.url).pathname === "/responses" && upstreamResponse.status >= 400) {
			console.log(JSON.stringify({
				event: "inference_error",
				status: upstreamResponse.status,
				...summarizeInferenceError(body),
			}));
		}
		const headers = { "cache-control": "no-store" };
		for (const name of ["content-type", "retry-after", "retry-after-ms"]) {
			const value = upstreamResponse.headers.get(name);
			if (value) headers[name] = value;
		}
		response.writeHead(upstreamResponse.status, {
			...headers,
			"content-length": body.length,
		});
		response.end(body);
	} catch (error) {
		const denied = typeof error?.message === "string" && error.message.startsWith("Broker-0 denied request:");
		if (!response.headersSent) sendJson(response, denied ? 403 : 502, { error: denied ? "request_denied" : "upstream_failed" });
		else response.destroy();
	}
}

const server = createServer((request, response) => {
	void handleRequest(request, response).catch(() => {
		if (!response.headersSent) sendJson(response, 500, { error: "broker_internal_error" });
		else response.destroy();
	});
});

function profileQuote(value) {
	return JSON.stringify(realpathSync(value));
}

function readableAncestors(path) {
	const paths = [];
	let current = realpathSync(path);
	while (true) {
		current = dirname(current);
		paths.push(current);
		if (current === dirname(current)) return paths;
	}
}

function createSandboxProfile() {
	const nodePath = realpathSync(process.execPath);
	const nodeRoot = dirname(dirname(nodePath));
	const piRoot = dirname(dirname(dirname(realpathSync(sourceRoot))));
	const allowedReads = [
		"/System",
		"/usr/lib",
		"/usr/share",
		nodeRoot,
		piRoot,
		spikeDir,
		sourceRoot,
		dependencyRoot,
	];
	const readRules = allowedReads
		.map((path) => `(subpath ${profileQuote(path)})`)
		.join(" ");
	const metadataRules = [...new Set(allowedReads.flatMap(readableAncestors))]
		.map((path) => `(literal ${JSON.stringify(path)})`)
		.join(" ");
	const profile = [
		"(version 1)",
		'(import "system.sb")',
		"(deny default)",
		"(deny network-outbound (remote tcp))",
		"(deny network-outbound (remote udp))",
		"(allow process*)",
		"(allow sysctl-read)",
		`(allow file-read-metadata ${metadataRules})`,
		`(allow file-read* ${readRules})`,
		`(allow file-map-executable (subpath ${profileQuote(nodeRoot)}))`,
		`(allow network-outbound (remote unix-socket (path ${profileQuote(socketPath)})))`,
	].join("\n");
	writeFileSync(profilePath, profile, { mode: 0o600 });
}

function runWorker(mode, { onLine } = {}) {
	const workerEnv = {
		PATH: process.env.PATH ?? "/usr/bin:/bin",
		HOME: "/nonexistent",
		TMPDIR: "/nonexistent",
		BROKER_SOCKET: socketPath,
		PI_SOURCE_ROOT: realpathSync(sourceRoot),
	};
	return new Promise((resolve, reject) => {
		const child = spawn("/usr/bin/sandbox-exec", [
			"-f",
			profilePath,
			process.execPath,
			"--conditions=source",
			join(spikeDir, "live-worker.mjs"),
			mode,
		], {
			env: workerEnv,
			stdio: ["ignore", "pipe", "pipe"],
		});
		let buffered = "";
		let stderr = "";
		child.stdout.on("data", (chunk) => {
			buffered += chunk.toString("utf8");
			while (buffered.includes("\n")) {
				const newline = buffered.indexOf("\n");
				const line = buffered.slice(0, newline);
				buffered = buffered.slice(newline + 1);
				try {
					onLine?.(JSON.parse(line));
				} catch {
					onLine?.({ event: "unexpected_output" });
				}
			}
		});
		child.stderr.on("data", (chunk) => {
			if (stderr.length < 1024) stderr += chunk.toString("utf8").slice(0, 1024 - stderr.length);
		});
		child.on("error", reject);
		child.on("close", (code, signal) => resolve({ code, signal, stderr }));
	});
}

async function closeServer() {
	if (server.listening) await new Promise((resolve) => server.close(resolve));
}

let stopping = false;
async function stop() {
	if (stopping) return;
	stopping = true;
	try {
		broker.stop();
	} finally {
		if (authorizationInputListener) {
			process.stdin.off("data", authorizationInputListener);
			authorizationInputListener = undefined;
			process.stdin.pause();
		}
		await closeServer();
		broker.close();
		rmSync(runDirectory, { recursive: true, force: true });
	}
}

process.once("SIGINT", () => {
	console.log(JSON.stringify({ event: "operator_stop" }));
	void stop().finally(() => process.exit(130));
});
process.once("SIGTERM", () => {
	void stop().finally(() => process.exit(143));
});

async function main() {
	let stage = "broker_socket";
	try {
	if (!sourceRoot || !process.env.PI_SOURCE_ROOT) throw new Error("Pi source root is missing");
	await new Promise((resolve, reject) => {
		server.once("error", reject);
		server.listen(socketPath, resolve);
	});
	chmodSync(socketPath, 0o600);

	stage = "sandbox_profile";
	createSandboxProfile();
	stage = "sandbox_preflight";
	let preflightPassed = false;
	const preflight = await runWorker("--preflight", {
		onLine: (event) => {
			if (event.event === "preflight-passed") {
				preflightPassed = true;
				console.log(JSON.stringify({ event: "isolation", status: "passed", ...event }));
			} else {
				console.log(JSON.stringify({ event: "isolation", status: "failed", ...event }));
			}
		},
	});
	if (preflight.code !== 0 || !preflightPassed) {
		console.log(JSON.stringify({
			event: "live_probe",
			status: "not_started",
			reason: "isolation_preflight_failed",
			workerExitCode: preflight.code,
			workerSignal: preflight.signal,
			workerStderr: preflight.stderr,
		}));
		return await stop();
	}
	if (process.argv.includes("--preflight-only")) {
		console.log(JSON.stringify({ event: "live_probe", status: "preflight_only" }));
		return await stop();
	}
	if (process.argv.includes("--self-test-only")) {
		let workerReady = false;
		const selfTest = await runWorker("--self-test", {
			onLine: (event) => {
				workerReady ||= event.event === "worker-ready";
				console.log(JSON.stringify(event));
			},
		});
		console.log(JSON.stringify({
			event: "worker_self_test",
			status: selfTest.code === 0 && workerReady ? "passed" : "failed",
			workerExitCode: selfTest.code,
			workerSignal: selfTest.signal,
			workerStderr: selfTest.stderr,
		}));
		return await stop();
	}

	enableAuthorizationInput();
	const workerDeadline = Math.max(1000, deadlineAtMs - Date.now());
	const timer = setTimeout(() => {
		broker.stop();
		console.log(JSON.stringify({ event: "live_probe", status: "stopped", reason: "ten_minute_deadline" }));
	}, workerDeadline);
	const result = await runWorker(catalogOnly ? "--catalog-only" : "--live", {
		onLine: (event) => {
			if (event.event === "device-code") {
				deviceAuthorizationIssued = true;
				releaseDeviceCodeGate();
				console.log(JSON.stringify({
					event: "device_authorization_required",
					verificationUri: event.verificationUri,
					userCode: event.userCode,
					expiresInSeconds: event.expiresInSeconds,
					instructions: "Enter the one-time code only on the official GitHub page. After GitHub confirms success, type authorized in this terminal. Do not paste the code or any token into chat.",
				}));
			} else if (event.event === "result") {
				console.log(JSON.stringify({ event: "model_result", ...event }));
			} else {
				console.log(JSON.stringify(event));
			}
		},
	});
	clearTimeout(timer);
	const snapshot = broker.snapshot();
	console.log(JSON.stringify({
		event: "live_probe_summary",
		workerExitCode: result.code,
		upstreamRequests: snapshot.attempts.length,
		inferenceRequests: snapshot.attempts.filter(({ kind }) => kind === "inference").length,
		policyWritesDenied: snapshot.denials.filter(({ reason }) => reason === "model_policy_mutation").length,
		selectedModelId: snapshot.run.selected_model_id,
		attemptStates: snapshot.attempts.map(({ kind, state, response_status }) => ({ kind, state, response_status })),
	}));
	await stop();
	} catch (error) {
		console.log(JSON.stringify({
			event: "live_probe",
			status: "failed",
			stage,
			errorName: typeof error?.name === "string" ? error.name : "Error",
		}));
		await stop();
		process.exitCode = 1;
	}
}

await main();

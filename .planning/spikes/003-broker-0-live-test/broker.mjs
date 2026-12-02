import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { isEligibleForInferencePath } from "./model-eligibility.mjs";

const POLICY_PATH = /^\/models\/[^/]+\/policy(?:\/|$)/iu;
const MAX_TOTAL_REQUESTS = 20;
const MAX_RUN_DURATION_MS = 10 * 60 * 1000;
const ROUTES = new Map([
	["oauth:POST:/login/device/code", "github.com"],
	["oauth:POST:/login/oauth/access_token", "github.com"],
	["token:GET:/copilot_internal/v2/token", "api.github.com"],
	["catalog:GET:/models", "$copilot-api"],
	["inference:POST:/chat/completions", "$copilot-api"],
	["inference:POST:/responses", "$copilot-api"],
	["inference:POST:/v1/messages", "$copilot-api"],
]);
const ALLOWED_INFERENCE_KEYS = new Set([
	"model",
	"messages",
	"max_tokens",
	"max_completion_tokens",
	"max_output_tokens",
	"stream",
	"stream_options",
	"store",
]);
const RESPONSES_INFERENCE_KEYS = new Set(["model", "input", "max_output_tokens", "stream", "store"]);
const SAFE_ERROR_CODES = new Set([
	"invalid_request_error", "invalid_request", "invalid_api_key", "authentication_error",
	"permission_denied", "permission_error", "model_not_found", "model_not_supported",
	"unsupported_model", "unsupported_parameter", "unsupported_value", "unknown_parameter",
	"missing_required_parameter", "invalid_value", "context_length_exceeded", "rate_limit_error",
	"rate_limit_exceeded", "insufficient_quota", "quota_exceeded", "content_policy_violation",
	"server_error", "internal_error",
]);
const SAFE_ERROR_PARAMS = new Set(["model", "input", "stream", "store", "max_output_tokens", "reasoning"]);
const ERROR_MESSAGE_SIGNALS = [
	["model_unavailable", /\b(?:model\b[^\n.]{0,80}\b(?:not (?:available|supported|found)|unavailable|unsupported)|(?:unknown|unsupported) model)\b/iu],
	["parameter_rejected", /\b(?:unsupported|unknown|unrecognized|invalid)\b[^\n.]{0,80}\b(?:parameter|field)\b/iu],
	["authentication_rejected", /\b(?:invalid|expired|missing)\b[^\n.]{0,60}\b(?:token|authorization|credential)\b/iu],
	["quota_exceeded", /\b(?:quota (?:exceeded|limit)|insufficient quota|usage limit)\b/iu],
];

/** Return fixed, allowlisted signals from an inference error without retaining its body. */
export function summarizeInferenceError(body) {
	let payload;
	try {
		payload = JSON.parse(body.toString("utf8"));
	} catch {
		return { format: "non_json" };
	}
	const error = payload && typeof payload.error === "object" && !Array.isArray(payload.error)
		? payload.error
		: payload;
	const safeValue = (value, allowed) => {
		if (value === undefined || value === null) return null;
		return typeof value === "string" && allowed.has(value) ? value : "other";
	};
	const message = typeof error?.message === "string" ? error.message.slice(0, 8192) : "";
	return {
		format: "json",
		type: safeValue(error?.type, SAFE_ERROR_CODES),
		code: safeValue(error?.code, SAFE_ERROR_CODES),
		parameter: safeValue(error?.param, SAFE_ERROR_PARAMS),
		messageSignals: ERROR_MESSAGE_SIGNALS
			.filter(([, pattern]) => pattern.test(message))
			.map(([signal]) => signal),
	};
}

function requestParts(input, init) {
	const source = input instanceof Request ? input : undefined;
	const url = new URL(source?.url ?? input);
	const method = (init?.method ?? source?.method ?? "GET").toUpperCase();
	return { source, url, method };
}

function inspectSyntheticBody(body, { modelId, prompt, path }) {
	if (typeof body !== "string") {
		throw new Error("Inference body must be an in-memory JSON string");
	}

	let value;
	try {
		value = JSON.parse(body);
	} catch {
		throw new Error("Inference body is not valid JSON");
	}
	if (!value || typeof value !== "object" || Array.isArray(value)) {
		throw new Error("Inference body must be a JSON object");
	}

	if (!modelId) throw new Error("No catalog-confirmed model has been selected");
	if (value.model !== modelId) throw new Error("Inference model does not match the approved model");
	if (path === "/responses") {
		// Canonical JSON rejects duplicate keys whose upstream interpretation could differ.
		if (JSON.stringify(value) !== body || Object.keys(value).some((key) => !RESPONSES_INFERENCE_KEYS.has(key))) {
			throw new Error("Responses body contains unsupported or non-canonical fields");
		}
		const message = Array.isArray(value.input) && value.input.length === 1 ? value.input[0] : null;
		const content = message && Array.isArray(message.content) && message.content.length === 1
			? message.content[0]
			: null;
		if (
			!message || typeof message !== "object" || Array.isArray(message) ||
			Object.keys(message).some((key) => !["role", "content"].includes(key)) ||
			message.role !== "user" ||
			!content || typeof content !== "object" || Array.isArray(content) ||
			Object.keys(content).some((key) => !["type", "text"].includes(key)) ||
			content.type !== "input_text" || content.text !== prompt
		) {
			throw new Error("Responses body must contain exactly the synthetic user prompt");
		}
		if (!Number.isInteger(value.max_output_tokens) || value.max_output_tokens < 16 || value.max_output_tokens > 128) {
			throw new Error("Responses output limit must be between 16 and 128 tokens");
		}
		if (value.stream !== true || value.store !== false) {
			throw new Error("Responses must stream with response storage disabled");
		}
		return;
	}
	if (path === "/chat/completions") {
		if (Object.keys(value).some((key) => !ALLOWED_INFERENCE_KEYS.has(key))) {
			throw new Error("Inference body contains an unsupported field");
		}
		if (
			!Array.isArray(value.messages) ||
			value.messages.length !== 1 ||
			!value.messages[0] ||
			Object.keys(value.messages[0]).some((key) => !["role", "content"].includes(key)) ||
			value.messages[0].role !== "user" ||
			value.messages[0].content !== prompt
		) {
			throw new Error("Inference body must contain exactly the synthetic user prompt");
		}
		const outputLimitKeys = ["max_tokens", "max_completion_tokens", "max_output_tokens"]
			.filter((key) => Object.hasOwn(value, key));
		const outputLimit = value[outputLimitKeys[0]];
		if (outputLimitKeys.length !== 1 || !Number.isInteger(outputLimit) || outputLimit < 1 || outputLimit > 128) {
			throw new Error("Inference output limit must be between 1 and 128 tokens");
		}
		if (value.stream !== true) throw new Error("Inference must use the approved streaming mode");
		if (value.store !== undefined && value.store !== false) {
			throw new Error("Inference response storage must remain disabled");
		}
		if (
			value.stream_options !== undefined &&
			(
				!value.stream_options ||
				typeof value.stream_options !== "object" ||
				Array.isArray(value.stream_options) ||
				Object.keys(value.stream_options).length !== 1 ||
				value.stream_options.include_usage !== true
			)
		) {
			throw new Error("Inference stream options are outside the approved usage-only setting");
		}
		return;
	}

	const allowedAnthropicKeys = new Set(["model", "max_tokens", "messages", "stream"]);
	if (path !== "/v1/messages" || Object.keys(value).some((key) => !allowedAnthropicKeys.has(key))) {
		throw new Error("Anthropic Messages body contains an unsupported field");
	}
	if (
		!Array.isArray(value.messages) ||
		value.messages.length !== 1 ||
		!value.messages[0] ||
		Object.keys(value.messages[0]).some((key) => !["role", "content"].includes(key)) ||
		value.messages[0].role !== "user" ||
		value.messages[0].content !== prompt
	) {
		throw new Error("Anthropic Messages body must contain exactly the synthetic user prompt");
	}
	if (!Number.isInteger(value.max_tokens) || value.max_tokens < 1 || value.max_tokens > 128) {
		throw new Error("Anthropic Messages output limit must be between 1 and 128 tokens");
	}
	if (value.stream !== true) throw new Error("Anthropic Messages inference must use the approved streaming mode");
}

function normalizeRoutes(routes) {
	const normalized = routes.map((route) => {
		if (!route || typeof route.host !== "string" || typeof route.path !== "string" || typeof route.method !== "string") {
			throw new Error("Broker-0 route rules must have a host, path, and method");
		}
		const method = route.method.toUpperCase();
		const expectedHost = ROUTES.get(`${route.kind}:${method}:${route.path}`);
		if (!expectedHost || route.host.toLowerCase() !== expectedHost) {
			throw new Error("Broker-0 route rule is outside the fixed live-test route set");
		}
		const search = route.path === "/v1/messages" ? "?beta=true" : "";
		return { host: expectedHost, path: route.path, search, method, kind: route.kind };
	});
	const keys = normalized.map(({ host, path, method }) => `${host}:${method}:${path}`);
	if (new Set(keys).size !== keys.length) throw new Error("Broker-0 route rules must not contain duplicates");
	return normalized;
}

export class Broker0 {
	constructor({
		databasePath,
		runId,
		deadlineAtMs,
		maxTotalRequests = 20,
		maxInferenceRequests = 1,
		routes,
		syntheticPrompt,
		transport = globalThis.fetch,
		now = Date.now,
	}) {
		if (!databasePath || !runId || !Number.isSafeInteger(deadlineAtMs)) {
			throw new Error("Broker-0 requires a database path, run ID, and fixed deadline");
		}
		if (!Array.isArray(routes) || routes.length === 0) throw new Error("Broker-0 requires exact route rules");
		if (!Number.isInteger(maxTotalRequests) || maxTotalRequests < 1 || maxTotalRequests > MAX_TOTAL_REQUESTS) {
			throw new Error("Invalid total-request limit");
		}
		if (!Number.isInteger(maxInferenceRequests) || maxInferenceRequests !== 1) {
			throw new Error("The live-test inference limit must be exactly one physical request");
		}
		if (!syntheticPrompt || typeof transport !== "function") {
			throw new Error("Broker-0 requires a synthetic prompt and transport");
		}
		const configuredAtMs = now();
		if (
			!Number.isSafeInteger(configuredAtMs) ||
			deadlineAtMs <= configuredAtMs ||
			deadlineAtMs - configuredAtMs > MAX_RUN_DURATION_MS
		) {
			throw new Error("Broker-0 deadline must be within the next ten minutes");
		}

		const normalizedRoutes = normalizeRoutes(routes);
		const inferenceRoutes = normalizedRoutes.filter(({ kind }) => kind === "inference");
		if (inferenceRoutes.length !== 1) {
			throw new Error("Broker-0 requires exactly one inference protocol route");
		}
		this.inferencePath = inferenceRoutes[0].path;
		this.db = new DatabaseSync(databasePath);
		this.db.exec("PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL;");
		this.db.exec(`
			CREATE TABLE IF NOT EXISTS run (
				id INTEGER PRIMARY KEY CHECK (id = 1),
				run_id TEXT NOT NULL,
				deadline_at_ms INTEGER NOT NULL,
				max_total_requests INTEGER NOT NULL,
				max_inference_requests INTEGER NOT NULL,
				routes_json TEXT NOT NULL,
				selected_model_id TEXT,
				copilot_api_host TEXT,
				stopped INTEGER NOT NULL DEFAULT 0
			);
			CREATE TABLE IF NOT EXISTS catalog_models (
				model_id TEXT PRIMARY KEY,
				picker_enabled INTEGER NOT NULL,
				policy_state TEXT,
				capability_type TEXT,
				supported_endpoints_json TEXT NOT NULL DEFAULT '[]'
			);
			CREATE TABLE IF NOT EXISTS attempts (
				attempt_id TEXT PRIMARY KEY,
				kind TEXT NOT NULL,
				method TEXT NOT NULL,
				origin TEXT NOT NULL,
				path TEXT NOT NULL,
				state TEXT NOT NULL CHECK (state IN ('reserved', 'response', 'unknown')),
				response_status INTEGER,
				started_at_ms INTEGER NOT NULL
			);
			CREATE TABLE IF NOT EXISTS denials (
				denial_id TEXT PRIMARY KEY,
				method TEXT NOT NULL,
				origin TEXT NOT NULL,
				path TEXT NOT NULL,
				reason TEXT NOT NULL,
				denied_at_ms INTEGER NOT NULL
			);
		`);
		const catalogColumns = this.db.prepare("PRAGMA table_info(catalog_models)").all();
		if (!catalogColumns.some(({ name }) => name === "capability_type")) {
			if (catalogColumns.some(({ name }) => name === "api_type")) {
				this.db.exec("ALTER TABLE catalog_models RENAME COLUMN api_type TO capability_type");
			} else {
				this.db.exec("ALTER TABLE catalog_models ADD COLUMN capability_type TEXT");
			}
			if (!catalogColumns.some(({ name }) => name === "supported_endpoints_json")) {
				this.db.exec("ALTER TABLE catalog_models ADD COLUMN supported_endpoints_json TEXT NOT NULL DEFAULT '[]'");
			}
		}

		const existing = this.db.prepare("SELECT * FROM run WHERE id = 1").get();
		const routesJson = JSON.stringify(normalizedRoutes);
		if (existing) {
			if (
				existing.run_id !== runId ||
				existing.deadline_at_ms !== deadlineAtMs ||
				existing.max_total_requests !== maxTotalRequests ||
				existing.max_inference_requests !== maxInferenceRequests ||
				existing.routes_json !== routesJson
			) {
				this.db.close();
				throw new Error("Existing ledger run configuration does not match");
			}
		} else {
			this.db
				.prepare(
					"INSERT INTO run (id, run_id, deadline_at_ms, max_total_requests, max_inference_requests, routes_json, selected_model_id) VALUES (1, ?, ?, ?, ?, ?, NULL)",
				)
				.run(runId, deadlineAtMs, maxTotalRequests, maxInferenceRequests, routesJson);
		}

		this.runId = runId;
		this.deadlineAtMs = deadlineAtMs;
		this.maxTotalRequests = maxTotalRequests;
		this.maxInferenceRequests = maxInferenceRequests;
		this.routes = normalizedRoutes;
		this.selectedModelId = existing?.selected_model_id ?? null;
		this.copilotApiHost = existing?.copilot_api_host ?? null;
		if (this.copilotApiHost && !/^api\.[a-z0-9-]+\.githubcopilot\.com$/u.test(this.copilotApiHost)) {
			this.db.close();
			throw new Error("Persisted Copilot API host is not trusted");
		}
		this.syntheticPrompt = syntheticPrompt;
		this.transport = transport;
		this.now = now;
		this.activeControllers = new Set();
		if (this.selectedModelId) {
			const model = this.db.prepare("SELECT * FROM catalog_models WHERE model_id = ?").get(this.selectedModelId);
			if (
				!model ||
				model.picker_enabled !== 1 ||
				model.policy_state !== "enabled" ||
				!isEligibleForInferencePath(model, this.inferencePath)
			) {
				this.db.close();
				throw new Error("Persisted model selection is not catalog-confirmed as enabled");
			}
		}
	}

	deny(url, method, reason) {
		this.db
			.prepare("INSERT INTO denials (denial_id, method, origin, path, reason, denied_at_ms) VALUES (?, ?, ?, ?, ?, ?)")
			.run(randomUUID(), method, url.origin, url.pathname, reason, this.now());
		throw new Error(`Broker-0 denied request: ${reason}`);
	}

	reserve(url, method, kind) {
		const attemptId = randomUUID();
		let rejection;
		this.db.exec("BEGIN IMMEDIATE");
		try {
			const run = this.db.prepare("SELECT * FROM run WHERE id = 1").get();
			if (!run || run.run_id !== this.runId || run.stopped) {
				rejection = new Error("Broker-0 is stopped or its ledger is invalid");
			} else if (this.now() >= run.deadline_at_ms) {
				this.db.prepare("UPDATE run SET stopped = 1 WHERE id = 1").run();
				rejection = new Error("Broker-0 time limit reached");
			} else {
				const totals = this.db
					.prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN kind = 'inference' THEN 1 ELSE 0 END) AS inference FROM attempts")
					.get();
				if (totals.total >= run.max_total_requests) {
					rejection = new Error("Broker-0 request limit reached");
				} else if (kind === "inference" && totals.inference >= run.max_inference_requests) {
					rejection = new Error("Broker-0 physical inference limit reached");
				} else {
					this.db
						.prepare(
							"INSERT INTO attempts (attempt_id, kind, method, origin, path, state, started_at_ms) VALUES (?, ?, ?, ?, ?, 'reserved', ?)",
						)
						.run(attemptId, kind, method, url.origin, url.pathname, this.now());
				}
			}
			this.db.exec("COMMIT");
		} catch (error) {
			this.db.exec("ROLLBACK");
			throw error;
		}
		if (rejection) throw rejection;
		return attemptId;
	}

	finish(attemptId, state, status = null) {
		this.db
			.prepare("UPDATE attempts SET state = ?, response_status = ? WHERE attempt_id = ? AND state = 'reserved'")
			.run(state, status, attemptId);
	}

	async fetch(input, init = {}) {
		const { source, url, method } = requestParts(input, init);
		if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443")) {
			return this.deny(url, method, "untrusted_origin");
		}
		if (url.hash) return this.deny(url, method, "unexpected_url_component");
		let decodedPath;
		try {
			decodedPath = decodeURIComponent(url.pathname);
		} catch {
			return this.deny(url, method, "invalid_path");
		}
		if (POLICY_PATH.test(decodedPath)) return this.deny(url, method, "model_policy_mutation");

		const route = this.routes.find(
			(candidate) =>
				(candidate.host === url.hostname.toLowerCase() ||
					(candidate.host === "$copilot-api" && this.copilotApiHost === url.hostname.toLowerCase())) &&
				candidate.path === url.pathname &&
				candidate.search === url.search &&
				candidate.method === method,
		);
		if (!route) {
			return this.deny(url, method, url.search ? "unexpected_url_component" : "route_not_allowlisted");
		}

		if (route.kind === "inference") {
			if (!this.selectedModelId) return this.deny(url, method, "model_not_confirmed_enabled");
			try {
				const body = init.body ?? (source ? await source.clone().text() : undefined);
				inspectSyntheticBody(body, {
					modelId: this.selectedModelId,
					prompt: this.syntheticPrompt,
					path: route.path,
				});
			} catch (error) {
				return this.deny(url, method, error.message);
			}
		}

		const externalSignals = [init.signal, source?.signal].filter(Boolean);
		if (externalSignals.some((signal) => signal.aborted)) {
			this.stop();
			return this.deny(url, method, "cancelled_before_dispatch");
		}

		const attemptId = this.reserve(url, method, route.kind);
		const controller = new AbortController();
		this.activeControllers.add(controller);
		const signals = [controller.signal];
		let cancellationPersistenceError;
		const stopForCancellation = () => {
			try {
				this.stop();
			} catch (error) {
				cancellationPersistenceError = error;
				controller.abort(error);
			}
		};
		for (const signal of externalSignals) {
			signals.push(signal);
			signal.addEventListener("abort", stopForCancellation, { once: true });
		}
		if (externalSignals.some((signal) => signal.aborted)) stopForCancellation();
		signals.push(AbortSignal.timeout(Math.max(1, this.deadlineAtMs - this.now())));
		const requestInit = { ...init, redirect: "error", signal: AbortSignal.any(signals) };
		try {
			const response = await this.transport(input, requestInit);
			if (route.kind === "token" && response.ok) {
				const payload = await response.clone().json();
				const token = payload?.token;
				const proxyHost = typeof token === "string" ? token.match(/(?:^|;)proxy-ep=([^;]+)/u)?.[1] : undefined;
				if (
					!proxyHost ||
					!/^proxy\.[a-z0-9-]+\.githubcopilot\.com$/u.test(proxyHost)
				) {
					throw new Error("Broker-0 could not pin the Copilot API endpoint");
				}
				const apiHost = proxyHost.replace(/^proxy\./u, "api.");
				this.db.exec("BEGIN IMMEDIATE");
				try {
					const current = this.db.prepare("SELECT copilot_api_host FROM run WHERE id = 1").get();
					if (current.copilot_api_host && current.copilot_api_host !== apiHost) {
						throw new Error("Copilot API endpoint changed during the test run");
					}
					this.db.prepare("UPDATE run SET copilot_api_host = ? WHERE id = 1").run(apiHost);
					this.db.exec("COMMIT");
					this.copilotApiHost = apiHost;
				} catch (error) {
					this.db.exec("ROLLBACK");
					throw error;
				}
			}
			if (route.kind === "catalog" && response.ok) {
				const payload = await response.clone().json();
				if (!payload || !Array.isArray(payload.data)) {
					throw new Error("Broker-0 could not verify the provider catalog response");
				}
				this.db.exec("BEGIN IMMEDIATE");
				try {
					for (const item of payload.data) {
						if (!item || typeof item.id !== "string") continue;
						this.db
							.prepare(
								"INSERT OR REPLACE INTO catalog_models (model_id, picker_enabled, policy_state, capability_type, supported_endpoints_json) VALUES (?, ?, ?, ?, ?)",
							)
							.run(
								item.id,
								item.model_picker_enabled === true ? 1 : 0,
								typeof item.policy?.state === "string" ? item.policy.state : null,
								typeof item.capabilities?.type === "string" ? item.capabilities.type : null,
								JSON.stringify(
									Array.isArray(item.supported_endpoints)
										? item.supported_endpoints.filter((endpoint) =>
											["/chat/completions", "/responses", "/v1/messages"].includes(endpoint))
										: [],
								),
							);
					}
					this.db.exec("COMMIT");
				} catch (error) {
					this.db.exec("ROLLBACK");
					throw error;
				}
			}
			this.finish(attemptId, "response", response.status);
			return response;
		} catch (error) {
			this.finish(attemptId, "unknown");
			throw cancellationPersistenceError ?? error;
		} finally {
			for (const signal of externalSignals) signal.removeEventListener("abort", stopForCancellation);
			this.activeControllers.delete(controller);
		}
	}

	stop() {
		this.db.exec("BEGIN IMMEDIATE");
		try {
			this.db.prepare("UPDATE run SET stopped = 1 WHERE id = 1").run();
			this.db.exec("COMMIT");
			for (const controller of this.activeControllers) controller.abort(new Error("Broker-0 stopped"));
		} catch (error) {
			this.db.exec("ROLLBACK");
			throw error;
		}
	}

	selectModel(modelId) {
		const model = this.db.prepare("SELECT * FROM catalog_models WHERE model_id = ?").get(modelId);
		if (
			!model ||
			model.picker_enabled !== 1 ||
			model.policy_state !== "enabled" ||
			!isEligibleForInferencePath(model, this.inferencePath)
		) {
			throw new Error("Broker-0 requires a catalog-confirmed, already-enabled model for its inference route");
		}
		const result = this.db.prepare("UPDATE run SET selected_model_id = ? WHERE id = 1 AND stopped = 0").run(modelId);
		if (result.changes !== 1) throw new Error("Broker-0 is stopped");
		this.selectedModelId = modelId;
	}

	snapshot() {
		return {
			run: this.db.prepare("SELECT run_id, deadline_at_ms, max_total_requests, max_inference_requests, selected_model_id, copilot_api_host, stopped FROM run WHERE id = 1").get(),
			attempts: this.db.prepare("SELECT attempt_id, kind, method, origin, path, state, response_status FROM attempts ORDER BY started_at_ms, attempt_id").all(),
			denials: this.db.prepare("SELECT method, origin, path, reason FROM denials ORDER BY denied_at_ms").all(),
			catalog: this.db.prepare("SELECT model_id, picker_enabled, policy_state, capability_type, supported_endpoints_json FROM catalog_models ORDER BY model_id").all(),
		};
	}

	close() {
		this.db.close();
	}
}

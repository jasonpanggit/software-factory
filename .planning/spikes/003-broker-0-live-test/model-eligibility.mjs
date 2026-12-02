const OPENAI_COMPLETIONS_MODEL_ID = /^gpt-(?:4\.1|4o)(?:-|$)/iu;
const OPENAI_RESPONSES_MODEL_ID = "gpt-5.6-sol";
const ANTHROPIC_MESSAGES_MODEL_ID = "claude-haiku-4.5";

/** Return whether a live catalog record is eligible for this OpenAI Completions probe. */
export function isKnownOpenAICompletionsCandidate(model) {
	return (
		typeof model?.model_id === "string" &&
		model.capability_type === "chat" &&
		(
			OPENAI_COMPLETIONS_MODEL_ID.test(model.model_id) ||
			(model.model_id === "mai-code-2-flash" &&
				JSON.parse(model.supported_endpoints_json ?? "[]").includes("/chat/completions"))
		)
	);
}

/** Return whether this live catalog record supports the bounded Responses probe. */
export function isKnownOpenAIResponsesCandidate(model) {
	return model?.model_id === OPENAI_RESPONSES_MODEL_ID &&
		model.capability_type === "chat" &&
		JSON.parse(model.supported_endpoints_json ?? "[]").includes("/responses");
}

/** Return whether a live catalog record is eligible for this bounded Anthropic Messages probe. */
export function isKnownAnthropicMessagesCandidate(model) {
	return model?.model_id === ANTHROPIC_MESSAGES_MODEL_ID && model.capability_type === "chat";
}

/** Check model eligibility against the one inference path configured for this run. */
export function isEligibleForInferencePath(model, path) {
	if (path === "/chat/completions") return isKnownOpenAICompletionsCandidate(model);
	if (path === "/responses") return isKnownOpenAIResponsesCandidate(model);
	if (path === "/v1/messages") return isKnownAnthropicMessagesCandidate(model);
	return false;
}

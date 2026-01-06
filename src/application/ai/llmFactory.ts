import { ChatOpenAI } from "@langchain/openai";
import { initChatModel } from "langchain/chat_models/universal";
import { BaseChatModel } from "@langchain/core/language_models/chat_models";
import { agentConfig } from "@/core/config/agentConfig";

export interface CreateModelOptions {
	modelName?: string;
	temperature?: number;
	modelProvider?: string;
	baseUrl?: string;
	apiKey?: string;
}

const modelCache = new Map<string, BaseChatModel>();

function shouldUseInitChatModel(modelProvider?: string, baseUrl?: string): boolean {
	return !!modelProvider && modelProvider !== "openai" && !baseUrl;
}

function getCacheKey(
	modelName: string,
	temperature: number,
	modelProvider?: string,
	baseUrl?: string,
): string {
	return `${modelName}-${temperature}-${modelProvider ?? "default"}-${baseUrl ?? "default"}`;
}

/**
 * Creates a chat model instance with proper configuration for both native OpenAI
 * and OpenAI-compatible APIs (like OpenRouter).
 *
 * Strategy:
 * - If baseUrl is set (OpenRouter, Azure, etc.) → use ChatOpenAI with custom baseURL
 * - If modelProvider is set and no baseURL → use initChatModel for other providers (Anthropic, etc.)
 * - Otherwise → use ChatOpenAI with default OpenAI endpoint
 *
 * All options fallback to global LLM_* settings if not provided.
 *
 * @param options - Configuration options for the model
 * @returns A BaseChatModel instance
 *
 * @example
 * ```ts
 * const model = await createChatModel();
 *
 * const model = await createChatModel({
 *   modelName: "gpt-4o-mini",
 *   temperature: 0.1,
 * });
 *
 * const model = await createChatModel({
 *   modelName: "claude-3-opus",
 *   modelProvider: "anthropic",
 *   apiKey: "different-api-key",
 * });
 * ```
 */
export async function createChatModel(options: CreateModelOptions = {}): Promise<BaseChatModel> {
	const {
		modelName = agentConfig.LLM_MODEL_NAME,
		temperature = agentConfig.LLM_TEMPERATURE,
		modelProvider = agentConfig.LLM_MODEL_PROVIDER,
		baseUrl = agentConfig.LLM_BASE_URL,
		apiKey = agentConfig.LLM_API_KEY,
	} = options;

	const cacheKey = getCacheKey(modelName, temperature, modelProvider, baseUrl);

	const cached = modelCache.get(cacheKey);
	if (cached) {
		return cached;
	}

	let model: BaseChatModel;

	if (shouldUseInitChatModel(modelProvider, baseUrl)) {
		model = await initChatModel(modelName, {
			modelProvider: modelProvider,
			temperature,
			apiKey: apiKey,
		});
	} else {
		model = new ChatOpenAI({
			apiKey: apiKey,
			temperature,
			model: modelName,
			configuration: baseUrl
				? {
						apiKey: apiKey,
						baseURL: baseUrl,
					}
				: undefined,
		});
	}

	modelCache.set(cacheKey, model);
	return model;
}

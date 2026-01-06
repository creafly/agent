import { createMiddleware, AIMessage } from "langchain";
import { logger } from "@/core/logger";
import { moderationConfig } from "@/core/config/moderationConfig";
import { agentConfig } from "@/core/config/agentConfig";
import { MODERATION_SYSTEM_PROMPT } from "./prompts";
import { createChatModel } from "@/application/ai/llmFactory";
import {
	ModerationConfig,
	ModerationResult,
	ModerationSeverity,
	ModerationCategory,
	DEFAULT_CATEGORIES,
	DEFAULT_REJECTION_MESSAGE,
} from "./config";

interface FlaggedRequestPayload {
	tenantId: string;
	userId: string;
	conversationId?: string;
	messageContent: string;
	reason: string;
	severity: ModerationSeverity;
	aiConfidence: number;
	categories: ModerationCategory[];
}

/**
 * Creates a moderation middleware that uses an AI model to analyze user messages
 * for potentially harmful or policy-violating content.
 *
 * This middleware:
 * 1. Sends user messages to a separate moderation LLM for analysis
 * 2. Reports flagged requests to the support service
 * 3. Optionally blocks flagged requests
 * 4. Applies size limits to prevent bypass via large payloads
 *
 * @param config - Configuration options for the moderation
 * @returns Middleware function to add to the agent
 *
 * @example
 * ```ts
 * const agent = createAgent({
 *   model: "gpt-4o",
 *   middleware: [
 *     moderationMiddleware({
 *       blockFlagged: false,
 *       logFlagged: true,
 *     }),
 *   ],
 * });
 * ```
 */
export function moderationMiddleware(config: ModerationConfig = {}) {
	const {
		enabled = moderationConfig.LLM_MODERATION_ENABLED,
		modelName = moderationConfig.LLM_MODERATION_MODEL_NAME,
		confidenceThreshold = moderationConfig.LLM_MODERATION_CONFIDENCE_THRESHOLD,
		supportServiceUrl = moderationConfig.SUPPORT_SERVICE_URL,
		supportInternalApiKey = moderationConfig.SUPPORT_INTERNAL_API_KEY,
		logFlagged = true,
		categories = DEFAULT_CATEGORIES,
		blockFlagged = false,
		rejectionMessage = DEFAULT_REJECTION_MESSAGE,
	} = config;

	const MAX_CONTENT_LENGTH = 10000;

	async function analyzeContent(content: string): Promise<ModerationResult> {
		try {
			const truncatedContent =
				content.length > MAX_CONTENT_LENGTH ? content.substring(0, MAX_CONTENT_LENGTH) : content;

			const model = await createChatModel({
				modelName: modelName,
				temperature: moderationConfig.LLM_MODERATION_TEMPERATURE,
				modelProvider: moderationConfig.LLM_MODERATION_MODEL_PROVIDER ?? agentConfig.LLM_MODEL_PROVIDER,
				baseUrl: moderationConfig.LLM_MODERATION_BASE_URL ?? agentConfig.LLM_BASE_URL,
				apiKey: moderationConfig.LLM_MODERATION_API_KEY ?? agentConfig.LLM_API_KEY,
			});

			const response = await model.invoke([
				{ role: "system", content: MODERATION_SYSTEM_PROMPT },
				{ role: "user", content: `Analyze this message:\n\n${truncatedContent}` },
			]);

			const responseText =
				typeof response.content === "string" ? response.content : JSON.stringify(response.content);

			const jsonMatch = responseText.match(/\{[\s\S]*\}/);
			if (!jsonMatch) {
				logger.warn("Moderation model did not return valid JSON");
				return {
					isFlagged: false,
					confidence: 0,
					severity: "low",
					categories: [],
					reason: "Unable to parse moderation response",
				};
			}

			const result = JSON.parse(jsonMatch[0]) as ModerationResult;

			result.categories = result.categories.filter((cat) => categories.includes(cat));

			if (result.isFlagged && result.categories.length === 0) {
				result.isFlagged = false;
			}

			return result;
		} catch (error) {
			logger.error({ error }, "Moderation analysis failed");
			return {
				isFlagged: false,
				confidence: 0,
				severity: "low",
				categories: [],
				reason: "Moderation analysis failed",
			};
		}
	}

	async function reportToSupportService(payload: FlaggedRequestPayload): Promise<void> {
		if (!supportServiceUrl || !supportInternalApiKey) {
			logger.warn("Support service URL or internal API key not configured, skipping report");
			return;
		}

		try {
			const response = await fetch(`${supportServiceUrl}/api/v1/internal/flagged-requests`, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					"X-Internal-API-Key": supportInternalApiKey,
				},
				body: JSON.stringify(payload),
			});

			if (!response.ok) {
				logger.error(
					{ status: response.status, statusText: response.statusText },
					"Failed to report flagged request to support service",
				);
			} else {
				logger.info(
					{ categories: payload.categories },
					"Flagged request reported to support service",
				);
			}
		} catch (error) {
			logger.error({ error }, "Failed to send report to support service");
		}
	}

	return createMiddleware({
		name: "ModerationMiddleware",
		beforeAgent: {
			hook: async (state, runConfig) => {
				if (!enabled) {
					return;
				}

				if (!state.messages || state.messages.length === 0) {
					return;
				}

				const lastMessage = state.messages.at(-1);
				if (!lastMessage || lastMessage.type !== "human") {
					return;
				}

				const content = lastMessage.content.toString();

				const MAX_ALLOWED_CONTENT = 50000;
				if (content.length > MAX_ALLOWED_CONTENT) {
					logger.warn(
						{ contentLength: content.length, maxAllowed: MAX_ALLOWED_CONTENT },
						"Content exceeds maximum allowed length",
					);

					if (blockFlagged) {
						return {
							messages: [
								new AIMessage("Your message is too long. Please shorten it and try again."),
							],
							jumpTo: "end" as const,
						};
					}
				}

				const result = await analyzeContent(content);

				const shouldReport = result.isFlagged && result.confidence >= confidenceThreshold;

				if (shouldReport) {
					if (logFlagged) {
						logger.warn(
							{
								confidence: result.confidence,
								severity: result.severity,
								categories: result.categories,
								reason: result.reason,
								contentLength: content.length,
							},
							"Content flagged by moderation",
						);
					}

					const configurable = (runConfig?.configurable || {}) as Record<string, unknown>;
					const tenantId = (configurable.tenant_id as string) || "unknown";
					const userId = (configurable.user_id as string) || "unknown";
					const conversationId = configurable.thread_id as string | undefined;

					reportToSupportService({
						tenantId,
						userId,
						conversationId,
						messageContent: content.substring(0, MAX_CONTENT_LENGTH),
						reason: result.reason,
						severity: result.severity,
						aiConfidence: result.confidence,
						categories: result.categories,
					}).catch((error) => {
						logger.error({ error }, "Failed to report flagged request");
					});

					if (blockFlagged && result.isFlagged && result.confidence >= confidenceThreshold) {
						return {
							messages: [new AIMessage(rejectionMessage)],
							jumpTo: "end" as const,
						};
					}
				}

				return;
			},
			canJumpTo: ["end"],
		},
	});
}

export type {
	ModerationConfig,
	ModerationResult,
	ModerationCategory,
	ModerationSeverity,
} from "./config";

export { DEFAULT_CATEGORIES, DEFAULT_REJECTION_MESSAGE } from "./config";

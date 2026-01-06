import { DynamicStructuredTool } from "@langchain/core/tools";
import {
	createAgent,
	summarizationMiddleware,
	toolCallLimitMiddleware,
	piiMiddleware,
} from "langchain";
import { agentConfig } from "@/core/config/agentConfig";
import { SUPERVISOR_PROMPT } from "@/application/ai/prompts/supervisor";
import { generateEmailTool } from "@/application/ai/subagents/email-generator/emailGeneratorSubagent";
import { generateImageTool } from "@/application/ai/subagents/image-generator/imageGeneratorSubagent";
import { generateVideoTool } from "@/application/ai/subagents/video-generator/videoGeneratorSubagent";
import { contentFilterMiddleware } from "@/application/ai/middleware/content-filter";
import { promptInjectionMiddleware } from "@/application/ai/middleware/prompt-injection";
import { moderationMiddleware } from "@/application/ai/middleware/moderation";
import { getMCPToolsFromEnv } from "@/infra/mcp/lazy-loader";
import { logger } from "@/core/logger";
import { createChatModel } from "@/application/ai/llmFactory";

let cachedAgent: ReturnType<typeof createAgent> | null = null;
let mcpToolsLoaded = false;

async function createEmailAgent(
	additionalTools: DynamicStructuredTool[] = [],
): Promise<ReturnType<typeof createAgent>> {
	const allTools = [generateEmailTool, generateImageTool, generateVideoTool, ...additionalTools];
	const model = await createChatModel();
	const summarizationModel = await createChatModel({
		modelName: agentConfig.LLM_SUMMARIZATION_MODEL_NAME,
		temperature: agentConfig.LLM_SUMMARIZATION_TEMPERATURE,
		modelProvider: agentConfig.LLM_SUMMARIZATION_MODEL_PROVIDER ?? agentConfig.LLM_MODEL_PROVIDER,
		baseUrl: agentConfig.LLM_SUMMARIZATION_BASE_URL ?? agentConfig.LLM_BASE_URL,
		apiKey: agentConfig.LLM_SUMMARIZATION_API_KEY ?? agentConfig.LLM_API_KEY,
	});

	return createAgent({
		model,
		tools: allTools,
		systemPrompt: SUPERVISOR_PROMPT,
		middleware: [
			moderationMiddleware({
				logFlagged: true,
				blockFlagged: false,
			}),
			contentFilterMiddleware({
				logBlocked: true,
			}),
			promptInjectionMiddleware({
				logBlocked: true,
			}),
			piiMiddleware("email", {
				strategy: "redact",
				applyToInput: true,
			}),
			summarizationMiddleware({
				model: summarizationModel,
				trigger: { tokens: agentConfig.LLM_SUMMARIZATION_TRIGGER_TOKENS },
				keep: { messages: agentConfig.LLM_SUMMARIZATION_KEEP_MESSAGES },
			}),
			toolCallLimitMiddleware({
				threadLimit: agentConfig.LLM_TOOL_CALL_THREAD_LIMIT,
				runLimit: agentConfig.LLM_TOOL_CALL_RUN_LIMIT,
			}),
		],
	});
}

export async function getEmailAgent(): Promise<ReturnType<typeof createAgent>> {
	if (cachedAgent && mcpToolsLoaded) {
		return cachedAgent;
	}

	let mcpTools: DynamicStructuredTool[] = [];
	if (agentConfig.MCP_URLS.length > 0 && !mcpToolsLoaded) {
		try {
			logger.info("Loading MCP tools...");
			mcpTools = await getMCPToolsFromEnv();
			logger.info({ count: mcpTools.length }, "MCP tools loaded");
			mcpToolsLoaded = true;
		} catch (error) {
			logger.error({ error }, "Failed to load MCP tools, continuing without them");
			mcpToolsLoaded = true;
		}
	} else {
		mcpToolsLoaded = true;
	}

	cachedAgent = await createEmailAgent(mcpTools);
	return cachedAgent;
}

export type EmailAgentResult = {
	messages: unknown[];
	structuredResponse?: unknown;
};

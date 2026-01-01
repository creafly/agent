import { ChatOpenAI } from "@langchain/openai";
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
import { contentFilterMiddleware } from "@/application/ai/middleware/content-filter";
import { promptInjectionMiddleware } from "@/application/ai/middleware/prompt-injection";
import { moderationMiddleware } from "@/application/ai/middleware/moderation";
import { getMCPToolsFromEnv } from "@/infra/mcp/lazy-loader";
import { logger } from "@/core/logger";

let cachedModel: ChatOpenAI | null = null;

function getModel(): ChatOpenAI {
	if (!cachedModel) {
		cachedModel = new ChatOpenAI({
			apiKey: agentConfig.LLM_API_KEY,
			temperature: agentConfig.LLM_TEMPERATURE,
			model: agentConfig.LLM_MODEL_NAME,
			configuration: {
				apiKey: agentConfig.LLM_API_KEY,
				baseURL: agentConfig.LLM_BASE_URL,
			},
		});
	}
	return cachedModel;
}

let cachedAgent: ReturnType<typeof createAgent> | null = null;
let mcpToolsLoaded = false;

async function createEmailAgent(
	additionalTools: DynamicStructuredTool[] = [],
): Promise<ReturnType<typeof createAgent>> {
	const allTools = [generateEmailTool, ...additionalTools];

	return createAgent({
		model: getModel(),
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
				model: agentConfig.LLM_SUMMARIZATION_MODEL_NAME,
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

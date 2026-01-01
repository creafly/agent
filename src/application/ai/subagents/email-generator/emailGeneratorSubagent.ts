import { ChatOpenAI } from "@langchain/openai";
import { createAgent, tool, toolStrategy } from "langchain";
import { z } from "zod";
import { listTemplatesTool } from "@/application/ai/tools/listTemplates";
import { describeBlocksTool } from "@/application/ai/tools/describeBlocks";
import { getCurrentDateTool } from "@/application/ai/tools/getCurrentDate";
import { agentConfig } from "@/core/config/agentConfig";
import { EMAIL_GENERATOR_PROMPT } from "@/application/ai/prompts/email_generator";
import { EmailGeneratorOutputSchemas } from "@/application/ai/subagents/email-generator/schemas";

let cachedModel: ChatOpenAI | null = null;
let cachedSubagent: ReturnType<typeof createAgent> | null = null;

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

function getEmailGeneratorSubagent(): ReturnType<typeof createAgent> {
	if (!cachedSubagent) {
		cachedSubagent = createAgent({
			model: getModel(),
			tools: [listTemplatesTool, describeBlocksTool, getCurrentDateTool],
			systemPrompt: EMAIL_GENERATOR_PROMPT,
			responseFormat: toolStrategy(EmailGeneratorOutputSchemas),
		});
	}
	return cachedSubagent;
}

export const generateEmailTool = tool(
	async ({ task, tenantBranding }) => {
		let fullTask = task;
		if (tenantBranding) {
			fullTask = `${task}\n\nBranding Context:\n${tenantBranding}`;
		}

		const subagent = getEmailGeneratorSubagent();
		const result = await subagent.invoke({
			messages: [{ role: "user", content: fullTask }],
		});

		return JSON.stringify(result.structuredResponse);
	},
	{
		name: "generate_email",
		description: `Generate a professional email template based on user requirements.
    
Available templates:
- welcome: Simple welcome email with username and actionUrl
- media_digest: Flexible template with custom blocks for rich content
- order_confirmation: Order confirmation with items and totals
- password_reset: Password reset with secure link
- newsletter: Flexible newsletter template with custom blocks for articles and content

Use this tool when the user wants to create or generate an email.`,
		schema: z.object({
			task: z
				.string()
				.describe(
					"Detailed description of the email to generate, including recipient info, purpose, and any specific content"
				),
			tenantBranding: z
				.string()
				.optional()
				.describe("Optional branding context (brand name, colors, logo URL) to apply to the email"),
		}),
	}
);

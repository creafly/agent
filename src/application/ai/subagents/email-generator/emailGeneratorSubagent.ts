import { createAgent, tool, toolStrategy } from "langchain";
import { z } from "zod";
import { listTemplatesTool } from "@/application/ai/tools/listTemplates";
import { describeBlocksTool } from "@/application/ai/tools/describeBlocks";
import { getCurrentDateTool } from "@/application/ai/tools/getCurrentDate";
import { EMAIL_GENERATOR_PROMPT } from "@/application/ai/prompts/email_generator";
import { EmailGeneratorOutputSchemas } from "@/application/ai/subagents/email-generator/schemas";
import { createChatModel } from "@/application/ai/llmFactory";
import { agentConfig } from "@/core/config/agentConfig";
import { logger } from "@/core/logger";

let cachedSubagent: ReturnType<typeof createAgent> | null = null;

async function getEmailGeneratorSubagent(): Promise<ReturnType<typeof createAgent>> {
	if (!cachedSubagent) {
		const model = await createChatModel({
			modelName: agentConfig.LLM_EMAIL_MODEL_NAME,
			temperature: agentConfig.LLM_EMAIL_TEMPERATURE,
			modelProvider: agentConfig.LLM_EMAIL_MODEL_PROVIDER ?? agentConfig.LLM_MODEL_PROVIDER,
			baseUrl: agentConfig.LLM_EMAIL_BASE_URL ?? agentConfig.LLM_BASE_URL,
			apiKey: agentConfig.LLM_EMAIL_API_KEY ?? agentConfig.LLM_API_KEY,
		});
		cachedSubagent = createAgent({
			model,
			tools: [listTemplatesTool, describeBlocksTool, getCurrentDateTool],
			systemPrompt: EMAIL_GENERATOR_PROMPT,
			responseFormat: toolStrategy(EmailGeneratorOutputSchemas),
		});
	}
	return cachedSubagent;
}

export const generateEmailTool = tool(
	async ({ task, tenantBranding }) => {
		if (!agentConfig.LLM_EMAIL_ENABLED) {
			logger.info("Email generation is disabled");
			return JSON.stringify({
				type: "error",
				message:
					"Email generation is currently unavailable. This feature has been disabled by the administrator.",
			});
		}

		let fullTask = task;
		if (tenantBranding) {
			fullTask = `${task}\n\nBranding Context:\n${tenantBranding}`;
		}

		const subagent = await getEmailGeneratorSubagent();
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
					"Detailed description of the email to generate, including recipient info, purpose, and any specific content",
				),
			tenantBranding: z
				.string()
				.optional()
				.describe("Optional branding context (brand name, colors, logo URL) to apply to the email"),
		}),
	},
);

import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import OpenAI from "openai";
import { IMAGE_GENERATOR_PROMPT } from "@/application/ai/prompts/image_generator";
import {
	ImagePromptSchema,
	type ImagePrompt,
	type ImageOutput,
} from "@/application/ai/subagents/image-generator/schemas";
import { createChatModel } from "@/application/ai/llmFactory";
import { extractTextContent, parseJsonResponse } from "@/application/ai/utils";
import { agentConfig } from "@/core/config/agentConfig";
import { logger } from "@/core/logger";
import type { ImageSettings } from "@/infra/generation-jobs/types";

async function generateImagePrompt(
	task: string,
	tenantBranding?: string,
	settings?: ImageSettings,
): Promise<ImagePrompt> {
	const model = await createChatModel({
		modelName: agentConfig.LLM_IMAGE_PROMPT_MODEL_NAME,
		temperature: agentConfig.LLM_IMAGE_PROMPT_TEMPERATURE,
		modelProvider: agentConfig.LLM_IMAGE_PROMPT_MODEL_PROVIDER ?? agentConfig.LLM_MODEL_PROVIDER,
		baseUrl: agentConfig.LLM_IMAGE_PROMPT_BASE_URL ?? agentConfig.LLM_BASE_URL,
		apiKey: agentConfig.LLM_IMAGE_PROMPT_API_KEY ?? agentConfig.LLM_API_KEY,
	});

	let userMessage = `Generate an image prompt for: ${task}`;
	if (tenantBranding) {
		userMessage = `${userMessage}\n\nBranding Context:\n${tenantBranding}`;
	}
	if (settings?.style) {
		userMessage = `${userMessage}\n\nPreferred Style: ${settings.style}`;
	}
	if (settings?.negativePrompt) {
		userMessage = `${userMessage}\n\nAvoid/Exclude: ${settings.negativePrompt}`;
	}

	const schemaDescription = `{
  "prompt": "Detailed prompt for image generation in English (max 1000 chars)",
  "style": "Visual style keywords",
  "summary": "Brief summary of what will be created (1-2 sentences)"
}`;

	const jsonInstructions = `

IMPORTANT: You must respond with ONLY a valid JSON object.
Do NOT include any text before or after the JSON.
Do NOT include code blocks or markdown formatting.

The prompt should be:
- In English
- Detailed and descriptive
- Include style, mood, lighting, composition details
- Maximum 1000 characters

Required JSON structure:
${schemaDescription}`;

	logger.info({ task, hasBranding: !!tenantBranding }, "Generating image prompt");

	const response = await model.invoke([
		new SystemMessage(IMAGE_GENERATOR_PROMPT + jsonInstructions),
		new HumanMessage(userMessage),
	]);

	const textContent = extractTextContent(response);

	const result = parseJsonResponse(textContent, {
		schema: ImagePromptSchema,
		context: "image-prompt",
		fallback: (obj) => ({
			prompt: String(obj.prompt || task).slice(0, 1000),
			style: String(obj.style || "professional, modern"),
			summary: String(obj.summary || "Generated image"),
		}),
	});

	logger.info({ summary: result.summary }, "Image prompt generated");
	return result;
}

async function generateImageWithDallE(
	prompt: string,
	aspectRatio?: string,
): Promise<{
	imageUrl?: string;
	imageBase64?: string;
	revisedPrompt?: string;
}> {
	const apiKey = agentConfig.LLM_IMAGE_API_KEY ?? agentConfig.LLM_API_KEY;
	if (!apiKey) {
		throw new Error("Image API key is not configured");
	}

	const openai = new OpenAI({
		apiKey,
		baseURL: agentConfig.LLM_IMAGE_BASE_URL || undefined,
	});

	let size = agentConfig.LLM_IMAGE_SIZE as "1024x1024" | "1792x1024" | "1024x1792";
	if (aspectRatio) {
		switch (aspectRatio) {
			case "16:9":
			case "landscape":
				size = "1792x1024";
				break;
			case "9:16":
			case "portrait":
				size = "1024x1792";
				break;
			case "1:1":
			case "square":
			default:
				size = "1024x1024";
				break;
		}
	}

	logger.info(
		{
			model: agentConfig.LLM_IMAGE_MODEL_NAME,
			size,
			quality: agentConfig.LLM_IMAGE_QUALITY,
			promptLength: prompt.length,
		},
		"Calling DALL-E API",
	);

	const response = await openai.images.generate({
		model: agentConfig.LLM_IMAGE_MODEL_NAME,
		prompt: prompt.slice(0, 4000),
		n: 1,
		size,
		quality: agentConfig.LLM_IMAGE_QUALITY as "standard" | "hd" | "auto",
		response_format: "url",
	});

	if (!response.data || response.data.length === 0) {
		throw new Error("No image data returned from DALL-E");
	}

	const imageData = response.data[0];
	if (!imageData) {
		throw new Error("No image data returned from DALL-E");
	}

	logger.info(
		{
			hasUrl: !!imageData.url,
			hasB64: !!imageData.b64_json,
			hasRevisedPrompt: !!imageData.revised_prompt,
		},
		"DALL-E image generated",
	);

	return {
		imageUrl: imageData.url,
		imageBase64: imageData.b64_json,
		revisedPrompt: imageData.revised_prompt,
	};
}

async function generateImageContent(
	task: string,
	tenantBranding?: string,
	settings?: ImageSettings,
): Promise<ImageOutput> {
	if (!agentConfig.LLM_IMAGE_ENABLED) {
		logger.info("Image generation is disabled");
		return {
			type: "image",
			prompt: "",
			style: "",
			summary:
				"Image generation is currently unavailable. This feature has been disabled by the administrator.",
		};
	}

	const imagePrompt = await generateImagePrompt(task, tenantBranding, settings);

	const imageResult = await generateImageWithDallE(imagePrompt.prompt, settings?.aspectRatio);

	const output: ImageOutput = {
		type: "image",
		prompt: imagePrompt.prompt,
		style: imagePrompt.style,
		summary: imagePrompt.summary,
		imageUrl: imageResult.imageUrl,
		imageBase64: imageResult.imageBase64,
		revisedPrompt: imageResult.revisedPrompt,
	};

	logger.info({ summary: output.summary, hasImage: !!output.imageUrl }, "Image content generated");

	return output;
}

export const generateImageTool = tool(
	async ({ task, tenantBranding }) => {
		const result = await generateImageContent(task, tenantBranding);
		return JSON.stringify(result);
	},
	{
		name: "generate_image",
		description: `Generate images using AI based on user requirements.
    
Use this tool when the user wants to create:
- Images: Logos, social media posts, banners, product shots, illustrations, marketing visuals

The tool first generates a detailed prompt, then creates the actual image using DALL-E.`,
		schema: z.object({
			task: z
				.string()
				.describe(
					"Detailed description of the image to generate, including purpose, style, and any specific requirements",
				),
			tenantBranding: z
				.string()
				.optional()
				.describe("Optional branding context (brand name, colors, style) to apply to the image"),
		}),
	},
);

export { generateImageContent };

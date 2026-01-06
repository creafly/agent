import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { PredictionServiceClient } from "@google-cloud/aiplatform";
import {
	VideoPromptSchema,
	type VideoPrompt,
	type VideoOutput,
} from "@/application/ai/subagents/video-generator/schemas";
import { createChatModel } from "@/application/ai/llmFactory";
import { extractTextContent, parseJsonResponse } from "@/application/ai/utils";
import { agentConfig } from "@/core/config/agentConfig";
import { logger } from "@/core/logger";
import type { VideoSettings } from "@/infra/generation-jobs/types";

const VIDEO_GENERATOR_PROMPT = `You are a video prompt specialist. Your task is to create detailed, descriptive prompts for AI video generation.

Guidelines:
- Write prompts in English
- Be specific about camera movement (pan, zoom, tracking shot, etc.)
- Describe lighting, mood, and atmosphere
- Include temporal elements (what happens over time)
- Keep prompts under 500 characters for best results
- Focus on visual elements that translate well to video`;

async function generateVideoPrompt(
	task: string,
	tenantBranding?: string,
	settings?: VideoSettings,
): Promise<VideoPrompt> {
	const model = await createChatModel({
		modelName: agentConfig.LLM_VIDEO_PROMPT_MODEL_NAME,
		temperature: agentConfig.LLM_VIDEO_PROMPT_TEMPERATURE,
		modelProvider: agentConfig.LLM_VIDEO_PROMPT_MODEL_PROVIDER ?? agentConfig.LLM_MODEL_PROVIDER,
		baseUrl: agentConfig.LLM_VIDEO_PROMPT_BASE_URL ?? agentConfig.LLM_BASE_URL,
		apiKey: agentConfig.LLM_VIDEO_PROMPT_API_KEY ?? agentConfig.LLM_API_KEY,
	});

	let userMessage = `Generate a video prompt for: ${task}`;
	if (tenantBranding) {
		userMessage = `${userMessage}\n\nBranding Context:\n${tenantBranding}`;
	}
	if (settings?.style) {
		userMessage = `${userMessage}\n\nPreferred Style: ${settings.style}`;
	}
	if (settings?.duration) {
		userMessage = `${userMessage}\n\nTarget Duration: ${settings.duration}`;
	}

	const jsonInstructions = `

IMPORTANT: You must respond with ONLY a valid JSON object.
Do NOT include any text before or after the JSON.

Required JSON structure:
{
  "prompt": "Detailed prompt for video generation (max 500 chars)",
  "style": "Visual style keywords",
  "summary": "Brief summary of what will be created"
}`;

	logger.info({ task, hasBranding: !!tenantBranding }, "Generating video prompt");

	const response = await model.invoke([
		new SystemMessage(VIDEO_GENERATOR_PROMPT + jsonInstructions),
		new HumanMessage(userMessage),
	]);

	const textContent = extractTextContent(response);

	return parseJsonResponse(textContent, {
		schema: VideoPromptSchema,
		context: "video-prompt",
		fallback: (obj) => ({
			prompt: String(obj.prompt || task).slice(0, 500),
			style: String(obj.style || "cinematic, professional"),
			summary: String(obj.summary || "Generated video"),
		}),
	});
}

async function generateVideoWithVeo(
	prompt: string,
	settings?: VideoSettings,
): Promise<{
	videoUrl?: string;
	thumbnailUrl?: string;
	aspectRatio?: string;
	durationSeconds?: number;
}> {
	const projectId = agentConfig.GOOGLE_CLOUD_PROJECT_ID;
	const location = agentConfig.GOOGLE_CLOUD_LOCATION;

	if (!projectId) {
		throw new Error("GOOGLE_CLOUD_PROJECT_ID is not configured");
	}

	const client = new PredictionServiceClient({
		apiEndpoint: `${location}-aiplatform.googleapis.com`,
	});

	const endpoint = `projects/${projectId}/locations/${location}/publishers/google/models/${agentConfig.LLM_VIDEO_MODEL_NAME}`;

	const aspectRatio = settings?.aspectRatio || agentConfig.LLM_VIDEO_ASPECT_RATIO;
	let durationSeconds = agentConfig.LLM_VIDEO_DURATION_SECONDS;
	if (settings?.duration) {
		const parsed = parseInt(settings.duration, 10);
		if (!isNaN(parsed) && parsed > 0) {
			durationSeconds = Math.min(parsed, 60);
		}
	}

	logger.info(
		{
			model: agentConfig.LLM_VIDEO_MODEL_NAME,
			aspectRatio,
			duration: durationSeconds,
			promptLength: prompt.length,
		},
		"Calling Veo API",
	);

	const [response] = await client.predict({
		endpoint,
		instances: [
			{
				structValue: {
					fields: {
						prompt: { stringValue: prompt },
					},
				},
			},
		],
		parameters: {
			structValue: {
				fields: {
					aspectRatio: { stringValue: aspectRatio },
					durationSeconds: { numberValue: durationSeconds },
					numberOfVideos: { numberValue: 1 },
				},
			},
		},
	});

	const predictions = response.predictions;
	if (!predictions || predictions.length === 0) {
		throw new Error("No video data returned from Veo");
	}

	const videoData = predictions[0];
	const fields = videoData.structValue?.fields;

	logger.info({ hasVideo: !!fields?.videoUri }, "Veo video generated");

	return {
		videoUrl: fields?.videoUri?.stringValue ?? undefined,
		thumbnailUrl: fields?.thumbnailUri?.stringValue ?? undefined,
		aspectRatio,
		durationSeconds,
	};
}

async function generateVideoContent(
	task: string,
	tenantBranding?: string,
	settings?: VideoSettings,
): Promise<VideoOutput> {
	if (!agentConfig.LLM_VIDEO_ENABLED) {
		logger.info("Video generation is disabled");
		return {
			type: "video",
			prompt: "",
			style: "",
			summary:
				"Video generation is currently unavailable. This feature has been disabled by the administrator.",
		};
	}

	const videoPrompt = await generateVideoPrompt(task, tenantBranding, settings);
	const videoResult = await generateVideoWithVeo(videoPrompt.prompt, settings);

	const output: VideoOutput = {
		type: "video",
		prompt: videoPrompt.prompt,
		style: videoPrompt.style,
		summary: videoPrompt.summary,
		videoUrl: videoResult.videoUrl,
		thumbnailUrl: videoResult.thumbnailUrl,
		durationSeconds: videoResult.durationSeconds,
		aspectRatio: videoResult.aspectRatio,
	};

	logger.info({ summary: output.summary, hasVideo: !!output.videoUrl }, "Video content generated");

	return output;
}

export const generateVideoTool = tool(
	async ({ task, tenantBranding }) => {
		const result = await generateVideoContent(task, tenantBranding);
		return JSON.stringify(result);
	},
	{
		name: "generate_video",
		description: `Generate videos using AI based on user requirements.
    
Use this tool when the user wants to create:
- Videos: Product demos, promotional clips, social media videos, animations

The tool first generates a detailed prompt, then creates the actual video using Google Veo.`,
		schema: z.object({
			task: z
				.string()
				.describe(
					"Detailed description of the video to generate, including purpose, style, and any specific requirements",
				),
			tenantBranding: z
				.string()
				.optional()
				.describe("Optional branding context (brand name, colors, style) to apply to the video"),
		}),
	},
);

export { generateVideoContent };

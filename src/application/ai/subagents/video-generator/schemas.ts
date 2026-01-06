import { z } from "zod";

export const VideoPromptSchema = z.object({
	prompt: z.string().describe("Detailed prompt for video generation in English"),
	style: z
		.string()
		.describe("Visual style keywords (e.g., 'cinematic, slow motion, dramatic lighting')"),
	summary: z.string().describe("Brief summary of what will be created (1-2 sentences)"),
});

export type VideoPrompt = z.infer<typeof VideoPromptSchema>;

export const VideoOutputSchema = z.object({
	type: z.literal("video"),
	prompt: z.string().describe("The prompt used for video generation"),
	style: z.string().describe("Visual style keywords"),
	summary: z.string().describe("Brief summary of what was created"),
	videoUrl: z.string().optional().describe("URL of the generated video"),
	thumbnailUrl: z.string().optional().describe("URL of the video thumbnail"),
	durationSeconds: z.number().optional().describe("Duration of the video in seconds"),
	aspectRatio: z.string().optional().describe("Aspect ratio of the video"),
});

export type VideoOutput = z.infer<typeof VideoOutputSchema>;

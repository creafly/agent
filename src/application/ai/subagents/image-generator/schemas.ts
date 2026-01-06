import { z } from "zod";

export const ImagePromptSchema = z.object({
	prompt: z.string().describe("Detailed prompt for image generation in English"),
	style: z.string().describe("Visual style keywords (e.g., 'photorealistic, modern, vibrant')"),
	summary: z.string().describe("Brief summary of what will be created (1-2 sentences)"),
});

export type ImagePrompt = z.infer<typeof ImagePromptSchema>;

export const ImageOutputSchema = z.object({
	type: z.literal("image"),
	prompt: z.string().describe("The prompt used for image generation"),
	style: z.string().describe("Visual style keywords"),
	summary: z.string().describe("Brief summary of what was created"),
	imageUrl: z
		.string()
		.optional()
		.describe("URL of the generated image (temporary, expires in 1 hour)"),
	imageBase64: z.string().optional().describe("Base64-encoded image data"),
	revisedPrompt: z.string().optional().describe("The prompt as revised by DALL-E"),
});

export type ImageOutput = z.infer<typeof ImageOutputSchema>;

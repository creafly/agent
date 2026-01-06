import { getAgentEventMessage } from "@/core/i18n";
import { logger } from "@/core/logger";
import { generateImageContent } from "@/application/ai/subagents/image-generator/imageGeneratorSubagent";
import type { GenerateJobInput } from "../types";
import type {
	GenerationStrategy,
	GenerationStrategyContext,
	ImageGenerationResult,
} from "./types";

export class ImageGenerationStrategy implements GenerationStrategy {
	canHandle(job: { input: unknown }): boolean {
		const input = job.input as GenerateJobInput;
		return "contentType" in input && input.contentType === "image";
	}

	async execute(context: GenerationStrategyContext): Promise<ImageGenerationResult> {
		const { job, locale, emitAgentEvent } = context;
		const input = job.input as GenerateJobInput;

		logger.info({ task: input.task, hasSettings: !!input.imageSettings }, "Running image generation");

		emitAgentEvent(job.id, {
			type: "tool_start",
			toolName: "generate_image",
			message: getAgentEventMessage(locale, "generatingImage"),
		});

		const imageOutput = await generateImageContent(
			input.task,
			input.tenantBranding,
			input.imageSettings,
		);

		emitAgentEvent(job.id, {
			type: "tool_end",
			toolName: "generate_image",
			message: getAgentEventMessage(locale, "toolCompleted", { toolName: "generate_image" }),
		});

		return {
			type: "image",
			imageOutput,
		};
	}
}

export const imageGenerationStrategy = new ImageGenerationStrategy();

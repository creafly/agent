import { getAgentEventMessage } from "@/core/i18n";
import { logger } from "@/core/logger";
import { generateVideoContent } from "@/application/ai/subagents/video-generator/videoGeneratorSubagent";
import type { GenerateJobInput } from "../types";
import type {
	GenerationStrategy,
	GenerationStrategyContext,
	VideoGenerationResult,
} from "./types";

export class VideoGenerationStrategy implements GenerationStrategy {
	canHandle(job: { input: unknown }): boolean {
		const input = job.input as GenerateJobInput;
		return "contentType" in input && input.contentType === "video";
	}

	async execute(context: GenerationStrategyContext): Promise<VideoGenerationResult> {
		const { job, locale, emitAgentEvent } = context;
		const input = job.input as GenerateJobInput;

		logger.info({ task: input.task, hasSettings: !!input.videoSettings }, "Running video generation");

		emitAgentEvent(job.id, {
			type: "tool_start",
			toolName: "generate_video",
			message: getAgentEventMessage(locale, "generatingVideo"),
		});

		const videoOutput = await generateVideoContent(
			input.task,
			input.tenantBranding,
			input.videoSettings,
		);

		emitAgentEvent(job.id, {
			type: "tool_end",
			toolName: "generate_video",
			message: getAgentEventMessage(locale, "toolCompleted", { toolName: "generate_video" }),
		});

		return {
			type: "video",
			videoOutput,
		};
	}
}

export const videoGenerationStrategy = new VideoGenerationStrategy();

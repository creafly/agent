import type { Locale } from "@/core/i18n";
import type {
	GenerationJob,
	GenerateJobInput,
	RefineJobInput,
	TokenUsage,
} from "../types";
import type { AgentResultWithConversation } from "@/application/ai/runAgent";
import type { ImageOutput } from "@/application/ai/subagents/image-generator/schemas";
import type { VideoOutput } from "@/application/ai/subagents/video-generator/schemas";

export interface ImageGenerationResult {
	type: "image";
	imageOutput: ImageOutput;
}

export interface VideoGenerationResult {
	type: "video";
	videoOutput: VideoOutput;
}

export type GenerationOutput = AgentResultWithConversation | ImageGenerationResult | VideoGenerationResult;

export interface GenerationStrategyContext {
	job: GenerationJob;
	locale: Locale;
	emitAgentEvent: (jobId: string, event: { type: string; toolName: string; message: string }) => void;
}

export interface GenerationStrategy {
	canHandle(job: GenerationJob): boolean;
	execute(context: GenerationStrategyContext): Promise<GenerationOutput>;
}

export type JobInput = GenerateJobInput | RefineJobInput;

export type { TokenUsage };

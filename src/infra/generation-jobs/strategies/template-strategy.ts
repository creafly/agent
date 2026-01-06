import {
	runAgentWithConversation,
	type AgentResultWithConversation,
	type AgentEvent,
} from "@/application/ai/runAgent";
import { generationJobService } from "../service";
import type { GenerationJob, GenerateJobInput, RefineJobInput } from "../types";
import type {
	GenerationStrategy,
	GenerationStrategyContext,
} from "./types";

export class TemplateGenerationStrategy implements GenerationStrategy {
	canHandle(job: GenerationJob): boolean {
		const input = job.input as GenerateJobInput;
		const contentType = "contentType" in input ? input.contentType : undefined;
		return !contentType || contentType === "template";
	}

	async execute(context: GenerationStrategyContext): Promise<AgentResultWithConversation> {
		const { job, locale } = context;
		const input = job.input as GenerateJobInput | RefineJobInput;

		const onEvent = (event: AgentEvent) => {
			generationJobService.emitAgentEvent(job.id, event);
		};

		const options = {
			userId: job.userId,
			threadId: job.conversationId || undefined,
			useCache: false,
			attachments: input.attachments,
			onEvent,
			locale,
		};

		if (job.type === "refine" && "existingTemplate" in input) {
			const refineInput = input as RefineJobInput;
			return runAgentWithConversation(refineInput.task, {
				...options,
				currentTemplate: {
					template: refineInput.existingTemplate,
					subject: "",
					props: refineInput.existingProps,
					blocks: refineInput.existingBlocks,
				},
			});
		}

		const generateInput = input as GenerateJobInput;
		return runAgentWithConversation(generateInput.task, options);
	}
}

export const templateGenerationStrategy = new TemplateGenerationStrategy();

import type { GenerationJob } from "../types";
import type { GenerationStrategy } from "./types";
import { imageGenerationStrategy } from "./image-strategy";
import { videoGenerationStrategy } from "./video-strategy";
import { templateGenerationStrategy } from "./template-strategy";

export * from "./types";
export { imageGenerationStrategy } from "./image-strategy";
export { videoGenerationStrategy } from "./video-strategy";
export { templateGenerationStrategy } from "./template-strategy";

const strategies: GenerationStrategy[] = [
	imageGenerationStrategy,
	videoGenerationStrategy,
	templateGenerationStrategy,
];

export function resolveGenerationStrategy(job: GenerationJob): GenerationStrategy {
	for (const strategy of strategies) {
		if (strategy.canHandle(job)) {
			return strategy;
		}
	}
	return templateGenerationStrategy;
}

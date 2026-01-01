import { logger } from "@/core/logger";
import { getProgressMessage, parseLocale, type LocaleMessages } from "@/core/i18n";
import { generationJobRepository } from "./repository";
import { generationJobService } from "./service";
import { sseEventManager } from "./sse-manager";
import {
	runAgentWithConversation,
	type AgentResultWithConversation,
} from "@/application/ai/runAgent";
import { renderEmail } from "@/application/renderer/renderEmail";
import { logTokenUsageForBackgroundJob } from "@/infra/subscriptions/tokenGuard";
import type { EmailAgentOutput } from "@/application/ai/outputSchemas";
import type {
	GenerationJob,
	GenerationWorkerConfig,
	GenerateJobInput,
	RefineJobInput,
	GenerationResult,
	TokenUsage,
	ErrorCode,
} from "./types";
import { defaultWorkerConfig, ErrorCodes } from "./types";

type ProgressKey = keyof LocaleMessages["progress"];

export class GenerationWorker {
	private readonly config: GenerationWorkerConfig;
	private processInterval: NodeJS.Timeout | null = null;
	private cleanupInterval: NodeJS.Timeout | null = null;
	private heartbeatIntervals: Map<string, NodeJS.Timeout> = new Map();
	private isRunning = false;
	private isProcessing = false;

	constructor(config: Partial<GenerationWorkerConfig> = {}) {
		this.config = { ...defaultWorkerConfig, ...config };
	}

	async start(): Promise<void> {
		if (this.isRunning) {
			logger.warn("Generation worker already running");
			return;
		}

		this.isRunning = true;
		sseEventManager.start();

		logger.info({ workerId: this.config.workerId }, "Starting generation worker");

		await this.recoverStaleJobs();

		this.processInterval = setInterval(() => this.processBatch(), this.config.pollIntervalMs);

		this.cleanupInterval = setInterval(() => this.runCleanup(), this.config.cleanupIntervalMs);

		logger.info("Generation worker started");
	}

	private async recoverStaleJobs(): Promise<void> {
		try {
			const resetCount = await generationJobRepository.resetStaleJobs();
			if (resetCount > 0) {
				logger.info({ count: resetCount }, "Reset stale processing jobs to pending for retry");
			}

			const failedCount = await generationJobRepository.failStaleJobs();
			if (failedCount > 0) {
				logger.warn({ count: failedCount }, "Failed jobs that exceeded max retry attempts");
			}
		} catch (error) {
			logger.error({ error }, "Error recovering stale jobs on startup");
		}
	}

	async stop(): Promise<void> {
		if (!this.isRunning) {
			return;
		}

		this.isRunning = false;
		logger.info("Stopping generation worker");

		if (this.processInterval) {
			clearInterval(this.processInterval);
			this.processInterval = null;
		}

		if (this.cleanupInterval) {
			clearInterval(this.cleanupInterval);
			this.cleanupInterval = null;
		}

		for (const [_, interval] of this.heartbeatIntervals) {
			clearInterval(interval);
		}
		this.heartbeatIntervals.clear();

		sseEventManager.stop();

		while (this.isProcessing) {
			await new Promise((resolve) => setTimeout(resolve, 100));
		}

		logger.info("Generation worker stopped");
	}

	private async processBatch(): Promise<void> {
		if (this.isProcessing || !this.isRunning) {
			return;
		}

		this.isProcessing = true;

		try {
			const jobs = await generationJobRepository.getPendingJobs(this.config.batchSize);

			if (jobs.length === 0) {
				return;
			}

			logger.debug({ count: jobs.length }, "Found pending generation jobs");

			await Promise.all(jobs.map((job) => this.processJob(job)));
		} catch (error) {
			logger.error({ error }, "Error processing generation job batch");
		} finally {
			this.isProcessing = false;
		}
	}

	private async processJob(job: GenerationJob): Promise<void> {
		const locked = await generationJobRepository.lockJob(
			job.id,
			this.config.workerId,
			this.config.lockTimeoutMs,
		);

		if (!locked) {
			logger.debug({ jobId: job.id }, "Failed to lock job, skipping");
			return;
		}

		logger.info({ jobId: job.id, type: job.type, userId: job.userId }, "Processing generation job");

		this.startHeartbeat(job.id);

		const input = job.input as GenerateJobInput | RefineJobInput;
		const locale = parseLocale("language" in input ? input.language : undefined);
		const contentProgressKey: ProgressKey = job.type === "refine" ? "refining" : "generating";

		try {
			generationJobService.emitJobStarted(job);

			await generationJobService.emitProgress(job.id, 5, getProgressMessage(locale, "queued"));
			await generationJobService.emitProgress(job.id, 15, getProgressMessage(locale, "processing"));
			await generationJobService.emitProgress(
				job.id,
				25,
				getProgressMessage(locale, contentProgressKey),
			);

			const result = await this.runGeneration(job);

			let html: string | null = null;
			if (result.type === "email" && result.output) {
				await generationJobService.emitProgress(
					job.id,
					75,
					getProgressMessage(locale, "rendering"),
				);
				html = await this.renderEmailHtml(result.output as EmailAgentOutput);
			}

			await generationJobService.emitProgress(job.id, 90, getProgressMessage(locale, "finalizing"));

			const generationResult: GenerationResult = this.mapToGenerationResult(result);

			const tokenUsage: TokenUsage | null = result.tokenUsage
				? {
						inputTokens: result.tokenUsage.promptTokens,
						outputTokens: result.tokenUsage.completionTokens,
						totalTokens: result.tokenUsage.totalTokens,
						model: result.tokenUsage.modelName,
					}
				: null;

			await generationJobService.completeJob(job.id, generationResult, html, tokenUsage);

			if (tokenUsage) {
				await logTokenUsageForBackgroundJob(
					job.userId,
					job.tenantId,
					tokenUsage,
					`generation_job:${job.type}`,
				);
			}
		} catch (error) {
			const { message, code, canRetry } = this.categorizeError(error);
			await generationJobService.failJob(job.id, message, code, canRetry);
		} finally {
			this.stopHeartbeat(job.id);
		}
	}

	private async runGeneration(job: GenerationJob): Promise<AgentResultWithConversation> {
		const input = job.input as GenerateJobInput | RefineJobInput;

		const options = {
			userId: job.userId,
			threadId: job.conversationId || undefined,
			useCache: false,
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

	private async renderEmailHtml(output: EmailAgentOutput): Promise<string | null> {
		try {
			const html = await renderEmail(output);
			return html;
		} catch (error) {
			logger.error({ error }, "Failed to render email HTML");
			return null;
		}
	}

	private mapToGenerationResult(result: AgentResultWithConversation): GenerationResult {
		if (result.type === "email") {
			const output = result.output;
			const blocks = "blocks" in output.props ? output.props.blocks : undefined;

			return {
				type: "email",
				template: output.template,
				subject: output.subject,
				props: output.props as Record<string, unknown>,
				blocks: blocks as Record<string, unknown>[] | undefined,
			};
		}

		return {
			type: "conversation",
			content: result.message,
		};
	}

	private categorizeError(error: unknown): {
		message: string;
		code: ErrorCode;
		canRetry: boolean;
	} {
		const message = error instanceof Error ? error.message : String(error);

		if (message.includes("rate limit") || message.includes("Rate limit")) {
			return {
				message,
				code: ErrorCodes.RATE_LIMITED,
				canRetry: true,
			};
		}

		if (
			message.includes("insufficient") ||
			message.includes("quota") ||
			message.includes("tokens")
		) {
			return {
				message,
				code: ErrorCodes.INSUFFICIENT_TOKENS,
				canRetry: false,
			};
		}

		if (message.includes("content") && (message.includes("filter") || message.includes("policy"))) {
			return {
				message,
				code: ErrorCodes.CONTENT_FILTERED,
				canRetry: false,
			};
		}

		if (message.includes("timeout") || message.includes("Timeout")) {
			return {
				message,
				code: ErrorCodes.TIMEOUT,
				canRetry: true,
			};
		}

		if (
			message.includes("model") ||
			message.includes("API") ||
			message.includes("500") ||
			message.includes("502") ||
			message.includes("503")
		) {
			return {
				message,
				code: ErrorCodes.MODEL_ERROR,
				canRetry: true,
			};
		}

		return {
			message,
			code: ErrorCodes.INTERNAL_ERROR,
			canRetry: true,
		};
	}

	private startHeartbeat(jobId: string): void {
		const interval = setInterval(async () => {
			try {
				const extended = await generationJobRepository.extendLock(
					jobId,
					this.config.workerId,
					this.config.lockTimeoutMs,
				);

				if (!extended) {
					logger.warn({ jobId }, "Failed to extend job lock");
					this.stopHeartbeat(jobId);
				}
			} catch (error) {
				logger.error({ error, jobId }, "Heartbeat error");
			}
		}, this.config.heartbeatIntervalMs);

		this.heartbeatIntervals.set(jobId, interval);
	}

	private stopHeartbeat(jobId: string): void {
		const interval = this.heartbeatIntervals.get(jobId);
		if (interval) {
			clearInterval(interval);
			this.heartbeatIntervals.delete(jobId);
		}
	}

	private async runCleanup(): Promise<void> {
		try {
			const deletedCount = await generationJobRepository.deleteExpired();
			if (deletedCount > 0) {
				logger.info({ deletedCount }, "Cleaned up expired generation jobs");
			}
		} catch (error) {
			logger.error({ error }, "Error during generation job cleanup");
		}
	}
}

export const generationWorker = new GenerationWorker();

import { logger } from "@/core/logger";
import { generationJobRepository, GenerationJobRepository } from "./repository";
import { sseEventManager, SSEEventManager } from "./sse-manager";
import type {
	GenerationJob,
	JobStatus,
	CreateJobRequest,
	JobQueryOptions,
	SSEEvent,
	GenerationResult,
	TokenUsage,
} from "./types";

export class GenerationJobService {
	constructor(
		private readonly repository: GenerationJobRepository = generationJobRepository,
		private readonly sseManager: SSEEventManager = sseEventManager,
	) {}

	async createJob(request: CreateJobRequest): Promise<GenerationJob> {
		const job = await this.repository.create(request);

		logger.info({ jobId: job.id, type: job.type, userId: job.userId }, "Generation job created");

		return job;
	}

	async getJob(jobId: string, tenantId: string, userId: string): Promise<GenerationJob | null> {
		return this.repository.getByIdForUser(jobId, tenantId, userId);
	}

	async getJobById(jobId: string): Promise<GenerationJob | null> {
		return this.repository.getById(jobId);
	}

	async listJobs(options: JobQueryOptions): Promise<GenerationJob[]> {
		return this.repository.list(options);
	}

	async getActiveJobs(
		userId: string,
		tenantId: string,
		statusFilter?: JobStatus[],
	): Promise<GenerationJob[]> {
		const activeStatuses: JobStatus[] = statusFilter || ["pending", "processing", "streaming"];
		return this.repository.list({
			userId,
			tenantId,
			status: activeStatuses,
			limit: 10,
		});
	}

	async cancelJob(jobId: string, tenantId: string, userId: string): Promise<GenerationJob | null> {
		const job = await this.repository.getByIdForUser(jobId, tenantId, userId);

		if (!job) {
			return null;
		}

		if (job.status === "completed" || job.status === "failed" || job.status === "cancelled") {
			return job;
		}

		const cancelledJob = await this.repository.cancel(jobId);

		this.emitEvent({
			type: "job:cancelled",
			jobId,
			timestamp: new Date().toISOString(),
		});

		logger.info({ jobId }, "Generation job cancelled");

		return cancelledJob;
	}

	emitJobStarted(job: GenerationJob): void {
		this.emitEvent({
			type: "job:started",
			jobId: job.id,
			conversationId: job.conversationId,
			status: job.status,
			timestamp: new Date().toISOString(),
		});
	}

	async emitProgress(jobId: string, progress: number, message?: string): Promise<void> {
		await this.repository.updateProgress(jobId, progress, message);

		this.emitEvent({
			type: "job:progress",
			jobId,
			progress,
			message: message || null,
			timestamp: new Date().toISOString(),
		});
	}

	emitAgentEvent(jobId: string, event: { type: string; toolName?: string; message?: string }): void {
		this.emitEvent({
			type: "job:agent_event",
			jobId,
			eventType: event.type,
			toolName: event.toolName || null,
			message: event.message || null,
			timestamp: new Date().toISOString(),
		});
	}

	emitChunk(jobId: string, position: number, chunk: string): void {
		this.emitEvent({
			type: "job:chunk",
			jobId,
			position,
			chunk,
			timestamp: new Date().toISOString(),
		});
	}

	async savePartialResult(
		jobId: string,
		partialResult: Partial<GenerationResult>,
		streamPosition: number,
	): Promise<void> {
		await this.repository.savePartialResult(jobId, partialResult, streamPosition);
	}

	async completeJob(
		jobId: string,
		result: GenerationResult,
		html: string | null,
		tokenUsage: TokenUsage | null,
	): Promise<GenerationJob> {
		const job = await this.repository.complete(jobId, result, html, tokenUsage);

		this.emitEvent({
			type: "job:completed",
			jobId,
			result,
			html,
			tokenUsage,
			timestamp: new Date().toISOString(),
		});

		setTimeout(() => {
			this.sseManager.clearHistory(jobId);
		}, 30000);

		logger.info({ jobId }, "Generation job completed");

		return job;
	}

	async failJob(
		jobId: string,
		error: string,
		errorCode: string | null,
		canRetry: boolean,
	): Promise<GenerationJob> {
		const job = await this.repository.fail(jobId, error, errorCode, canRetry);

		if (job.status === "failed") {
			this.emitEvent({
				type: "job:failed",
				jobId,
				error,
				errorCode,
				canRetry: false,
				timestamp: new Date().toISOString(),
			});

			logger.error({ jobId, error, errorCode }, "Generation job failed");
		} else {
			logger.warn(
				{ jobId, error, retryCount: job.retryCount, nextRetryAt: job.nextRetryAt },
				"Generation job failed, will retry",
			);
		}

		return job;
	}

	subscribe(
		jobId: string,
		subscriberId: string,
		userId: string,
		tenantId: string,
		send: (event: SSEEvent) => void,
		close: () => void,
		lastEventId?: number,
	): () => void {
		return this.sseManager.subscribe(
			jobId,
			subscriberId,
			userId,
			tenantId,
			send,
			close,
			lastEventId,
		);
	}

	hasSubscribers(jobId: string): boolean {
		return this.sseManager.hasSubscribers(jobId);
	}

	private emitEvent(event: SSEEvent): void {
		this.sseManager.emit(event);
	}
}

export const generationJobService = new GenerationJobService();

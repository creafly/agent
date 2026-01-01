import { prisma } from "@/infra/prisma";
import { Prisma } from "../../../generated/prisma/client";
import { logger } from "@/core/logger";
import type {
	GenerationJob,
	JobStatus,
	JobInput,
	GenerationResult,
	TokenUsage,
	JobQueryOptions,
	CreateJobRequest,
} from "./types";

export class GenerationJobRepository {
	async create(request: CreateJobRequest): Promise<GenerationJob> {
		const expiresAt = new Date();
		expiresAt.setHours(expiresAt.getHours() + 24);

		const job = await prisma.generationJob.create({
			data: {
				tenantId: request.tenantId,
				userId: request.userId,
				conversationId: request.conversationId || null,
				type: request.type,
				status: "pending",
				input: request.input as unknown as Prisma.InputJsonValue,
				progress: 0,
				streamPosition: 0,
				retryCount: 0,
				maxRetries: 3,
				expiresAt,
			},
		});

		return this.mapToEntity(job);
	}

	async getById(id: string): Promise<GenerationJob | null> {
		const job = await prisma.generationJob.findUnique({
			where: { id },
		});

		return job ? this.mapToEntity(job) : null;
	}

	async getByIdForUser(
		id: string,
		tenantId: string,
		userId: string,
	): Promise<GenerationJob | null> {
		const job = await prisma.generationJob.findFirst({
			where: { id, tenantId, userId },
		});

		return job ? this.mapToEntity(job) : null;
	}

	async getPendingJobs(limit: number): Promise<GenerationJob[]> {
		const now = new Date();

		const jobs = await prisma.generationJob.findMany({
			where: {
				OR: [
					{ status: "pending" },
					{
						status: "pending",
						nextRetryAt: { lte: now },
					},
					{
						status: "processing",
						lockExpiresAt: { lt: now },
					},
				],
			},
			orderBy: { createdAt: "asc" },
			take: limit,
		});

		return jobs.map((job) => this.mapToEntity(job));
	}

	async lockJob(jobId: string, workerId: string, lockTimeoutMs: number): Promise<boolean> {
		const now = new Date();
		const lockExpiresAt = new Date(now.getTime() + lockTimeoutMs);

		try {
			const result = await prisma.generationJob.updateMany({
				where: {
					id: jobId,
					OR: [{ status: "pending" }, { lockExpiresAt: { lt: now } }],
				},
				data: {
					status: "processing",
					workerId,
					lockedAt: now,
					lockExpiresAt,
					startedAt: now,
				},
			});

			return result.count > 0;
		} catch (error) {
			logger.error({ error, jobId }, "Failed to lock job");
			return false;
		}
	}

	async extendLock(jobId: string, workerId: string, lockTimeoutMs: number): Promise<boolean> {
		const lockExpiresAt = new Date(Date.now() + lockTimeoutMs);

		const result = await prisma.generationJob.updateMany({
			where: {
				id: jobId,
				workerId,
				status: { in: ["processing", "streaming"] },
			},
			data: {
				lockExpiresAt,
			},
		});

		return result.count > 0;
	}

	async updateProgress(jobId: string, progress: number, message?: string): Promise<void> {
		await prisma.generationJob.update({
			where: { id: jobId },
			data: {
				progress,
				progressMessage: message || null,
				status: "streaming",
			},
		});
	}

	async savePartialResult(
		jobId: string,
		partialResult: Partial<GenerationResult>,
		streamPosition: number,
	): Promise<void> {
		await prisma.generationJob.update({
			where: { id: jobId },
			data: {
				partialResult: partialResult as Prisma.InputJsonValue,
				streamPosition,
			},
		});
	}

	async complete(
		jobId: string,
		result: GenerationResult,
		html: string | null,
		tokenUsage: TokenUsage | null,
	): Promise<GenerationJob> {
		const job = await prisma.generationJob.update({
			where: { id: jobId },
			data: {
				status: "completed",
				result: result as unknown as Prisma.InputJsonValue,
				html,
				tokenUsage: tokenUsage ? (tokenUsage as unknown as Prisma.InputJsonValue) : Prisma.DbNull,
				progress: 100,
				completedAt: new Date(),
				workerId: null,
				lockedAt: null,
				lockExpiresAt: null,
			},
		});

		return this.mapToEntity(job);
	}

	async fail(
		jobId: string,
		error: string,
		errorCode: string | null,
		canRetry: boolean,
	): Promise<GenerationJob> {
		const currentJob = await prisma.generationJob.findUnique({
			where: { id: jobId },
			select: { retryCount: true, maxRetries: true },
		});

		if (!currentJob) {
			throw new Error(`Job ${jobId} not found`);
		}

		const shouldRetry = canRetry && currentJob.retryCount < currentJob.maxRetries;
		const nextRetryAt = shouldRetry
			? new Date(Date.now() + this.calculateRetryDelay(currentJob.retryCount))
			: null;

		const job = await prisma.generationJob.update({
			where: { id: jobId },
			data: {
				status: shouldRetry ? "pending" : "failed",
				error,
				errorCode,
				retryCount: { increment: 1 },
				nextRetryAt,
				completedAt: shouldRetry ? null : new Date(),
				workerId: null,
				lockedAt: null,
				lockExpiresAt: null,
			},
		});

		return this.mapToEntity(job);
	}

	async cancel(jobId: string): Promise<GenerationJob> {
		const job = await prisma.generationJob.update({
			where: { id: jobId },
			data: {
				status: "cancelled",
				completedAt: new Date(),
				workerId: null,
				lockedAt: null,
				lockExpiresAt: null,
			},
		});

		return this.mapToEntity(job);
	}

	async list(options: JobQueryOptions): Promise<GenerationJob[]> {
		const where: Record<string, unknown> = {};

		if (options.tenantId) {
			where.tenantId = options.tenantId;
		}

		if (options.userId) {
			where.userId = options.userId;
		}

		if (options.status) {
			where.status = Array.isArray(options.status) ? { in: options.status } : options.status;
		}

		if (options.type) {
			where.type = options.type;
		}

		const jobs = await prisma.generationJob.findMany({
			where,
			orderBy: { createdAt: "desc" },
			take: options.limit || 50,
			skip: options.offset || 0,
		});

		return jobs.map((job) => this.mapToEntity(job));
	}

	async deleteExpired(): Promise<number> {
		const result = await prisma.generationJob.deleteMany({
			where: {
				expiresAt: { lt: new Date() },
				status: { in: ["completed", "failed", "cancelled"] },
			},
		});

		return result.count;
	}

	async getStuckJobs(stuckThresholdMs: number): Promise<GenerationJob[]> {
		const threshold = new Date(Date.now() - stuckThresholdMs);

		const jobs = await prisma.generationJob.findMany({
			where: {
				status: { in: ["processing", "streaming"] },
				startedAt: { lt: threshold },
			},
		});

		return jobs.map((job) => this.mapToEntity(job));
	}

	async resetStaleJobs(): Promise<number> {
		const now = new Date();

		const result = await prisma.generationJob.updateMany({
			where: {
				status: { in: ["processing", "streaming"] },
				OR: [{ lockExpiresAt: { lt: now } }, { lockExpiresAt: null, lockedAt: { not: null } }],
			},
			data: {
				status: "pending",
				workerId: null,
				lockedAt: null,
				lockExpiresAt: null,
				retryCount: { increment: 1 },
			},
		});

		return result.count;
	}

	async failStaleJobs(maxRetries: number = 3): Promise<number> {
		const result = await prisma.generationJob.updateMany({
			where: {
				status: "pending",
				retryCount: { gte: maxRetries },
			},
			data: {
				status: "failed",
				error: "Job exceeded maximum retry attempts after server restart",
				errorCode: "MAX_RETRIES_EXCEEDED",
				completedAt: new Date(),
			},
		});

		return result.count;
	}

	private calculateRetryDelay(retryCount: number): number {
		const delays = [5000, 15000, 60000, 5 * 60000];
		return delays[Math.min(retryCount, delays.length - 1)];
	}

	private mapToEntity(job: {
		id: string;
		tenantId: string;
		userId: string;
		conversationId: string | null;
		type: string;
		status: string;
		input: unknown;
		progress: number;
		progressMessage: string | null;
		partialResult: unknown;
		streamPosition: number;
		result: unknown;
		html: string | null;
		tokenUsage: unknown;
		error: string | null;
		errorCode: string | null;
		retryCount: number;
		maxRetries: number;
		nextRetryAt: Date | null;
		startedAt: Date | null;
		completedAt: Date | null;
		expiresAt: Date | null;
		createdAt: Date;
		updatedAt: Date;
		workerId: string | null;
		lockedAt: Date | null;
		lockExpiresAt: Date | null;
	}): GenerationJob {
		return {
			id: job.id,
			tenantId: job.tenantId,
			userId: job.userId,
			conversationId: job.conversationId,
			type: job.type as GenerationJob["type"],
			status: job.status as JobStatus,
			input: job.input as JobInput,
			progress: job.progress,
			progressMessage: job.progressMessage,
			partialResult: job.partialResult as Partial<GenerationResult> | null,
			streamPosition: job.streamPosition,
			result: job.result as GenerationResult | null,
			html: job.html,
			tokenUsage: job.tokenUsage as TokenUsage | null,
			error: job.error,
			errorCode: job.errorCode,
			retryCount: job.retryCount,
			maxRetries: job.maxRetries,
			nextRetryAt: job.nextRetryAt,
			startedAt: job.startedAt,
			completedAt: job.completedAt,
			expiresAt: job.expiresAt,
			createdAt: job.createdAt,
			updatedAt: job.updatedAt,
			workerId: job.workerId,
			lockedAt: job.lockedAt,
			lockExpiresAt: job.lockExpiresAt,
		};
	}
}

export const generationJobRepository = new GenerationJobRepository();

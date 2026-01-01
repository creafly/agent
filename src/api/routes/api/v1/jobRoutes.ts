import { FastifyInstance } from "fastify";
import { randomUUID } from "crypto";
import { logger } from "@/core/logger";
import {
	generationJobService,
	type CreateJobRequest,
	type SSEEvent,
	type GenerateJobInput,
	type RefineJobInput,
} from "@/infra/generation-jobs";
import { checkTokensBeforeGeneration } from "@/infra/subscriptions/tokenGuard";
import { parseLocale, getErrorMessage } from "@/core/i18n";
import { buildTaskWithBranding } from "@/api/helper";
import { brandingClient } from "@/infra/branding";
import { createAuthHook } from "@/api/middleware";
import { appConfig } from "@/core/config/appConfig";

const createJobBodySchema = {
	type: "object",
	required: ["task", "tenantId"],
	properties: {
		task: { type: "string", minLength: 1, maxLength: 10000 },
		tenantId: { type: "string" },
		conversationId: { type: "string" },
		language: { type: "string" },
		locale: { type: "string" },
		templateType: { type: "string" },
	},
} as const;

const refineJobBodySchema = {
	type: "object",
	required: ["task", "tenantId", "existingTemplate", "existingProps"],
	properties: {
		task: { type: "string", minLength: 1, maxLength: 10000 },
		tenantId: { type: "string" },
		conversationId: { type: "string" },
		existingTemplate: { type: "string" },
		existingProps: { type: "object" },
		existingBlocks: { type: "array" },
		locale: { type: "string" },
	},
} as const;

const jobResponseSchema = {
	type: "object",
	properties: {
		id: { type: "string" },
		status: { type: "string" },
		type: { type: "string" },
		conversationId: { type: "string", nullable: true },
		progress: { type: "number" },
		progressMessage: { type: "string", nullable: true },
		result: { type: "object", nullable: true },
		html: { type: "string", nullable: true },
		error: { type: "string", nullable: true },
		errorCode: { type: "string", nullable: true },
		createdAt: { type: "string" },
		startedAt: { type: "string", nullable: true },
		completedAt: { type: "string", nullable: true },
	},
} as const;

const jobListResponseSchema = {
	type: "object",
	properties: {
		jobs: {
			type: "array",
			items: jobResponseSchema,
		},
	},
} as const;

const errorResponseSchema = {
	type: "object",
	properties: {
		error: { type: "string" },
	},
} as const;

interface CreateGenerateJobBody {
	task: string;
	tenantId: string;
	conversationId?: string;
	language?: string;
	locale?: string;
	templateType?: string;
}

interface CreateRefineJobBody {
	task: string;
	tenantId: string;
	conversationId?: string;
	existingTemplate: string;
	existingProps: Record<string, unknown>;
	existingBlocks?: Record<string, unknown>[];
	locale?: string;
}

interface JobIdParams {
	id: string;
}

export async function jobRoutes(app: FastifyInstance) {
	app.get<{ Querystring: { tenantId?: string; status?: string } }>(
		"/active",
		{
			schema: {
				tags: ["jobs"],
				summary: "Get active jobs",
				description:
					"Returns all active (pending, processing, streaming) jobs for the current user.",
				querystring: {
					type: "object",
					properties: {
						tenantId: { type: "string" },
						status: { type: "string", enum: ["pending", "processing", "streaming"] },
					},
				},
				response: {
					200: jobListResponseSchema,
					401: errorResponseSchema,
				},
			},
			preHandler: [createAuthHook()],
		},
		async (req, reply) => {
			const user = req.user;

			if (!user) {
				reply.status(401);
				return { error: "Unauthorized" };
			}

			const { tenantId, status } = req.query;

			const effectiveTenantId = tenantId || user.tenantId;
			if (!effectiveTenantId) {
				reply.status(400);
				return { error: "Missing tenantId" };
			}

			const jobs = await generationJobService.getActiveJobs(
				user.userId,
				effectiveTenantId,
				status ? [status as "pending" | "processing" | "streaming"] : undefined,
			);

			return {
				jobs: jobs.map((job) => ({
					id: job.id,
					status: job.status,
					type: job.type,
					conversationId: job.conversationId,
					progress: job.progress,
					progressMessage: job.progressMessage,
					result: job.result,
					html: job.html,
					error: job.error,
					errorCode: job.errorCode,
					createdAt: job.createdAt.toISOString(),
					startedAt: job.startedAt?.toISOString() || null,
					completedAt: job.completedAt?.toISOString() || null,
				})),
			};
		},
	);

	app.post<{ Body: CreateGenerateJobBody }>(
		"/generate",
		{
			schema: {
				tags: ["jobs"],
				summary: "Create a generation job",
				description:
					"Creates a background job for content generation. Returns job ID for tracking.",
				body: createJobBodySchema,
				response: {
					201: jobResponseSchema,
					400: errorResponseSchema,
					401: errorResponseSchema,
					402: errorResponseSchema,
					500: errorResponseSchema,
				},
			},
			preHandler: [createAuthHook()],
		},
		async (req, reply) => {
			const body = req.body;
			const locale = parseLocale(body.locale);

			const { canProceed, authToken, user } = await checkTokensBeforeGeneration(
				req,
				reply,
				locale,
				body.tenantId,
			);

			if (!canProceed || !user) {
				return;
			}

			try {
				let taskWithBranding = body.task;
				if (authToken) {
					try {
						const brandingContext = await brandingClient.getBrandingContext(
							authToken,
							body.tenantId,
						);
						if (brandingContext) {
							taskWithBranding = buildTaskWithBranding(body.task, {
								tenantId: body.tenantId,
								brandName: brandingContext.brandName,
								logoUrl: brandingContext.logoUrl,
								brandingContext,
							});
						}
					} catch (error) {
						logger.warn({ error }, "Failed to fetch branding context");
					}
				}

				const input: GenerateJobInput = {
					task: taskWithBranding,
					language: body.language,
					conversationId: body.conversationId,
					templateType: body.templateType,
				};

				const jobRequest: CreateJobRequest = {
					tenantId: body.tenantId,
					userId: user.userId,
					type: "generate",
					input,
					conversationId: body.conversationId,
				};

				const job = await generationJobService.createJob(jobRequest);

				reply.status(201);
				return {
					id: job.id,
					status: job.status,
					type: job.type,
					conversationId: job.conversationId,
					progress: job.progress,
					progressMessage: job.progressMessage,
					result: job.result,
					html: job.html,
					error: job.error,
					errorCode: job.errorCode,
					createdAt: job.createdAt.toISOString(),
					startedAt: job.startedAt?.toISOString() || null,
					completedAt: job.completedAt?.toISOString() || null,
				};
			} catch (error) {
				logger.error({ error }, "Failed to create generation job");
				reply.status(500);
				return { error: getErrorMessage(locale, "unknownError") };
			}
		},
	);

	app.post<{ Body: CreateRefineJobBody }>(
		"/refine",
		{
			schema: {
				tags: ["jobs"],
				summary: "Create a refinement job",
				description: "Creates a background job for template refinement.",
				body: refineJobBodySchema,
				response: {
					201: jobResponseSchema,
					400: errorResponseSchema,
					401: errorResponseSchema,
					402: errorResponseSchema,
					500: errorResponseSchema,
				},
			},
			preHandler: [createAuthHook()],
		},
		async (req, reply) => {
			const body = req.body;
			const locale = parseLocale(body.locale);

			const { canProceed, user } = await checkTokensBeforeGeneration(
				req,
				reply,
				locale,
				body.tenantId,
			);

			if (!canProceed || !user) {
				return;
			}

			try {
				const input: RefineJobInput = {
					task: body.task,
					existingTemplate: body.existingTemplate,
					existingProps: body.existingProps,
					existingBlocks: body.existingBlocks,
					conversationId: body.conversationId,
				};

				const jobRequest: CreateJobRequest = {
					tenantId: body.tenantId,
					userId: user.userId,
					type: "refine",
					input,
					conversationId: body.conversationId,
				};

				const job = await generationJobService.createJob(jobRequest);

				reply.status(201);
				return {
					id: job.id,
					status: job.status,
					type: job.type,
					conversationId: job.conversationId,
					progress: job.progress,
					progressMessage: job.progressMessage,
					result: job.result,
					html: job.html,
					error: job.error,
					errorCode: job.errorCode,
					createdAt: job.createdAt.toISOString(),
					startedAt: job.startedAt?.toISOString() || null,
					completedAt: job.completedAt?.toISOString() || null,
				};
			} catch (error) {
				logger.error({ error }, "Failed to create refinement job");
				reply.status(500);
				return { error: getErrorMessage(locale, "unknownError") };
			}
		},
	);

	app.get<{ Params: JobIdParams }>(
		"/:id",
		{
			schema: {
				tags: ["jobs"],
				summary: "Get job status",
				description: "Returns the current status and result of a job.",
				params: {
					type: "object",
					required: ["id"],
					properties: {
						id: { type: "string" },
					},
				},
				response: {
					200: jobResponseSchema,
					404: errorResponseSchema,
				},
			},
			preHandler: [createAuthHook()],
		},
		async (req, reply) => {
			const { id } = req.params;
			const user = req.user;

			if (!user) {
				reply.status(401);
				return { error: "Unauthorized" };
			}

			if (!user.tenantId) {
				reply.status(400);
				return { error: "Missing tenantId" };
			}

			const job = await generationJobService.getJob(id, user.tenantId, user.userId);

			if (!job) {
				reply.status(404);
				return { error: "Job not found" };
			}

			return {
				id: job.id,
				status: job.status,
				type: job.type,
				conversationId: job.conversationId,
				progress: job.progress,
				progressMessage: job.progressMessage,
				result: job.result,
				html: job.html,
				error: job.error,
				errorCode: job.errorCode,
				createdAt: job.createdAt.toISOString(),
				startedAt: job.startedAt?.toISOString() || null,
				completedAt: job.completedAt?.toISOString() || null,
			};
		},
	);

	app.post<{ Params: JobIdParams }>(
		"/:id/cancel",
		{
			schema: {
				tags: ["jobs"],
				summary: "Cancel a job",
				description: "Cancels a pending or processing job.",
				params: {
					type: "object",
					required: ["id"],
					properties: {
						id: { type: "string" },
					},
				},
				response: {
					200: jobResponseSchema,
					404: errorResponseSchema,
				},
			},
			preHandler: [createAuthHook()],
		},
		async (req, reply) => {
			const { id } = req.params;
			const user = req.user;

			if (!user) {
				reply.status(401);
				return { error: "Unauthorized" };
			}

			if (!user.tenantId) {
				reply.status(400);
				return { error: "Missing tenantId" };
			}

			const job = await generationJobService.cancelJob(id, user.tenantId, user.userId);

			if (!job) {
				reply.status(404);
				return { error: "Job not found" };
			}

			return {
				id: job.id,
				status: job.status,
				type: job.type,
				conversationId: job.conversationId,
				progress: job.progress,
				progressMessage: job.progressMessage,
				result: job.result,
				html: job.html,
				error: job.error,
				errorCode: job.errorCode,
				createdAt: job.createdAt.toISOString(),
				startedAt: job.startedAt?.toISOString() || null,
				completedAt: job.completedAt?.toISOString() || null,
			};
		},
	);

	app.get<{ Params: JobIdParams; Querystring: { lastEventId?: string; token?: string } }>(
		"/:id/stream",
		{
			schema: {
				tags: ["jobs"],
				summary: "Stream job updates (SSE)",
				description: "Server-Sent Events stream for real-time job updates.",
				params: {
					type: "object",
					required: ["id"],
					properties: {
						id: { type: "string" },
					},
				},
				querystring: {
					type: "object",
					properties: {
						lastEventId: { type: "string" },
						token: { type: "string", description: "Auth token for SSE connections" },
					},
				},
			},
			preHandler: [createAuthHook()],
		},
		async (req, reply) => {
			const { id } = req.params;
			const lastEventId = req.query.lastEventId ? parseInt(req.query.lastEventId, 10) : undefined;
			const user = req.user;

			if (!user) {
				reply.status(401);
				return { error: "Unauthorized" };
			}

			const job = await generationJobService.getJobById(id);

			if (!job) {
				reply.status(404);
				return { error: "Job not found" };
			}

			if (job.userId !== user.userId) {
				reply.status(403);
				return { error: "Access denied" };
			}

			const origin = req.headers.origin || "";
			const allowedOrigins = appConfig.CORS_ORIGIN.split(",").map((o) => o.trim());

			let allowedOrigin = "";
			if (allowedOrigins.includes("*") && !appConfig.CORS_ALLOW_CREDENTIALS) {
				allowedOrigin = "*";
			} else if (origin && allowedOrigins.includes(origin)) {
				allowedOrigin = origin;
			}

			const corsHeaders: Record<string, string> = {
				"Content-Type": "text/event-stream",
				"Cache-Control": "no-cache",
				Connection: "keep-alive",
				"X-Accel-Buffering": "no",
			};

			if (allowedOrigin) {
				corsHeaders["Access-Control-Allow-Origin"] = allowedOrigin;
				if (allowedOrigin !== "*") {
					corsHeaders["Access-Control-Allow-Credentials"] = "true";
				}
			}

			reply.raw.writeHead(200, corsHeaders);

			const subscriberId = randomUUID();

			const initialEvent: SSEEvent = {
				type:
					job.status === "completed"
						? "job:completed"
						: job.status === "failed"
							? "job:failed"
							: job.status === "cancelled"
								? "job:cancelled"
								: "job:progress",
				jobId: job.id,
				...(job.status === "completed" && {
					result: job.result!,
					html: job.html,
					tokenUsage: job.tokenUsage,
				}),
				...(job.status === "failed" && {
					error: job.error || "Unknown error",
					errorCode: job.errorCode,
					canRetry: job.retryCount < job.maxRetries,
				}),
				...(job.status !== "completed" &&
					job.status !== "failed" &&
					job.status !== "cancelled" && {
						progress: job.progress,
						message: job.progressMessage,
					}),
				timestamp: new Date().toISOString(),
			} as SSEEvent;

			sendSSE(reply.raw, initialEvent);

			if (["completed", "failed", "cancelled"].includes(job.status)) {
				reply.raw.end();
				return;
			}

			const unsubscribe = generationJobService.subscribe(
				id,
				subscriberId,
				user.userId,
				job.tenantId,
				(event) => {
					sendSSE(reply.raw, event);

					if (["job:completed", "job:failed", "job:cancelled"].includes(event.type)) {
						setTimeout(() => {
							reply.raw.end();
						}, 100);
					}
				},
				() => {
					reply.raw.end();
				},
				lastEventId,
			);

			req.raw.on("close", () => {
				logger.debug({ jobId: id, subscriberId }, "SSE client disconnected");
				unsubscribe();
			});
		},
	);
}

function sendSSE(res: NodeJS.WritableStream, event: SSEEvent): void {
	const data = JSON.stringify(event);
	res.write(`event: ${event.type}\n`);
	res.write(`data: ${data}\n\n`);
}

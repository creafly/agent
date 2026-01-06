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
import { errorResponseSchema } from "@/api/schemas";
import { mapJobToResponse, mapJobsToResponse } from "./mappers";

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
		contentType: { type: "string", enum: ["template", "image", "video"] },
		imageSettings: {
			type: "object",
			properties: {
				aspectRatio: { type: "string" },
				style: { type: "string" },
				negativePrompt: { type: "string" },
			},
		},
		videoSettings: {
			type: "object",
			properties: {
				aspectRatio: { type: "string" },
				style: { type: "string" },
				duration: { type: "string" },
			},
		},
		attachments: {
			type: "array",
			maxItems: 5,
			items: {
				type: "object",
				required: ["type", "url", "name", "contentType"],
				properties: {
					type: { type: "string", enum: ["image", "document"] },
					url: { type: "string" },
					name: { type: "string" },
					contentType: { type: "string" },
				},
			},
		},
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
		attachments: {
			type: "array",
			maxItems: 5,
			items: {
				type: "object",
				required: ["type", "url", "name", "contentType"],
				properties: {
					type: { type: "string", enum: ["image", "document"] },
					url: { type: "string" },
					name: { type: "string" },
					contentType: { type: "string" },
				},
			},
		},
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

interface ImageSettings {
	aspectRatio?: string;
	style?: string;
	negativePrompt?: string;
}

interface VideoSettings {
	aspectRatio?: string;
	style?: string;
	duration?: string;
}

interface Attachment {
	type: "image" | "document";
	url: string;
	name: string;
	contentType: string;
}

interface CreateGenerateJobBody {
	task: string;
	tenantId: string;
	conversationId?: string;
	language?: string;
	locale?: string;
	templateType?: string;
	contentType?: "template" | "image" | "video";
	imageSettings?: ImageSettings;
	videoSettings?: VideoSettings;
	attachments?: Attachment[];
}

interface CreateRefineJobBody {
	task: string;
	tenantId: string;
	conversationId?: string;
	existingTemplate: string;
	existingProps: Record<string, unknown>;
	existingBlocks?: Record<string, unknown>[];
	locale?: string;
	attachments?: Attachment[];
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

			return { jobs: mapJobsToResponse(jobs) };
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
				let brandingContextStr: string | undefined;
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
							brandingContextStr = JSON.stringify(brandingContext);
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
					contentType: body.contentType,
					tenantBranding: brandingContextStr,
					imageSettings: body.imageSettings,
					videoSettings: body.videoSettings,
					attachments: body.attachments,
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
				return mapJobToResponse(job);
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
					attachments: body.attachments,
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
				return mapJobToResponse(job);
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

			return mapJobToResponse(job);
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

			return mapJobToResponse(job);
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

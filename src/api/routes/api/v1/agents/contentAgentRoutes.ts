import { FastifyInstance } from "fastify";
import {
	runEmailAgent,
	runEmailAgentWithRetry,
	runAgentWithConversation,
	getAgentUsageStats,
} from "@/application/ai/runAgent";
import {
	renderEmail,
	renderEmailWithPlainText,
	generateInteractivePreview,
} from "@/application/renderer/renderEmail";
import { logger } from "@/core/logger";
import {
	tenantService,
	type TenantBranding,
	type ExtendedBranding,
} from "@/application/services/tenantService";
import { brandingClient } from "@/infra/branding";
import {
	taskBodySchema,
	refineBodySchema,
	emailGenerateResponseSchema,
	emailPreviewResponseSchema,
	errorResponseSchema,
	statsResponseSchema,
	EmailRequestBody,
	RefineRequestBody,
} from "@/api/schemas";
import { buildTaskWithBranding } from "@/api/helper";
import { parseLocale, getErrorMessage } from "@/core/i18n";
import { sanitizeError } from "@/core/utils";
import {
	checkTokensBeforeGeneration,
	logTokenUsageAfterGeneration,
} from "@/infra/subscriptions/tokenGuard";

async function getBrandingForTenant(
	authToken: string | null,
	tenantId: string,
	bodyBranding?: Partial<TenantBranding>
): Promise<ExtendedBranding | TenantBranding | undefined> {
	if (bodyBranding && Object.keys(bodyBranding).length > 0) {
		return { tenantId, ...bodyBranding };
	}

	if (authToken) {
		try {
			const brandingContext = await brandingClient.getBrandingContext(authToken, tenantId);
			if (brandingContext) {
				return {
					tenantId,
					brandName: brandingContext.brandName,
					logoUrl: brandingContext.logoUrl,
					brandingContext,
				};
			}
		} catch (error) {
			logger.warn(
				{ error, tenantId },
				"Failed to fetch branding from service, continuing without it"
			);
		}
	}

	return undefined;
}

export async function contentAgentRoutes(app: FastifyInstance) {
	app.post(
		"/generate",
		{
			schema: {
				tags: ["agents"],
				summary: "Generate content",
				description: "Generates content with HTML, plain text, and metadata",
				body: taskBodySchema,
				response: {
					200: emailGenerateResponseSchema,
					400: errorResponseSchema,
					500: errorResponseSchema,
				},
			},
		},
		async (req, reply) => {
			const body = req.body as EmailRequestBody;
			const locale = parseLocale(body.locale);

			if (!body.task || typeof body.task !== "string") {
				reply.status(400);
				return { error: getErrorMessage(locale, "missingTask") };
			}

			if (!tenantService.validateTenantId(body.tenantId)) {
				reply.status(400);
				return { error: getErrorMessage(locale, "missingTenantId") };
			}

			const { canProceed, authToken, user } = await checkTokensBeforeGeneration(
				req,
				reply,
				locale,
				body.tenantId
			);
			if (!canProceed) return;

			const userId = user?.userId ?? body.userId;
			const tenantId = user?.tenantId ?? body.tenantId;

			const branding = await getBrandingForTenant(authToken, body.tenantId, body.branding);
			const taskWithBranding = buildTaskWithBranding(body.task, branding);

			logger.info(
				{
					task: body.task,
					tenantId,
					userId,
					locale,
					hasBranding: !!branding,
				},
				"Content generation request received"
			);

			try {
				const result = await runEmailAgentWithRetry(taskWithBranding, {
					userId,
					useCache: body.useCache ?? true,
					locale,
				});

				if (!result) {
					reply.status(500);
					return { error: getErrorMessage(locale, "agentFailedRetries") };
				}

				const { html, plainText } = await renderEmailWithPlainText(result.output);

				const blockCount =
					result.output.template === "media_digest" && "blocks" in result.output.props
						? result.output.props.blocks.length
						: undefined;

				if (authToken) {
					await logTokenUsageAfterGeneration(
						authToken,
						userId,
						tenantId,
						result.tokenUsage,
						"content_generate"
					);
				}

				return {
					template: result.output.template,
					subject: result.output.subject,
					html,
					plainText,
					metadata: {
						renderedAt: new Date().toISOString(),
						size: html.length,
						blockCount,
					},
				};
			} catch (error) {
				logger.error(
					{ error, task: body.task, tenantId: body.tenantId },
					"Failed to generate content"
				);
				reply.status(500);
				return {
					error: sanitizeError(error, {
						fallbackMessage: getErrorMessage(locale, "unknownError"),
						context: { task: body.task, tenantId: body.tenantId },
					}),
				};
			}
		}
	);

	app.post(
		"/preview",
		{
			schema: {
				tags: ["agents"],
				summary: "Generate content preview (JSON)",
				description: "Generates content and returns JSON with HTML",
				body: taskBodySchema,
				response: {
					200: emailPreviewResponseSchema,
					400: errorResponseSchema,
					500: errorResponseSchema,
				},
			},
		},
		async (req, reply) => {
			const body = req.body as EmailRequestBody;
			const locale = parseLocale(body.locale);

			if (!body.task || typeof body.task !== "string") {
				reply.status(400);
				return { error: getErrorMessage(locale, "missingTask") };
			}

			if (!tenantService.validateTenantId(body.tenantId)) {
				reply.status(400);
				return { error: getErrorMessage(locale, "missingTenantId") };
			}

			const { canProceed, authToken, user } = await checkTokensBeforeGeneration(
				req,
				reply,
				locale,
				body.tenantId
			);
			if (!canProceed) return;

			const userId = user?.userId ?? body.userId;
			const tenantId = user?.tenantId ?? body.tenantId;

			const branding = await getBrandingForTenant(authToken, body.tenantId, body.branding);
			const taskWithBranding = buildTaskWithBranding(body.task, branding);

			logger.info(
				{
					task: body.task,
					tenantId,
					userId,
					locale,
					hasBranding: !!branding,
				},
				"Content preview request received"
			);

			try {
				const result = await runEmailAgent(taskWithBranding, {
					userId,
					useCache: body.useCache ?? true,
					locale,
				});

				const html = await renderEmail(result.output);

				if (authToken) {
					await logTokenUsageAfterGeneration(
						authToken,
						userId,
						tenantId,
						result.tokenUsage,
						"content_preview"
					);
				}

				return {
					template: result.output.template,
					subject: result.output.subject,
					html,
				};
			} catch (error) {
				logger.error(
					{ error, task: body.task, tenantId: body.tenantId },
					"Failed to generate content preview"
				);
				reply.status(500);
				return {
					error: sanitizeError(error, {
						fallbackMessage: getErrorMessage(locale, "unknownError"),
						context: { task: body.task, tenantId: body.tenantId },
					}),
				};
			}
		}
	);

	app.post(
		"/preview/visual",
		{
			schema: {
				tags: ["agents"],
				summary: "Generate visual content preview (HTML page)",
				description: "Generates content and returns an HTML page for viewing in browser",
				body: taskBodySchema,
				response: {
					200: { type: "string", description: "HTML page with content preview" },
					400: errorResponseSchema,
					500: errorResponseSchema,
				},
			},
		},
		async (req, reply) => {
			const body = req.body as EmailRequestBody;
			const locale = parseLocale(body.locale);

			if (!body.task || typeof body.task !== "string") {
				reply.status(400);
				return { error: getErrorMessage(locale, "missingTask") };
			}

			if (!tenantService.validateTenantId(body.tenantId)) {
				reply.status(400);
				return { error: getErrorMessage(locale, "missingTenantId") };
			}

			const { canProceed, authToken, user } = await checkTokensBeforeGeneration(
				req,
				reply,
				locale,
				body.tenantId
			);
			if (!canProceed) return;

			const userId = user?.userId ?? body.userId;
			const tenantId = user?.tenantId ?? body.tenantId;

			const branding = await getBrandingForTenant(authToken, body.tenantId, body.branding);
			const taskWithBranding = buildTaskWithBranding(body.task, branding);

			logger.info(
				{
					task: body.task,
					tenantId,
					userId,
					locale,
					hasBranding: !!branding,
				},
				"Visual preview request received"
			);

			try {
				const result = await runEmailAgent(taskWithBranding, {
					userId,
					useCache: body.useCache ?? true,
					locale,
				});

				const html = await generateInteractivePreview(result.output);

				if (authToken) {
					await logTokenUsageAfterGeneration(
						authToken,
						userId,
						tenantId,
						result.tokenUsage,
						"content_preview_visual"
					);
				}

				reply.header("Content-Type", "text/html; charset=utf-8");
				return html;
			} catch (error) {
				logger.error(
					{ error, task: body.task, tenantId: body.tenantId },
					"Failed to generate visual preview"
				);
				reply.status(500);
				return {
					error: sanitizeError(error, {
						fallbackMessage: getErrorMessage(locale, "unknownError"),
						context: { task: body.task, tenantId: body.tenantId },
					}),
				};
			}
		}
	);

	app.post(
		"/invoke",
		{
			schema: {
				tags: ["agents"],
				summary: "Invoke content agent",
				description:
					"Returns the agent output - either content JSON with HTML or a conversational response. Supports template modification when currentTemplate is provided.",
				body: taskBodySchema,
				response: {
					200: {
						type: "object",
						properties: {
							type: { type: "string", enum: ["email", "conversation"] },
							output: { type: "object", additionalProperties: true },
							message: { type: "string" },
							html: { type: "string" },
							tokenUsage: {
								type: "object",
								properties: {
									promptTokens: { type: "number" },
									completionTokens: { type: "number" },
									totalTokens: { type: "number" },
									modelName: { type: "string" },
								},
							},
						},
					},
					400: errorResponseSchema,
					500: errorResponseSchema,
				},
			},
		},
		async (req, reply) => {
			const body = req.body as EmailRequestBody;
			const locale = parseLocale(body.locale);

			if (!body.task || typeof body.task !== "string") {
				reply.status(400);
				return { error: getErrorMessage(locale, "missingTask") };
			}

			if (!tenantService.validateTenantId(body.tenantId)) {
				reply.status(400);
				return { error: getErrorMessage(locale, "missingTenantId") };
			}

			const { canProceed, authToken, user } = await checkTokensBeforeGeneration(
				req,
				reply,
				locale,
				body.tenantId
			);
			if (!canProceed) return;

			const userId = user?.userId ?? body.userId;
			const tenantId = user?.tenantId ?? body.tenantId;

			const branding = await getBrandingForTenant(authToken, body.tenantId, body.branding);
			const taskWithBranding = buildTaskWithBranding(body.task, branding);

			logger.info(
				{
					task: body.task,
					tenantId,
					userId,
					locale,
					hasCurrentTemplate: !!body.currentTemplate,
					hasBranding: !!branding,
				},
				"Agent invoke request received"
			);

			try {
				const result = await runAgentWithConversation(taskWithBranding, {
					userId,
					useCache: body.currentTemplate ? false : body.useCache ?? true,
					locale,
					currentTemplate: body.currentTemplate,
				});

				if (authToken) {
					await logTokenUsageAfterGeneration(
						authToken,
						userId,
						tenantId,
						result.tokenUsage,
						body.currentTemplate ? "content_modify" : "content_invoke"
					);
				}

				if (result.type === "conversation") {
					return {
						type: "conversation",
						message: result.message,
						tokenUsage: result.tokenUsage,
					};
				}

				let html: string | undefined;
				try {
					html = await renderEmail(result.output);
				} catch (renderError) {
					logger.warn(
						{ error: renderError, template: result.output.template },
						"Failed to render HTML"
					);
				}

				return {
					type: "email",
					output: result.output,
					html,
					tokenUsage: result.tokenUsage,
				};
			} catch (error) {
				logger.error({ error, task: body.task, tenantId: body.tenantId }, "Failed to invoke agent");
				reply.status(500);
				return {
					error: sanitizeError(error, {
						fallbackMessage: getErrorMessage(locale, "unknownError"),
						context: { task: body.task, tenantId: body.tenantId },
					}),
				};
			}
		}
	);

	app.post(
		"/refine",
		{
			schema: {
				tags: ["agents"],
				summary: "Refine existing content",
				description: "Takes existing content and refines it based on the provided instructions",
				body: refineBodySchema,
				response: {
					200: {
						type: "object",
						properties: {
							output: { type: "object", additionalProperties: true },
							html: { type: "string" },
							tokenUsage: {
								type: "object",
								properties: {
									promptTokens: { type: "number" },
									completionTokens: { type: "number" },
									totalTokens: { type: "number" },
									modelName: { type: "string" },
								},
							},
						},
					},
					400: errorResponseSchema,
					500: errorResponseSchema,
				},
			},
		},
		async (req, reply) => {
			const body = req.body as RefineRequestBody;
			const locale = parseLocale(body.locale);

			if (!body.task || typeof body.task !== "string") {
				reply.status(400);
				return { error: getErrorMessage(locale, "missingTask") };
			}

			if (!tenantService.validateTenantId(body.tenantId)) {
				reply.status(400);
				return { error: getErrorMessage(locale, "missingTenantId") };
			}

			if (!body.currentTemplate) {
				reply.status(400);
				return { error: "Current template is required" };
			}

			const { canProceed, authToken, user } = await checkTokensBeforeGeneration(
				req,
				reply,
				locale,
				body.tenantId
			);
			if (!canProceed) return;

			const userId = user?.userId ?? body.userId;
			const tenantId = user?.tenantId ?? body.tenantId;

			const branding = await getBrandingForTenant(authToken, body.tenantId, body.branding);

			const currentTemplateJson = JSON.stringify(body.currentTemplate, null, 2);
			const refinementTask = `I have an existing email template that I want to modify. Here is the current state of the template:

\`\`\`json
${currentTemplateJson}
\`\`\`

Please refine this template according to the following instruction: ${body.task}

Keep the same template type (${body.currentTemplate.template}) and maintain the overall structure, but apply the requested changes. Return the complete updated template.`;

			const taskWithBranding = buildTaskWithBranding(refinementTask, branding);

			logger.info(
				{
					task: body.task,
					tenantId,
					userId,
					templateType: body.currentTemplate.template,
					locale,
					hasBranding: !!branding,
				},
				"Content refine request received"
			);

			try {
				const result = await runEmailAgent(taskWithBranding, {
					userId,
					useCache: false,
					locale,
				});

				let html: string | undefined;
				try {
					html = await renderEmail(result.output);
				} catch (renderError) {
					logger.warn(
						{ error: renderError, template: result.output.template },
						"Failed to render HTML for refine response"
					);
				}

				if (authToken) {
					await logTokenUsageAfterGeneration(
						authToken,
						userId,
						tenantId,
						result.tokenUsage,
						"content_refine"
					);
				}

				return {
					output: result.output,
					html,
					tokenUsage: result.tokenUsage,
				};
			} catch (error) {
				logger.error(
					{ error, task: body.task, tenantId: body.tenantId },
					"Failed to refine content"
				);
				reply.status(500);
				return {
					error: sanitizeError(error, {
						fallbackMessage: getErrorMessage(locale, "unknownError"),
						context: { task: body.task, tenantId: body.tenantId },
					}),
				};
			}
		}
	);

	app.get(
		"/stats/:userId",
		{
			schema: {
				tags: ["agents"],
				summary: "Get agent usage statistics",
				description: "Returns usage statistics for a specific user",
				params: {
					type: "object",
					properties: {
						userId: { type: "string" },
					},
					required: ["userId"],
				},
				response: {
					200: statsResponseSchema,
					404: errorResponseSchema,
				},
			},
		},
		async (req, reply) => {
			const { userId } = req.params as { userId: string };
			const stats = getAgentUsageStats(userId);

			if (!stats) {
				reply.status(404);
				return { error: getErrorMessage("en-US", "userNotFound") };
			}

			return stats;
		}
	);
}

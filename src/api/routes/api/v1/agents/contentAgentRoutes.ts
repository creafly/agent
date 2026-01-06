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
import { getErrorMessage, parseLocale } from "@/core/i18n";
import { logTokenUsageAfterGeneration } from "@/infra/subscriptions/tokenGuard";
import { withAgentHandler } from "../handlers";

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
			return withAgentHandler<EmailRequestBody, unknown>(
				req,
				reply,
				{ operationName: "Content generation" },
				async ({ body, locale, userId, tenantId, authToken, taskWithBranding }) => {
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
				}
			);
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
			return withAgentHandler<EmailRequestBody, unknown>(
				req,
				reply,
				{ operationName: "Content preview" },
				async ({ body, locale, userId, tenantId, authToken, taskWithBranding }) => {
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
				}
			);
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
			return withAgentHandler<EmailRequestBody, unknown>(
				req,
				reply,
				{ operationName: "Visual preview" },
				async ({ body, locale, userId, tenantId, authToken, taskWithBranding }) => {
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
				}
			);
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
			return withAgentHandler<EmailRequestBody, unknown>(
				req,
				reply,
				{
					operationName: "Agent invoke",
					logFields: (body) => ({ hasCurrentTemplate: !!(body as EmailRequestBody).currentTemplate }),
				},
				async ({ body, locale, userId, tenantId, authToken, taskWithBranding }) => {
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
				}
			);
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

			if (!body.currentTemplate) {
				reply.status(400);
				return { error: "Current template is required" };
			}

			const currentTemplateJson = JSON.stringify(body.currentTemplate, null, 2);
			const refinementTask = `I have an existing email template that I want to modify. Here is the current state of the template:

\`\`\`json
${currentTemplateJson}
\`\`\`

Please refine this template according to the following instruction: ${body.task}

Keep the same template type (${body.currentTemplate.template}) and maintain the overall structure, but apply the requested changes. Return the complete updated template.`;

			const modifiedBody = { ...body, task: refinementTask };

			return withAgentHandler<RefineRequestBody, unknown>(
				{ ...req, body: modifiedBody } as typeof req,
				reply,
				{
					operationName: "Content refine",
					logFields: () => ({ templateType: body.currentTemplate?.template }),
				},
				async ({ locale, userId, tenantId, authToken, taskWithBranding }) => {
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
				}
			);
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

import { FastifyInstance } from "fastify";
import { render } from "@react-email/render";
import { timingSafeEqual } from "crypto";
import { logger } from "@/core/logger";
import { appConfig } from "@/core/config/appConfig";
import {
	internalTemplates,
	internalTemplateSubjects,
	type InternalTemplateName,
	VerificationEmail,
	InternalPasswordResetEmail,
	InternalWelcomeEmail,
} from "@/templates/internal";

const internalRenderBodySchema = {
	type: "object",
	required: ["template", "props"],
	properties: {
		template: {
			type: "string",
			enum: ["verification", "internal_password_reset", "internal_welcome"],
		},
		props: {
			type: "object",
			additionalProperties: true,
		},
	},
	additionalProperties: false,
} as const;

const internalRenderResponseSchema = {
	type: "object",
	properties: {
		ok: { type: "boolean" },
		html: { type: "string" },
		subject: { type: "string" },
	},
} as const;

const errorResponseSchema = {
	type: "object",
	properties: {
		ok: { type: "boolean" },
		error: { type: "string" },
	},
} as const;

interface RenderInternalTemplateBody {
	template: InternalTemplateName;
	props: Record<string, unknown>;
}

export async function internalTemplatesRoutes(app: FastifyInstance) {
	app.addHook("preHandler", async (request, reply) => {
		const internalApiKey = appConfig.INTERNAL_API_KEY;

		if (!internalApiKey) {
			logger.error("INTERNAL_API_KEY not configured - blocking internal API access");
			return reply.status(503).send({
				ok: false,
				error: "Internal API not configured",
			});
		}

		const apiKey = request.headers["x-internal-api-key"];

		if (!apiKey || typeof apiKey !== "string") {
			logger.warn("Missing internal API key in request");
			return reply.status(401).send({ ok: false, error: "Unauthorized" });
		}

		const apiKeyBuffer = Buffer.from(apiKey);
		const expectedBuffer = Buffer.from(internalApiKey);

		if (apiKeyBuffer.length !== expectedBuffer.length) {
			logger.warn("Unauthorized internal API access attempt - key length mismatch");
			return reply.status(401).send({ ok: false, error: "Unauthorized" });
		}

		if (!timingSafeEqual(apiKeyBuffer, expectedBuffer)) {
			logger.warn("Unauthorized internal API access attempt - invalid key");
			return reply.status(401).send({ ok: false, error: "Unauthorized" });
		}
	});

	app.post(
		"/render",
		{
			schema: {
				tags: ["internal"],
				summary: "Render internal email template",
				description:
					"Renders system email templates (verification, password reset, welcome). For internal use by mailer service only.",
				body: internalRenderBodySchema,
				response: {
					200: internalRenderResponseSchema,
					400: errorResponseSchema,
					401: errorResponseSchema,
					500: errorResponseSchema,
				},
			},
		},
		async (request, reply) => {
			const { template, props } = request.body as RenderInternalTemplateBody;

			logger.info({ template }, "Rendering internal template");

			if (!Object.keys(internalTemplates).includes(template)) {
				reply.status(400);
				return { ok: false, error: `Invalid internal template: ${template}` };
			}

			try {
				const locale = (props.locale as "en" | "ru") || "en";
				let html: string;
				let subject: string;

				switch (template) {
					case "verification":
						html = await render(
							<VerificationEmail
								firstName={props.firstName as string}
								code={props.code as string}
								locale={locale}
							/>,
						);
						subject = internalTemplateSubjects.verification[locale];
						break;

					case "internal_password_reset":
						html = await render(
							<InternalPasswordResetEmail
								firstName={props.firstName as string}
								resetUrl={props.resetUrl as string}
								locale={locale}
							/>,
						);
						subject = internalTemplateSubjects.internal_password_reset[locale];
						break;

					case "internal_welcome":
						html = await render(
							<InternalWelcomeEmail
								firstName={props.firstName as string}
								frontendUrl={props.frontendUrl as string}
								locale={locale}
							/>,
						);
						subject = internalTemplateSubjects.internal_welcome[locale];
						break;

					default:
						reply.status(400);
						return { ok: false, error: `Unknown internal template: ${String(template)}` };
				}

				logger.info({ template, htmlSize: html.length }, "Internal template rendered successfully");

				return {
					ok: true,
					html,
					subject,
				};
			} catch (error) {
				logger.error({ template, error }, "Failed to render internal template");
				reply.status(500);
				return {
					ok: false,
					error: error instanceof Error ? error.message : "Internal rendering error",
				};
			}
		},
	);

	app.get(
		"/templates",
		{
			schema: {
				tags: ["internal"],
				summary: "List internal templates",
				description: "Returns available internal email templates",
				response: {
					200: {
						type: "object",
						properties: {
							templates: {
								type: "array",
								items: {
									type: "object",
									properties: {
										name: { type: "string" },
										requiredProps: {
											type: "array",
											items: { type: "string" },
										},
										subjects: {
											type: "object",
											properties: {
												en: { type: "string" },
												ru: { type: "string" },
											},
										},
									},
								},
							},
						},
					},
				},
			},
		},
		async () => {
			return {
				templates: [
					{
						name: "verification",
						requiredProps: ["firstName", "code", "locale?"],
						subjects: internalTemplateSubjects.verification,
					},
					{
						name: "internal_password_reset",
						requiredProps: ["firstName", "resetUrl", "locale?"],
						subjects: internalTemplateSubjects.internal_password_reset,
					},
					{
						name: "internal_welcome",
						requiredProps: ["firstName", "frontendUrl", "locale?"],
						subjects: internalTemplateSubjects.internal_welcome,
					},
				],
			};
		},
	);
}

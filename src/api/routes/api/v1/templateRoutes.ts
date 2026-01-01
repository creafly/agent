import { FastifyInstance } from "fastify";
import { templateService } from "@/application/services/templateService";
import { logger } from "@/core/logger";
import { identityClient } from "@/infra/identity";
import { Prisma } from "../../../../../generated/prisma/client";
import { parseLocale, getTemplateTypeDescription } from "@/core/i18n";
import { createAuthHook, createTenantValidatorHook } from "@/api/middleware";
import { validateTemplateProps, validateTemplateBlocks } from "@/core/utils";
import {
	BLOCK_DEFINITIONS,
	TEMPLATE_TYPES,
	TEMPLATE_TYPE_DEFINITIONS,
	getSampleBlocksForType,
	type TemplateTypeName,
} from "@/blocks/constants";

type InputJsonValue = Prisma.InputJsonValue;

function normalizeBlocks(blocks: unknown): unknown[] | null {
	if (blocks === null || blocks === undefined) {
		return null;
	}
	if (Array.isArray(blocks)) {
		return blocks.filter((block) => {
			if (typeof block !== "object" || block === null) return false;
			return "type" in block;
		});
	}
	if (typeof blocks === "object" && Object.keys(blocks as object).length === 0) {
		return [];
	}
	if (typeof blocks === "object") {
		const values = Object.values(blocks as object);
		const validBlocks = values.filter((block) => {
			if (typeof block !== "object" || block === null) return false;
			return "type" in (block as object);
		});
		return validBlocks;
	}
	return [];
}

const templateResponseSchema = {
	type: "object",
	properties: {
		id: { type: "string" },
		tenantId: { type: "string" },
		name: { type: "string" },
		subject: { type: "string" },
		template: { type: "string" },
		props: { type: "object", additionalProperties: true },
		blocks: {
			type: "array",
			nullable: true,
			items: { type: "object", additionalProperties: true },
		},
		isActive: { type: "boolean" },
		createdAt: { type: "string" },
		updatedAt: { type: "string" },
	},
} as const;

const templateListResponseSchema = {
	type: "object",
	properties: {
		templates: {
			type: "array",
			items: templateResponseSchema,
		},
		offset: { type: "integer" },
		limit: { type: "integer" },
	},
} as const;

const templateSingleResponseSchema = {
	type: "object",
	properties: {
		template: templateResponseSchema,
	},
} as const;

const errorResponseSchema = {
	type: "object",
	properties: {
		error: { type: "string" },
	},
} as const;

const createTemplateBodySchema = {
	type: "object",
	required: ["tenantId", "name", "subject", "template", "props"],
	properties: {
		tenantId: { type: "string" },
		name: { type: "string" },
		subject: { type: "string" },
		template: { type: "string" },
		props: { type: "object", additionalProperties: true },
		blocks: {
			type: "array",
			nullable: true,
			items: { type: "object", additionalProperties: true },
		},
	},
	additionalProperties: false,
} as const;

const updateTemplateBodySchema = {
	type: "object",
	properties: {
		name: { type: "string" },
		subject: { type: "string" },
		template: { type: "string" },
		props: { type: "object", additionalProperties: true },
		blocks: {
			type: "array",
			nullable: true,
			items: { type: "object", additionalProperties: true },
		},
		isActive: { type: "boolean" },
	},
	additionalProperties: false,
} as const;

const blocksListResponseSchema = {
	type: "object",
	properties: {
		blocks: {
			type: "array",
			items: {
				type: "object",
				properties: {
					type: { type: "string" },
					label: { type: "string" },
					description: { type: "string" },
					editableFields: { type: "array", items: { type: "string" } },
				},
			},
		},
	},
} as const;

const templateTypesListResponseSchema = {
	type: "object",
	properties: {
		types: {
			type: "array",
			items: {
				type: "object",
				properties: {
					type: { type: "string" },
					label: { type: "string" },
					description: { type: "string" },
					supportsBlocks: { type: "boolean" },
				},
			},
		},
	},
} as const;

const sampleBlocksResponseSchema = {
	type: "object",
	properties: {
		blocks: {
			type: "array",
			items: { type: "object", additionalProperties: true },
		},
	},
} as const;

const fontsListResponseSchema = {
	type: "object",
	properties: {
		fonts: {
			type: "array",
			items: {
				type: "object",
				properties: {
					name: { type: "string" },
					value: { type: "string" },
					category: { type: "string" },
				},
			},
		},
	},
} as const;

const AVAILABLE_FONTS = [
	{
		name: "System Default",
		value:
			"-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
		category: "system",
	},
	{
		name: "Arial",
		value: "Arial, Helvetica, sans-serif",
		category: "sans-serif",
	},
	{
		name: "Helvetica",
		value: "Helvetica, Arial, sans-serif",
		category: "sans-serif",
	},
	{
		name: "Verdana",
		value: "Verdana, Geneva, sans-serif",
		category: "sans-serif",
	},
	{
		name: "Tahoma",
		value: "Tahoma, Geneva, sans-serif",
		category: "sans-serif",
	},
	{
		name: "Trebuchet MS",
		value: "'Trebuchet MS', Helvetica, sans-serif",
		category: "sans-serif",
	},
	{
		name: "Georgia",
		value: "Georgia, 'Times New Roman', serif",
		category: "serif",
	},
	{
		name: "Times New Roman",
		value: "'Times New Roman', Times, serif",
		category: "serif",
	},
	{
		name: "Palatino",
		value: "'Palatino Linotype', 'Book Antiqua', Palatino, serif",
		category: "serif",
	},
	{
		name: "Courier New",
		value: "'Courier New', Courier, monospace",
		category: "monospace",
	},
	{
		name: "Open Sans",
		value: "'Open Sans', Arial, sans-serif",
		category: "google",
	},
	{ name: "Roboto", value: "Roboto, Arial, sans-serif", category: "google" },
	{ name: "Lato", value: "Lato, Arial, sans-serif", category: "google" },
	{
		name: "Montserrat",
		value: "Montserrat, Arial, sans-serif",
		category: "google",
	},
	{ name: "Poppins", value: "Poppins, Arial, sans-serif", category: "google" },
	{ name: "Inter", value: "Inter, Arial, sans-serif", category: "google" },
	{
		name: "Playfair Display",
		value: "'Playfair Display', Georgia, serif",
		category: "google",
	},
	{
		name: "Merriweather",
		value: "Merriweather, Georgia, serif",
		category: "google",
	},
];

interface CreateTemplateBody {
	tenantId: string;
	name: string;
	subject: string;
	template: string;
	props: Record<string, unknown>;
	blocks?: Record<string, unknown>[] | null;
}

interface UpdateTemplateBody {
	name?: string;
	subject?: string;
	template?: string;
	props?: Record<string, unknown>;
	blocks?: Record<string, unknown>[] | null;
	isActive?: boolean;
}

function toJsonValue(value: Record<string, unknown> | undefined): InputJsonValue | undefined {
	return value as InputJsonValue | undefined;
}

function toJsonArrayForCreate(
	value: Record<string, unknown>[] | null | undefined,
): InputJsonValue | undefined {
	if (value === null || value === undefined) return undefined;
	return value as InputJsonValue;
}

function toJsonArrayForUpdate(
	value: Record<string, unknown>[] | null | undefined,
): InputJsonValue | null | undefined {
	if (value === null) return null;
	if (value === undefined) return undefined;
	return value as InputJsonValue;
}

export async function templateRoutes(app: FastifyInstance) {
	app.get(
		"/fonts",
		{
			schema: {
				tags: ["fonts"],
				summary: "List available fonts",
				description: "Returns all available fonts for email templates",
				response: {
					200: fontsListResponseSchema,
				},
			},
		},
		async () => {
			return { fonts: AVAILABLE_FONTS };
		},
	);

	app.get(
		"/blocks",
		{
			schema: {
				tags: ["blocks"],
				summary: "List available block types",
				description: "Returns all available block types with their editable fields",
				response: {
					200: blocksListResponseSchema,
				},
			},
		},
		async () => {
			const blocks = Object.entries(BLOCK_DEFINITIONS).map(([type, def]) => ({
				type,
				...def,
			}));

			return { blocks };
		},
	);

	app.get(
		"/template-types",
		{
			schema: {
				tags: ["templates"],
				summary: "List available template types",
				description: "Returns all available template types with their metadata",
				querystring: {
					type: "object",
					properties: {
						locale: {
							type: "string",
							description: "Locale for template descriptions (en-US, ru-RU)",
						},
					},
				},
				response: {
					200: templateTypesListResponseSchema,
				},
			},
		},
		async (req, _reply) => {
			const { locale } = req.query as { locale?: string };
			const parsedLocale = parseLocale(locale);

			const types = TEMPLATE_TYPES.map((type) => ({
				type,
				label: TEMPLATE_TYPE_DEFINITIONS[type].label,
				description: getTemplateTypeDescription(
					parsedLocale,
					type as keyof typeof TEMPLATE_TYPE_DEFINITIONS,
				),
				supportsBlocks: TEMPLATE_TYPE_DEFINITIONS[type].supportsBlocks,
			}));

			return { types };
		},
	);

	app.get(
		"/template-types/:type/sample-blocks",
		{
			schema: {
				tags: ["templates"],
				summary: "Get sample blocks for a template type",
				description: "Returns sample blocks for preview when creating a new template",
				params: {
					type: "object",
					properties: {
						type: { type: "string" },
					},
					required: ["type"],
				},
				querystring: {
					type: "object",
					properties: {
						subject: { type: "string" },
					},
				},
				response: {
					200: sampleBlocksResponseSchema,
					400: errorResponseSchema,
				},
			},
		},
		async (req, reply) => {
			const { type } = req.params as { type: string };
			const { subject } = req.query as { subject?: string };

			if (!TEMPLATE_TYPES.includes(type as TemplateTypeName)) {
				reply.status(400);
				return { error: `Invalid template type: ${type}` };
			}

			const blocks = getSampleBlocksForType(type as TemplateTypeName, subject);
			return { blocks };
		},
	);

	app.get(
		"/templates/:tenantId",
		{
			schema: {
				tags: ["templates"],
				summary: "List templates for tenant",
				description: "Returns all templates for a specific tenant",
				params: {
					type: "object",
					properties: {
						tenantId: { type: "string" },
					},
					required: ["tenantId"],
				},
				querystring: {
					type: "object",
					properties: {
						isActive: { type: "boolean" },
						templateType: { type: "string" },
						offset: { type: "integer", minimum: 0 },
						limit: { type: "integer", minimum: 1, maximum: 100 },
					},
				},
				response: {
					200: templateListResponseSchema,
					400: errorResponseSchema,
				},
			},
			preHandler: [createAuthHook(), createTenantValidatorHook()],
		},
		async (req, reply) => {
			const { tenantId } = req.params as { tenantId: string };
			const { isActive, templateType, offset, limit } = req.query as {
				isActive?: boolean;
				templateType?: string;
				offset?: number;
				limit?: number;
			};

			if (!tenantId) {
				reply.status(400);
				return { error: "Missing tenantId" };
			}

			logger.info({ tenantId, isActive, templateType, offset, limit }, "Listing templates");

			const result = await templateService.listTemplatesForTenant(tenantId, {
				isActive,
				templateType,
				offset,
				limit,
			});

			return {
				templates: result.templates.map((t) => ({
					...t,
					blocks: normalizeBlocks(t.blocks),
					createdAt: t.createdAt.toISOString(),
					updatedAt: t.updatedAt.toISOString(),
				})),
				offset: result.offset,
				limit: result.limit,
			};
		},
	);

	app.get(
		"/templates/:tenantId/:id",
		{
			schema: {
				tags: ["templates"],
				summary: "Get template by ID",
				description: "Returns a specific template for a tenant",
				params: {
					type: "object",
					properties: {
						tenantId: { type: "string" },
						id: { type: "string" },
					},
					required: ["tenantId", "id"],
				},
				response: {
					200: templateSingleResponseSchema,
					404: errorResponseSchema,
				},
			},
			preHandler: [createAuthHook(), createTenantValidatorHook()],
		},
		async (req, reply) => {
			const { tenantId, id } = req.params as { tenantId: string; id: string };

			logger.info({ tenantId, id }, "Getting template");

			const template = await templateService.getTemplateForTenant(id, tenantId);

			if (!template) {
				reply.status(404);
				return { ok: false, error: "Template not found" };
			}

			return {
				ok: true,
				template: {
					...template,
					blocks: normalizeBlocks(template.blocks),
					createdAt: template.createdAt.toISOString(),
					updatedAt: template.updatedAt.toISOString(),
				},
			};
		},
	);

	app.post(
		"/templates",
		{
			schema: {
				tags: ["templates"],
				summary: "Create template",
				description: "Creates a new template",
				body: createTemplateBodySchema,
				response: {
					201: templateSingleResponseSchema,
					400: errorResponseSchema,
					403: errorResponseSchema,
					404: errorResponseSchema,
				},
			},
			preHandler: [createAuthHook()],
		},
		async (req, reply) => {
			const body = req.body as CreateTemplateBody;

			if (!body.tenantId || !body.name || !body.subject || !body.template || !body.props) {
				reply.status(400);
				return { error: "Missing required fields" };
			}

			const authHeader = req.headers.authorization;
			const accessToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : authHeader;

			if (accessToken) {
				const validation = await identityClient.validateTenantAccess(accessToken, body.tenantId);

				if (!validation.valid) {
					return reply.status(404).send({ error: "Tenant not found or inactive" });
				}

				if (!validation.isMember) {
					return reply.status(403).send({ error: "Access denied to tenant" });
				}
			}

			const propsValidation = validateTemplateProps(body.props);
			if (!propsValidation.valid) {
				return reply.status(400).send({ error: propsValidation.error });
			}

			if (body.blocks) {
				const blocksValidation = validateTemplateBlocks(body.blocks);
				if (!blocksValidation.valid) {
					return reply.status(400).send({ error: blocksValidation.error });
				}
			}

			logger.info({ tenantId: body.tenantId, name: body.name }, "Creating template");

			const template = await templateService.createTemplate({
				tenantId: body.tenantId,
				name: body.name,
				subject: body.subject,
				template: body.template,
				props: toJsonValue(body.props) as InputJsonValue,
				blocks: toJsonArrayForCreate(body.blocks),
			});

			reply.status(201);
			return {
				template: {
					...template,
					blocks: normalizeBlocks(template.blocks),
					createdAt: template.createdAt.toISOString(),
					updatedAt: template.updatedAt.toISOString(),
				},
			};
		},
	);

	app.put(
		"/templates/:tenantId/:id",
		{
			schema: {
				tags: ["templates"],
				summary: "Update template",
				description: "Updates an existing template",
				params: {
					type: "object",
					properties: {
						tenantId: { type: "string" },
						id: { type: "string" },
					},
					required: ["tenantId", "id"],
				},
				body: updateTemplateBodySchema,
				response: {
					200: templateSingleResponseSchema,
					400: errorResponseSchema,
					404: errorResponseSchema,
				},
			},
			preHandler: [createAuthHook(), createTenantValidatorHook()],
		},
		async (req, reply) => {
			const { tenantId, id } = req.params as { tenantId: string; id: string };
			const body = req.body as UpdateTemplateBody;

			if (body.props !== undefined) {
				const propsValidation = validateTemplateProps(body.props);
				if (!propsValidation.valid) {
					return reply.status(400).send({ error: propsValidation.error });
				}
			}

			if (body.blocks !== undefined) {
				const blocksValidation = validateTemplateBlocks(body.blocks);
				if (!blocksValidation.valid) {
					return reply.status(400).send({ error: blocksValidation.error });
				}
			}

			logger.info({ tenantId, id }, "Updating template");

			const template = await templateService.updateTemplate(id, tenantId, {
				name: body.name,
				subject: body.subject,
				template: body.template,
				props: toJsonValue(body.props),
				blocks: toJsonArrayForUpdate(body.blocks),
				isActive: body.isActive,
			});

			if (!template) {
				reply.status(404);
				return { error: "Template not found" };
			}

			return {
				template: {
					...template,
					blocks: normalizeBlocks(template.blocks),
					createdAt: template.createdAt.toISOString(),
					updatedAt: template.updatedAt.toISOString(),
				},
			};
		},
	);

	app.delete(
		"/templates/:tenantId/:id",
		{
			schema: {
				tags: ["templates"],
				summary: "Delete template",
				description: "Deletes a template",
				params: {
					type: "object",
					properties: {
						tenantId: { type: "string" },
						id: { type: "string" },
					},
					required: ["tenantId", "id"],
				},
				response: {
					200: { type: "object", properties: { message: { type: "string" } } },
					404: errorResponseSchema,
				},
			},
			preHandler: [createAuthHook(), createTenantValidatorHook()],
		},
		async (req, reply) => {
			const { tenantId, id } = req.params as { tenantId: string; id: string };

			logger.info({ tenantId, id }, "Deleting template");

			const deleted = await templateService.deleteTemplate(id, tenantId);

			if (!deleted) {
				reply.status(404);
				return { error: "Template not found" };
			}

			return { message: "Template deleted" };
		},
	);

	app.post(
		"/templates/:tenantId/:id/duplicate",
		{
			schema: {
				tags: ["templates"],
				summary: "Duplicate template",
				description: "Creates a copy of an existing template",
				params: {
					type: "object",
					properties: {
						tenantId: { type: "string" },
						id: { type: "string" },
					},
					required: ["tenantId", "id"],
				},
				body: {
					type: "object",
					properties: {
						newName: { type: "string" },
					},
				},
				response: {
					201: templateSingleResponseSchema,
					404: errorResponseSchema,
				},
			},
			preHandler: [createAuthHook(), createTenantValidatorHook()],
		},
		async (req, reply) => {
			const { tenantId, id } = req.params as { tenantId: string; id: string };
			const { newName } = req.body as { newName?: string };

			logger.info({ tenantId, id, newName }, "Duplicating template");

			const template = await templateService.duplicateTemplate(id, tenantId, newName);

			if (!template) {
				reply.status(404);
				return { error: "Template not found" };
			}

			reply.status(201);
			return {
				template: {
					...template,
					blocks: normalizeBlocks(template.blocks),
					createdAt: template.createdAt.toISOString(),
					updatedAt: template.updatedAt.toISOString(),
				},
			};
		},
	);
}

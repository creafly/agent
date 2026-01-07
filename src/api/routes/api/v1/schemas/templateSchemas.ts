export { errorResponseSchema } from "@/api/schemas";

export const templateResponseSchema = {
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
		deletedAt: { type: "string", nullable: true },
	},
} as const;

export const templateListResponseSchema = {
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

export const templateSingleResponseSchema = {
	type: "object",
	properties: {
		template: templateResponseSchema,
	},
} as const;

export const createTemplateBodySchema = {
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

export const updateTemplateBodySchema = {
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

export const blocksListResponseSchema = {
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

export const templateTypesListResponseSchema = {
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

export const sampleBlocksResponseSchema = {
	type: "object",
	properties: {
		blocks: {
			type: "array",
			items: { type: "object", additionalProperties: true },
		},
	},
} as const;

export const fontsListResponseSchema = {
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

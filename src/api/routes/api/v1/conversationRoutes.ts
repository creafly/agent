import { FastifyInstance } from "fastify";
import { conversationService } from "@/application/services/conversationService";
import { logger } from "@/core/logger";
import { createAuthHook, createTenantValidatorHook } from "@/api/middleware";
import { errorResponseSchema } from "@/api/schemas";
import { Prisma } from "../../../../../generated/prisma/client";

type InputJsonValue = Prisma.InputJsonValue;

const messageResponseSchema = {
	type: "object",
	properties: {
		id: { type: "string" },
		conversationId: { type: "string" },
		role: { type: "string" },
		content: { type: "string" },
		type: { type: "string", nullable: true },
		html: { type: "string", nullable: true },
		template: { type: "string", nullable: true },
		subject: { type: "string", nullable: true },
		summary: { type: "string", nullable: true },
		props: { type: "object", additionalProperties: true, nullable: true },
		blocks: {
			type: "array",
			nullable: true,
			items: { type: "object", additionalProperties: true },
		},
		tokenUsage: { type: "object", additionalProperties: true, nullable: true },
		imageContent: { type: "object", additionalProperties: true, nullable: true },
		videoContent: { type: "object", additionalProperties: true, nullable: true },
		attachments: {
			type: "array",
			nullable: true,
			items: { type: "object", additionalProperties: true },
		},
		createdAt: { type: "string" },
	},
} as const;

const conversationResponseSchema = {
	type: "object",
	properties: {
		id: { type: "string" },
		tenantId: { type: "string" },
		userId: { type: "string" },
		title: { type: "string", nullable: true },
		createdAt: { type: "string" },
		updatedAt: { type: "string" },
	},
} as const;

const conversationWithMessagesResponseSchema = {
	type: "object",
	properties: {
		...conversationResponseSchema.properties,
		messages: {
			type: "array",
			items: messageResponseSchema,
		},
	},
} as const;

const conversationListItemSchema = {
	type: "object",
	properties: {
		id: { type: "string" },
		title: { type: "string", nullable: true },
		createdAt: { type: "string" },
		updatedAt: { type: "string" },
		lastMessage: {
			type: "object",
			nullable: true,
			properties: {
				content: { type: "string" },
				createdAt: { type: "string" },
			},
		},
	},
} as const;

const conversationListResponseSchema = {
	type: "object",
	properties: {
		conversations: {
			type: "array",
			items: conversationListItemSchema,
		},
		total: { type: "integer" },
		offset: { type: "integer" },
		limit: { type: "integer" },
	},
} as const;

const createConversationBodySchema = {
	type: "object",
	required: ["tenantId"],
	properties: {
		tenantId: { type: "string" },
		title: { type: "string" },
	},
	additionalProperties: false,
} as const;

const updateConversationBodySchema = {
	type: "object",
	properties: {
		title: { type: "string" },
	},
	additionalProperties: false,
} as const;

const addMessageBodySchema = {
	type: "object",
	required: ["role", "content"],
	properties: {
		role: { type: "string", enum: ["user", "assistant"] },
		content: { type: "string" },
		type: { type: "string", enum: ["email", "conversation", "subscription_error", "image", "video"] },
		html: { type: "string" },
		template: { type: "string" },
		subject: { type: "string" },
		summary: { type: "string" },
		props: { type: "object", additionalProperties: true },
		blocks: { type: "array", items: { type: "object", additionalProperties: true } },
		tokenUsage: { type: "object", additionalProperties: true },
		imageContent: { type: "object", additionalProperties: true },
		videoContent: { type: "object", additionalProperties: true },
		attachments: { type: "array", items: { type: "object", additionalProperties: true } },
	},
	additionalProperties: false,
} as const;

interface CreateConversationBody {
	tenantId: string;
	title?: string;
}

interface UpdateConversationBody {
	title?: string;
}

interface AddMessageBody {
	role: "user" | "assistant";
	content: string;
	type?: "email" | "conversation" | "subscription_error" | "image" | "video";
	html?: string;
	template?: string;
	subject?: string;
	summary?: string;
	props?: Record<string, unknown>;
	blocks?: Record<string, unknown>[];
	tokenUsage?: Record<string, unknown>;
	imageContent?: Record<string, unknown>;
	videoContent?: Record<string, unknown>;
	attachments?: Record<string, unknown>[];
}

export async function conversationRoutes(app: FastifyInstance) {
	app.get(
		"/conversations/:tenantId",
		{
			schema: {
				tags: ["conversations"],
				summary: "List conversations for user",
				description: "Returns all conversations for the authenticated user in a tenant",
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
						offset: { type: "integer", minimum: 0 },
						limit: { type: "integer", minimum: 1, maximum: 100 },
					},
				},
				response: {
					200: conversationListResponseSchema,
					400: errorResponseSchema,
					401: errorResponseSchema,
				},
			},
			preHandler: [createAuthHook(), createTenantValidatorHook()],
		},
		async (req, reply) => {
			const { tenantId } = req.params as { tenantId: string };
			const { offset, limit } = req.query as { offset?: number; limit?: number };
			const userId = req.user?.userId;

			if (!userId) {
				reply.status(401);
				return { error: "Unauthorized" };
			}

			logger.info({ tenantId, userId, offset, limit }, "Listing conversations");

			const result = await conversationService.listConversationsForUser(tenantId, userId, {
				offset,
				limit,
			});

			return {
				conversations: result.conversations.map((c) => ({
					...c,
					createdAt: c.createdAt.toISOString(),
					updatedAt: c.updatedAt.toISOString(),
					lastMessage: c.lastMessage
						? {
								content: c.lastMessage.content,
								createdAt: c.lastMessage.createdAt.toISOString(),
							}
						: null,
				})),
				total: result.total,
				offset: result.offset,
				limit: result.limit,
			};
		},
	);

	app.get(
		"/conversations/:tenantId/:id",
		{
			schema: {
				tags: ["conversations"],
				summary: "Get conversation with messages",
				description: "Returns a specific conversation with all its messages",
				params: {
					type: "object",
					properties: {
						tenantId: { type: "string" },
						id: { type: "string" },
					},
					required: ["tenantId", "id"],
				},
				response: {
					200: {
						type: "object",
						properties: {
							conversation: conversationWithMessagesResponseSchema,
						},
					},
					401: errorResponseSchema,
					404: errorResponseSchema,
				},
			},
			preHandler: [createAuthHook(), createTenantValidatorHook()],
		},
		async (req, reply) => {
			const { tenantId, id } = req.params as { tenantId: string; id: string };
			const userId = req.user?.userId;

			if (!userId) {
				reply.status(401);
				return { error: "Unauthorized" };
			}

			logger.info({ tenantId, id, userId }, "Getting conversation");

			const conversation = await conversationService.getConversationWithMessages(
				id,
				tenantId,
				userId,
			);

			if (!conversation) {
				reply.status(404);
				return { error: "Conversation not found" };
			}

			return {
				conversation: {
					...conversation,
					createdAt: conversation.createdAt.toISOString(),
					updatedAt: conversation.updatedAt.toISOString(),
					messages: conversation.messages.map((m) => ({
						...m,
						createdAt: m.createdAt.toISOString(),
					})),
				},
			};
		},
	);

	app.post(
		"/conversations",
		{
			schema: {
				tags: ["conversations"],
				summary: "Create conversation",
				description: "Creates a new conversation for the authenticated user",
				body: createConversationBodySchema,
				response: {
					201: {
						type: "object",
						properties: {
							conversation: conversationResponseSchema,
						},
					},
					400: errorResponseSchema,
					401: errorResponseSchema,
				},
			},
			preHandler: [createAuthHook()],
		},
		async (req, reply) => {
			const body = req.body as CreateConversationBody;
			const userId = req.user?.userId;

			if (!userId) {
				reply.status(401);
				return { error: "Unauthorized" };
			}

			if (!body.tenantId) {
				reply.status(400);
				return { error: "Missing tenantId" };
			}

			logger.info({ tenantId: body.tenantId, userId, title: body.title }, "Creating conversation");

			const conversation = await conversationService.createConversation({
				tenantId: body.tenantId,
				userId,
				title: body.title,
			});

			reply.status(201);
			return {
				conversation: {
					...conversation,
					createdAt: conversation.createdAt.toISOString(),
					updatedAt: conversation.updatedAt.toISOString(),
				},
			};
		},
	);

	app.put(
		"/conversations/:tenantId/:id",
		{
			schema: {
				tags: ["conversations"],
				summary: "Update conversation",
				description: "Updates a conversation title",
				params: {
					type: "object",
					properties: {
						tenantId: { type: "string" },
						id: { type: "string" },
					},
					required: ["tenantId", "id"],
				},
				body: updateConversationBodySchema,
				response: {
					200: {
						type: "object",
						properties: {
							conversation: conversationResponseSchema,
						},
					},
					401: errorResponseSchema,
					404: errorResponseSchema,
				},
			},
			preHandler: [createAuthHook(), createTenantValidatorHook()],
		},
		async (req, reply) => {
			const { tenantId, id } = req.params as { tenantId: string; id: string };
			const body = req.body as UpdateConversationBody;
			const userId = req.user?.userId;

			if (!userId) {
				reply.status(401);
				return { error: "Unauthorized" };
			}

			logger.info({ tenantId, id, userId, title: body.title }, "Updating conversation");

			const conversation = await conversationService.updateConversationTitle(
				id,
				tenantId,
				userId,
				body.title || "",
			);

			if (!conversation) {
				reply.status(404);
				return { error: "Conversation not found" };
			}

			return {
				conversation: {
					...conversation,
					createdAt: conversation.createdAt.toISOString(),
					updatedAt: conversation.updatedAt.toISOString(),
				},
			};
		},
	);

	app.delete(
		"/conversations/:tenantId/:id",
		{
			schema: {
				tags: ["conversations"],
				summary: "Delete conversation",
				description: "Deletes a conversation and all its messages",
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
					401: errorResponseSchema,
					404: errorResponseSchema,
				},
			},
			preHandler: [createAuthHook(), createTenantValidatorHook()],
		},
		async (req, reply) => {
			const { tenantId, id } = req.params as { tenantId: string; id: string };
			const userId = req.user?.userId;

			if (!userId) {
				reply.status(401);
				return { error: "Unauthorized" };
			}

			logger.info({ tenantId, id, userId }, "Deleting conversation");

			const deleted = await conversationService.deleteConversation(id, tenantId, userId);

			if (!deleted) {
				reply.status(404);
				return { error: "Conversation not found" };
			}

			return { message: "Conversation deleted" };
		},
	);

	app.post(
		"/conversations/:tenantId/:id/messages",
		{
			schema: {
				tags: ["conversations"],
				summary: "Add message to conversation",
				description: "Adds a new message to an existing conversation",
				params: {
					type: "object",
					properties: {
						tenantId: { type: "string" },
						id: { type: "string" },
					},
					required: ["tenantId", "id"],
				},
				body: addMessageBodySchema,
				response: {
					201: {
						type: "object",
						properties: {
							message: messageResponseSchema,
						},
					},
					401: errorResponseSchema,
					404: errorResponseSchema,
				},
			},
			preHandler: [createAuthHook(), createTenantValidatorHook()],
		},
		async (req, reply) => {
			const { tenantId, id } = req.params as { tenantId: string; id: string };
			const body = req.body as AddMessageBody;
			const userId = req.user?.userId;

			if (!userId) {
				reply.status(401);
				return { error: "Unauthorized" };
			}

			const conversation = await conversationService.getConversationForUser(id, tenantId, userId);

			if (!conversation) {
				reply.status(404);
				return { error: "Conversation not found" };
			}

			logger.info({ tenantId, conversationId: id, userId, role: body.role }, "Adding message");

			const message = await conversationService.addMessage({
				conversationId: id,
				role: body.role,
				content: body.content,
				type: body.type,
				html: body.html,
				template: body.template,
				subject: body.subject,
				summary: body.summary,
				props: body.props as InputJsonValue,
				blocks: body.blocks as InputJsonValue,
				tokenUsage: body.tokenUsage as InputJsonValue,
				imageContent: body.imageContent as InputJsonValue,
				videoContent: body.videoContent as InputJsonValue,
				attachments: body.attachments as InputJsonValue,
			});

			reply.status(201);
			return {
				message: {
					...message,
					createdAt: message.createdAt.toISOString(),
				},
			};
		},
	);
}

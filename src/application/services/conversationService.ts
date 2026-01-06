import { prisma, type Conversation, type ConversationMessage } from "@/infra/prisma";
import { Prisma } from "../../../generated/prisma/client";

type InputJsonValue = Prisma.InputJsonValue;

export interface CreateConversationInput {
	tenantId: string;
	userId: string;
	title?: string;
}

export interface CreateMessageInput {
	conversationId: string;
	role: "user" | "assistant";
	content: string;
	type?: "email" | "conversation" | "subscription_error" | "image" | "video";
	html?: string;
	template?: string;
	subject?: string;
	summary?: string;
	props?: InputJsonValue;
	blocks?: InputJsonValue;
	tokenUsage?: InputJsonValue;
	imageContent?: InputJsonValue;
	videoContent?: InputJsonValue;
	attachments?: InputJsonValue;
}

export interface ConversationWithMessages extends Conversation {
	messages: ConversationMessage[];
}

export interface ConversationListItem {
	id: string;
	title: string | null;
	createdAt: Date;
	updatedAt: Date;
	lastMessage?: {
		content: string;
		createdAt: Date;
	};
}

export class ConversationService {
	async getConversation(id: string): Promise<Conversation | null> {
		return prisma.conversation.findUnique({
			where: { id },
		});
	}

	async getConversationForUser(
		id: string,
		tenantId: string,
		userId: string,
	): Promise<Conversation | null> {
		return prisma.conversation.findFirst({
			where: { id, tenantId, userId },
		});
	}

	async getConversationWithMessages(
		id: string,
		tenantId: string,
		userId: string,
	): Promise<ConversationWithMessages | null> {
		return prisma.conversation.findFirst({
			where: { id, tenantId, userId },
			include: {
				messages: {
					orderBy: { createdAt: "asc" },
				},
			},
		});
	}

	async listConversationsForUser(
		tenantId: string,
		userId: string,
		options?: {
			offset?: number;
			limit?: number;
		},
	): Promise<{
		conversations: ConversationListItem[];
		total: number;
		offset: number;
		limit: number;
	}> {
		const offset = options?.offset ?? 0;
		const limit = options?.limit ?? 10;

		const [conversations, total] = await Promise.all([
			prisma.conversation.findMany({
				where: { tenantId, userId },
				orderBy: { updatedAt: "desc" },
				skip: offset,
				take: limit,
				include: {
					messages: {
						orderBy: { createdAt: "desc" },
						take: 1,
						select: {
							content: true,
							createdAt: true,
						},
					},
				},
			}),
			prisma.conversation.count({
				where: { tenantId, userId },
			}),
		]);

		return {
			conversations: conversations.map((c) => ({
				id: c.id,
				title: c.title,
				createdAt: c.createdAt,
				updatedAt: c.updatedAt,
				lastMessage: c.messages[0]
					? {
							content: c.messages[0].content,
							createdAt: c.messages[0].createdAt,
						}
					: undefined,
			})),
			total,
			offset,
			limit,
		};
	}

	async createConversation(input: CreateConversationInput): Promise<Conversation> {
		return prisma.conversation.create({
			data: {
				tenantId: input.tenantId,
				userId: input.userId,
				title: input.title,
			},
		});
	}

	async updateConversationTitle(
		id: string,
		tenantId: string,
		userId: string,
		title: string,
	): Promise<Conversation | null> {
		const existing = await this.getConversationForUser(id, tenantId, userId);
		if (!existing) {
			return null;
		}

		return prisma.conversation.update({
			where: { id },
			data: { title },
		});
	}

	async deleteConversation(id: string, tenantId: string, userId: string): Promise<boolean> {
		const existing = await this.getConversationForUser(id, tenantId, userId);
		if (!existing) {
			return false;
		}

		await prisma.conversation.delete({
			where: { id },
		});

		return true;
	}

	async addMessage(input: CreateMessageInput): Promise<ConversationMessage> {
		const message = await prisma.conversationMessage.create({
			data: {
				conversationId: input.conversationId,
				role: input.role,
				content: input.content,
				type: input.type,
				html: input.html,
				template: input.template,
				subject: input.subject,
				summary: input.summary,
				props: input.props,
				blocks: input.blocks,
				tokenUsage: input.tokenUsage,
				imageContent: input.imageContent,
				videoContent: input.videoContent,
				attachments: input.attachments,
			},
		});

		await prisma.conversation.update({
			where: { id: input.conversationId },
			data: { updatedAt: new Date() },
		});

		const conversation = await prisma.conversation.findUnique({
			where: { id: input.conversationId },
		});

		if (conversation && !conversation.title && input.role === "user") {
			const title =
				input.content.length > 50 ? input.content.substring(0, 47) + "..." : input.content;
			await prisma.conversation.update({
				where: { id: input.conversationId },
				data: { title },
			});
		}

		return message;
	}

	async getMessages(
		conversationId: string,
		options?: {
			offset?: number;
			limit?: number;
		},
	): Promise<{ messages: ConversationMessage[]; offset: number; limit: number }> {
		const offset = options?.offset ?? 0;
		const limit = options?.limit ?? 100;

		const messages = await prisma.conversationMessage.findMany({
			where: { conversationId },
			orderBy: { createdAt: "asc" },
			skip: offset,
			take: limit,
		});

		return {
			messages,
			offset,
			limit,
		};
	}
}

export const conversationService = new ConversationService();

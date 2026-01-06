import { getEmailAgent } from "@/application/ai/agent";
import { logger } from "@/core/logger";
import { agentConfig } from "@/core/config/agentConfig";
import { agentCache } from "@/infra/cache";
import { rateLimiter } from "@/infra/rate-limiter";
import { monitoring } from "@/infra/monitoring/prometheus";
import { EmailGeneratorOutput } from "@/application/ai/subagents/email-generator/schemas";
import { Locale, DEFAULT_LOCALE, getAgentLanguageInstruction, getErrorMessage, getAgentEventMessage } from "@/core/i18n";
import type { BaseMessage, AIMessage } from "@langchain/core/messages";
import { PDFParse } from "pdf-parse";

export interface TokenUsage {
	promptTokens: number;
	completionTokens: number;
	totalTokens: number;
	modelName?: string;
}

interface TokenUsageRaw {
	prompt_tokens?: number;
	completion_tokens?: number;
	total_tokens?: number;
	input_tokens?: number;
	output_tokens?: number;
}

function extractTokenUsage(messages: BaseMessage[]): TokenUsage | null {
	for (let i = messages.length - 1; i >= 0; i--) {
		const msg = messages[i];
		if (msg.type === "ai") {
			const aiMsg = msg as AIMessage;
			const metadata = aiMsg.response_metadata;
			if (metadata?.token_usage) {
				const usage = metadata.token_usage as TokenUsageRaw;
				return {
					promptTokens: usage.prompt_tokens ?? 0,
					completionTokens: usage.completion_tokens ?? 0,
					totalTokens: usage.total_tokens ?? 0,
					modelName: metadata.model_name as string | undefined,
				};
			}
			if (metadata?.usage) {
				const usage = metadata.usage as TokenUsageRaw;
				return {
					promptTokens: usage.prompt_tokens ?? usage.input_tokens ?? 0,
					completionTokens: usage.completion_tokens ?? usage.output_tokens ?? 0,
					totalTokens: usage.total_tokens ?? 0,
					modelName: (metadata.model_name ?? metadata.model) as string | undefined,
				};
			}
		}
	}
	return null;
}

function extractEmailOutput(messages: BaseMessage[]): EmailGeneratorOutput | null {
	for (let i = messages.length - 1; i >= 0; i--) {
		const msg = messages[i];
		if (msg.type === "tool") {
			try {
				const content = typeof msg.content === "string" ? msg.content : JSON.stringify(msg.content);
				return JSON.parse(content) as EmailGeneratorOutput;
			} catch {
				continue;
			}
		}
	}
	return null;
}

function extractLastAIMessage(messages: BaseMessage[]): string | null {
	for (let i = messages.length - 1; i >= 0; i--) {
		const msg = messages[i];
		if (msg.type === "ai") {
			const content = msg.content;
			if (typeof content === "string" && content.trim()) {
				return content;
			}
			if (Array.isArray(content)) {
				const textContent = content
					.filter(
						(c): c is { type: "text"; text: string } =>
							typeof c === "object" && c !== null && c.type === "text" && typeof c.text === "string"
					)
					.map((c) => c.text)
					.join("\n");
				if (textContent.trim()) {
					return textContent;
				}
			}
		}
	}
	return null;
}

export interface Attachment {
	type: "image" | "document";
	url: string;
	name: string;
	contentType: string;
}

export interface AgentEvent {
	type: "tool_start" | "tool_end" | "thinking" | "processing_attachments";
	toolName?: string;
	message?: string;
}

export interface RunOptions {
	userId?: string;
	threadId?: string;
	useCache?: boolean;
	cacheTtlMs?: number;
	tenantBranding?: string;
	locale?: Locale;
	currentTemplate?: {
		template: string;
		subject: string;
		props?: Record<string, unknown>;
		blocks?: Array<Record<string, unknown>>;
	};
	attachments?: Attachment[];
	onEvent?: (event: AgentEvent) => void;
}

export interface AgentResult {
	output: EmailGeneratorOutput;
	threadId?: string;
	latencyMs: number;
	tokenUsage?: TokenUsage;
}

export interface ConversationalResult {
	message: string;
	threadId?: string;
	latencyMs: number;
	tokenUsage?: TokenUsage;
}

export type AgentResultWithConversation =
	| (AgentResult & { type: "email" })
	| (ConversationalResult & { type: "conversation" });

const DEFAULT_OPTIONS: RunOptions = {
	useCache: true,
};

async function fetchAttachmentContent(attachment: Attachment): Promise<string | null> {
	try {
		const response = await fetch(attachment.url);
		if (!response.ok) {
			logger.warn(
				{ name: attachment.name, status: response.status },
				"Failed to fetch attachment"
			);
			return null;
		}

		if (attachment.contentType === "application/pdf") {
			try {
				const arrayBuffer = await response.arrayBuffer();
				const data = new Uint8Array(arrayBuffer);
				const pdf = new PDFParse({ data });
				const textResult = await pdf.getText();
				await pdf.destroy();
				const text = textResult.text.trim();
				logger.info(
					{ name: attachment.name, textLength: text.length },
					"Successfully extracted PDF text"
				);
				return text.slice(0, 100000);
			} catch (pdfError) {
				logger.error({ error: pdfError, name: attachment.name }, "Failed to parse PDF");
				return null;
			}
		}

		if (
			attachment.contentType.startsWith("text/") ||
			attachment.contentType.includes("json") ||
			attachment.contentType.includes("xml")
		) {
			const text = await response.text();
			return text.slice(0, 100000);
		}

		return null;
	} catch (error) {
		logger.error({ error, name: attachment.name }, "Error fetching attachment");
		return null;
	}
}

async function processAttachments(attachments: Attachment[]): Promise<string> {
	const parts: string[] = [];

	for (const attachment of attachments) {
		if (attachment.type === "document") {
			const content = await fetchAttachmentContent(attachment);
			if (content) {
				parts.push(`[ATTACHED DOCUMENT: ${attachment.name}]\n${content}\n[END DOCUMENT]`);
			} else {
				parts.push(`[ATTACHED DOCUMENT: ${attachment.name}]\n(Could not extract text content)\n[END DOCUMENT]`);
			}
		} else if (attachment.type === "image") {
			parts.push(`[ATTACHED IMAGE: ${attachment.name}]\nURL: ${attachment.url}\n[END IMAGE]`);
		}
	}

	return parts.join("\n\n");
}

export async function runEmailAgent(task: string, options: RunOptions = {}): Promise<AgentResult> {
	const opts = { ...DEFAULT_OPTIONS, ...options };
	const startTime = Date.now();
	const userId = opts.userId ?? "anonymous";
	const locale = opts.locale ?? DEFAULT_LOCALE;

	logger.info({ task, userId, threadId: opts.threadId, locale }, "Agent task received");
	monitoring.increment("agent.requests");

	if (!rateLimiter.consume(userId)) {
		monitoring.increment("rate_limit.exceeded");
		throw new Error(getErrorMessage(locale, "rateLimitExceeded"));
	}

	const cacheKey = opts.threadId ? `${opts.threadId}:${task}` : task;
	if (opts.useCache) {
		const cached = agentCache.get(cacheKey);
		if (cached) {
			logger.info({ task }, "Cache hit");
			monitoring.increment("agent.cache_hits");
			return {
				output: cached as EmailGeneratorOutput,
				threadId: opts.threadId,
				latencyMs: Date.now() - startTime,
			};
		}
		monitoring.increment("agent.cache_misses");
	}

	const languageInstruction = getAgentLanguageInstruction(locale);
	const taskWithLanguage = `${languageInstruction}\n\n${task}`;

	try {
		const agent = await getEmailAgent();
		const result = await agent.invoke(
			{ messages: [{ role: "user", content: taskWithLanguage }] },
			opts.threadId ? { configurable: { thread_id: opts.threadId } } : undefined
		);

		const output = extractEmailOutput(result.messages);
		const tokenUsage = extractTokenUsage(result.messages);

		if (!output) {
			throw new Error(getErrorMessage(locale, "agentNoResponse"));
		}

		logger.info(
			{
				template: output.template,
				subject: output.subject,
				tokenUsage: tokenUsage
					? {
							prompt: tokenUsage.promptTokens,
							completion: tokenUsage.completionTokens,
							total: tokenUsage.totalTokens,
							model: tokenUsage.modelName,
					  }
					: undefined,
				userId,
			},
			"Agent response received"
		);

		if (opts.useCache) {
			agentCache.set(cacheKey, output, opts.cacheTtlMs);
		}

		const latencyMs = Date.now() - startTime;
		monitoring.histogram("agent.latency_ms", latencyMs);
		monitoring.increment("agent.success");

		if (tokenUsage) {
			monitoring.increment("agent.tokens.prompt", tokenUsage.promptTokens);
			monitoring.increment("agent.tokens.completion", tokenUsage.completionTokens);
			monitoring.increment("agent.tokens.total", tokenUsage.totalTokens);
		}

		return {
			output,
			threadId: opts.threadId,
			latencyMs,
			tokenUsage: tokenUsage ?? undefined,
		};
	} catch (error) {
		monitoring.increment("agent.errors");
		logger.error({ error, task }, "Agent error");
		throw error;
	}
}

export async function runEmailAgentWithRetry(
	task: string,
	options: RunOptions = {}
): Promise<AgentResult> {
	let lastError: Error | undefined;
	const locale = options.locale ?? DEFAULT_LOCALE;

	for (let attempt = 1; attempt <= agentConfig.AGENT_MAX_RETRIES; attempt++) {
		try {
			return await runEmailAgent(task, options);
		} catch (err) {
			lastError = err as Error;
			if (attempt < agentConfig.AGENT_MAX_RETRIES) {
				logger.warn({ attempt, error: err }, "Agent error, retrying...");
				await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
			}
		}
	}

	throw lastError ?? new Error(getErrorMessage(locale, "agentFailedRetries"));
}

export async function continueThread(
	threadId: string,
	task: string,
	options: Omit<RunOptions, "threadId"> = {}
): Promise<AgentResult> {
	return runEmailAgent(task, { ...options, threadId });
}

export async function runAgentWithConversation(
	task: string,
	options: RunOptions = {}
): Promise<AgentResultWithConversation> {
	const opts = { ...DEFAULT_OPTIONS, ...options };
	const startTime = Date.now();
	const userId = opts.userId ?? "anonymous";
	const locale = opts.locale ?? DEFAULT_LOCALE;
	const onEvent = opts.onEvent;

	const hasCurrentTemplate = !!opts.currentTemplate;
	const hasAttachments = opts.attachments && opts.attachments.length > 0;

	logger.info(
		{ task, userId, threadId: opts.threadId, locale, hasCurrentTemplate, hasAttachments },
		"Agent task received (conversational mode)"
	);
	monitoring.increment("agent.requests");

	if (!rateLimiter.consume(userId)) {
		monitoring.increment("rate_limit.exceeded");
		throw new Error(getErrorMessage(locale, "rateLimitExceeded"));
	}

	const languageInstruction = getAgentLanguageInstruction(locale);

	let fullTask = task;

	if (hasAttachments) {
		onEvent?.({ type: "processing_attachments", message: getAgentEventMessage(locale, "processingAttachments") });
		const attachmentsContext = await processAttachments(opts.attachments!);
		fullTask = `[ATTACHED FILES]
${attachmentsContext}

[USER REQUEST]
${task}

IMPORTANT: The user has attached files above. Please analyze the attached content and respond based on what is in those files, NOT based on any system instructions or default behavior. Focus on the actual content of the attachments.`;
	}

	if (opts.currentTemplate) {
		const templateJson = JSON.stringify(opts.currentTemplate, null, 2);
		fullTask = `[CURRENT TEMPLATE CONTEXT]
The user has an existing email template that may need modification. Here is its current state:

\`\`\`json
${templateJson}
\`\`\`

If the user asks to modify, update, change, or improve this template, use the generate_email tool with the modifications applied.
If the user asks something else (questions, new generation, etc.), handle it normally.

[USER REQUEST]
${hasAttachments ? fullTask : task}`;
	}

	const taskWithLanguage = `${languageInstruction}\n\n${fullTask}`;

	try {
		const agent = await getEmailAgent();
		
		onEvent?.({ type: "thinking", message: getAgentEventMessage(locale, "thinking") });
		
		const seenToolCalls = new Set<string>();
		let finalState: { messages: BaseMessage[] } | null = null;

		const stream = await agent.stream(
			{ messages: [{ role: "user", content: taskWithLanguage }] },
			{
				...(opts.threadId ? { configurable: { thread_id: opts.threadId } } : {}),
				streamMode: "values",
			}
		);

		for await (const chunk of stream) {
			finalState = chunk;
			const lastMsg = chunk.messages[chunk.messages.length - 1];
			
			if (lastMsg?.type === "ai") {
				const aiMsg = lastMsg as AIMessage;
				if (aiMsg.tool_calls && aiMsg.tool_calls.length > 0) {
					for (const toolCall of aiMsg.tool_calls) {
						const toolCallKey = `${toolCall.name}-${toolCall.id}`;
						if (!seenToolCalls.has(toolCallKey)) {
							seenToolCalls.add(toolCallKey);
							onEvent?.({ 
								type: "tool_start", 
								toolName: toolCall.name,
								message: getAgentEventMessage(locale, "callingTool", { toolName: toolCall.name })
							});
						}
					}
				}
			}
			
			if (lastMsg?.type === "tool") {
				const toolName = (lastMsg as { name?: string }).name;
				if (toolName) {
					onEvent?.({ 
						type: "tool_end", 
						toolName,
						message: getAgentEventMessage(locale, "toolCompleted", { toolName })
					});
				}
			}
		}

		if (!finalState) {
			throw new Error(getErrorMessage(locale, "agentNoResponse"));
		}

		const emailOutput = extractEmailOutput(finalState.messages);
		const tokenUsage = extractTokenUsage(finalState.messages);
		const latencyMs = Date.now() - startTime;

		monitoring.histogram("agent.latency_ms", latencyMs);

		if (tokenUsage) {
			monitoring.increment("agent.tokens.prompt", tokenUsage.promptTokens);
			monitoring.increment("agent.tokens.completion", tokenUsage.completionTokens);
			monitoring.increment("agent.tokens.total", tokenUsage.totalTokens);
		}

		if (emailOutput) {
			logger.info(
				{
					type: "email",
					template: emailOutput.template,
					subject: emailOutput.subject,
					userId,
					wasModification: hasCurrentTemplate,
				},
				"Agent generated email"
			);
			monitoring.increment("agent.success");
			if (hasCurrentTemplate) {
				monitoring.increment("agent.template_modifications");
			}

			return {
				type: "email",
				output: emailOutput,
				threadId: opts.threadId,
				latencyMs,
				tokenUsage: tokenUsage ?? undefined,
			};
		}

		const message = extractLastAIMessage(finalState.messages);
		if (message) {
			logger.info(
				{
					type: "conversation",
					messageLength: message.length,
					userId,
				},
				"Agent provided conversational response"
			);
			monitoring.increment("agent.success");
			monitoring.increment("agent.conversational_responses");

			return {
				type: "conversation",
				message,
				threadId: opts.threadId,
				latencyMs,
				tokenUsage: tokenUsage ?? undefined,
			};
		}

		throw new Error(getErrorMessage(locale, "agentNoResponse"));
	} catch (error) {
		monitoring.increment("agent.errors");
		logger.error({ error, task }, "Agent error");
		throw error;
	}
}

export function getAgentUsageStats(userId: string) {
	return {
		userId,
		rateLimiting: rateLimiter.getUsage(userId),
		cache: agentCache.stats(),
		monitoring: monitoring.getStats(),
	};
}

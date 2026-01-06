import type { AIMessage } from "@langchain/core/messages";
import type { z } from "zod";
import { logger } from "@/core/logger";

export function extractTextContent(response: AIMessage): string {
	if (typeof response.content === "string") {
		return response.content;
	}

	if (Array.isArray(response.content)) {
		const textParts = response.content
			.filter(
				(part): part is { type: "text"; text: string } =>
					typeof part === "object" && part !== null && "type" in part && part.type === "text",
			)
			.map((part) => part.text);
		return textParts.join("");
	}

	throw new Error("Unexpected response content format");
}

export function cleanJsonCodeBlock(content: string): string {
	let cleaned = content.trim();

	if (cleaned.startsWith("```json")) {
		cleaned = cleaned.slice(7);
	} else if (cleaned.startsWith("```")) {
		cleaned = cleaned.slice(3);
	}

	if (cleaned.endsWith("```")) {
		cleaned = cleaned.slice(0, -3);
	}

	return cleaned.trim();
}

export interface ParseOptions<T> {
	schema: z.ZodSchema<T>;
	fallback?: (parsed: Record<string, unknown>) => T;
	context?: string;
}

export function parseJsonResponse<T>(content: string, options: ParseOptions<T>): T {
	const cleaned = cleanJsonCodeBlock(content);

	let parsed: unknown;
	try {
		parsed = JSON.parse(cleaned);
	} catch (parseError) {
		logger.error(
			{ content: cleaned.substring(0, 500), parseError, context: options.context },
			"Failed to parse JSON response",
		);
		throw new Error(`Failed to parse model response as JSON: ${String(parseError)}`);
	}

	const validationResult = options.schema.safeParse(parsed);

	if (!validationResult.success) {
		logger.error(
			{ parsed, errors: validationResult.error.issues, context: options.context },
			"Schema validation failed",
		);

		if (options.fallback) {
			const fallback = options.fallback(parsed as Record<string, unknown>);
			logger.warn({ fallback, context: options.context }, "Using fallback value");
			return fallback;
		}

		throw new Error(`Schema validation failed: ${validationResult.error.message}`);
	}

	return validationResult.data;
}

export function tryParseJsonResponse<T>(
	content: string,
	schema: z.ZodSchema<T>,
): { success: true; data: T } | { success: false; error: string } {
	try {
		const data = parseJsonResponse(content, { schema });
		return { success: true, data };
	} catch (error) {
		return { success: false, error: String(error) };
	}
}

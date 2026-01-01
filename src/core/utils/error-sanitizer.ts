import { logger } from "@/core/logger";

const SAFE_ERROR_PATTERNS = [
	/^invalid (url|email|format|input|request)/i,
	/^missing (required |)field/i,
	/^(url|email|field) is required/i,
	/^validation failed/i,

	/^rate limit exceeded/i,
	/^too many requests/i,
	/^quota exceeded/i,

	/^unauthorized/i,
	/^forbidden/i,
	/^access denied/i,
	/^token expired/i,
	/^invalid token/i,

	/^not found/i,
	/^resource not found/i,
	/^already exists/i,

	/^content (blocked|rejected|flagged)/i,
	/^inappropriate content/i,

	/^subscription (required|expired|inactive)/i,
	/^insufficient (credits|quota|tokens)/i,
];

const SENSITIVE_ERROR_PATTERNS = [
	/prisma|postgres|mysql|sqlite|mongodb|database|db error/i,
	/unique constraint|foreign key|deadlock/i,
	/connection (refused|reset|timeout)/i,

	/enoent|eperm|eacces|file not found|path/i,

	/econnrefused|econnreset|etimedout|ehostunreach/i,
	/dns|getaddrinfo|socket hang up/i,

	/out of memory|heap|stack/i,
	/segfault|core dump/i,

	/api[_-]?key|secret|password|credential|token/i,
	/vault|env|config/i,

	/\/src\/|\/node_modules\/|\.ts:|\.js:/i,
	/at\s+\w+\s+\(/i,

	/internal server|unhandled|unexpected/i,
	/redis|rabbitmq|kafka|queue/i,

	/openai|langchain|llm|model|prompt/i,
	/rate_limit_exceeded.*openai/i,
];

const ERROR_CODE_MAP: Record<string, string> = {
	P2002: "A record with this value already exists",
	P2025: "Record not found",
	P2003: "Invalid reference",

	ECONNREFUSED: "Service temporarily unavailable",
	ETIMEDOUT: "Request timed out",
	ENOTFOUND: "Service temporarily unavailable",
};

export interface SanitizeErrorOptions {
	fallbackMessage?: string;
	logOriginal?: boolean;
	context?: Record<string, unknown>;
}

export function sanitizeError(error: unknown, options: SanitizeErrorOptions = {}): string {
	const {
		fallbackMessage = "An unexpected error occurred. Please try again.",
		logOriginal = true,
		context = {},
	} = options;

	let message: string;
	let code: string | undefined;

	if (error instanceof Error) {
		message = error.message;
		code = (error as Error & { code?: string }).code;
	} else if (typeof error === "string") {
		message = error;
	} else if (error && typeof error === "object" && "message" in error) {
		message = String((error as { message: unknown }).message);
		code = (error as { code?: string }).code;
	} else {
		message = "Unknown error";
	}

	if (logOriginal) {
		logger.debug({ originalError: message, code, ...context }, "Sanitizing error for client");
	}

	if (code && ERROR_CODE_MAP[code]) {
		return ERROR_CODE_MAP[code];
	}

	for (const pattern of SENSITIVE_ERROR_PATTERNS) {
		if (pattern.test(message)) {
			logger.warn(
				{ pattern: pattern.source, ...context },
				"Blocked sensitive error from client exposure",
			);
			return fallbackMessage;
		}
	}

	for (const pattern of SAFE_ERROR_PATTERNS) {
		if (pattern.test(message)) {
			return message.slice(0, 200);
		}
	}

	return fallbackMessage;
}

export function createSafeErrorResponse(
	error: unknown,
	fallbackMessage?: string,
	context?: Record<string, unknown>,
): { error: string } {
	return {
		error: sanitizeError(error, { fallbackMessage, context }),
	};
}

export function isOperationalError(error: unknown): boolean {
	if (!(error instanceof Error)) return false;

	const message = error.message;
	return SAFE_ERROR_PATTERNS.some((pattern) => pattern.test(message));
}

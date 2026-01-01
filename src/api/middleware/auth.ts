import { FastifyRequest, FastifyReply } from "fastify";
import { identityClient, type IdentityUser } from "@/infra/identity";
import { logger } from "@/core/logger";
import { Locale, getErrorMessage } from "@/core/i18n";
import { appConfig } from "@/core/config/appConfig";

declare module "fastify" {
	interface FastifyRequest {
		user?: IdentityUser;
	}
}

/**
 * Truncates an ID for safe logging.
 * Shows first 4 and last 4 characters to allow identification without full exposure.
 */
function truncateIdForLog(id: string | undefined): string {
	if (!id) return "unknown";
	if (id.length <= 12) return id.slice(0, 4) + "...";
	return `${id.slice(0, 4)}...${id.slice(-4)}`;
}

function extractAuthToken(request: FastifyRequest): { token: string | null; error?: string } {
	const authHeader = request.headers.authorization;

	if (authHeader) {
		if (!authHeader.startsWith("Bearer ")) {
			logger.warn("Authorization header missing Bearer prefix");
			return {
				token: null,
				error: "Authorization header must use Bearer scheme",
			};
		}

		const token = authHeader.slice(7).trim();

		if (!token) {
			return { token: null, error: "Bearer token is empty" };
		}

		return { token };
	}

	const queryToken = (request.query as { token?: string })?.token;
	if (queryToken && typeof queryToken === "string" && queryToken.trim()) {
		return { token: queryToken.trim() };
	}

	return { token: null };
}

function validateRequestOrigin(request: FastifyRequest): boolean {
	if (appConfig.NODE_ENV === "development") {
		return true;
	}

	const method = request.method.toUpperCase();
	if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
		return true;
	}

	const origin = request.headers.origin;
	const referer = request.headers.referer;

	if (!origin && !referer) {
		return true;
	}

	const allowedOrigins = appConfig.CORS_ORIGIN.split(",").map((o) => o.trim().toLowerCase());

	if (allowedOrigins.includes("*")) {
		return true;
	}

	if (origin) {
		const originLower = origin.toLowerCase();
		if (
			allowedOrigins.some((allowed) => originLower === allowed || originLower.startsWith(allowed))
		) {
			return true;
		}
	}

	if (referer) {
		try {
			const refererUrl = new URL(referer);
			const refererOrigin = refererUrl.origin.toLowerCase();
			if (allowedOrigins.some((allowed) => refererOrigin === allowed)) {
				return true;
			}
		} catch {
			// Invalid referer URL
		}
	}

	logger.warn({ origin, referer, allowedOrigins }, "Request origin/referer not in allowed list");
	return false;
}

export async function authMiddleware(request: FastifyRequest, reply: FastifyReply): Promise<void> {
	const locale = ((request.body as { locale?: string })?.locale as Locale) ?? "en-US";

	if (!validateRequestOrigin(request)) {
		reply.status(403).send({
			error: getErrorMessage(locale, "accessDenied"),
		});
		return;
	}

	const { token: authToken, error: tokenError } = extractAuthToken(request);

	if (tokenError) {
		reply.status(401).send({
			error: tokenError,
		});
		return;
	}

	if (!authToken) {
		logger.warn("Missing authorization header");
		reply.status(401).send({
			error: getErrorMessage(locale, "missingAuthorization"),
		});
		return;
	}

	const user = await identityClient.verifyToken(authToken);

	if (!user) {
		logger.warn("Token verification failed");
		reply.status(401).send({
			error: getErrorMessage(locale, "unauthorized"),
		});
		return;
	}

	request.user = user;
	logger.debug(
		{
			userId: truncateIdForLog(user.userId),
			tenantId: truncateIdForLog(user.tenantId),
		},
		"User authenticated",
	);
}

export function createAuthHook() {
	return async (request: FastifyRequest, reply: FastifyReply) => {
		await authMiddleware(request, reply);
	};
}

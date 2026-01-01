import { FastifyRequest, FastifyReply } from "fastify";
import { identityClient, type IdentityUser } from "@/infra/identity";
import { logger } from "@/core/logger";
import { Locale, getErrorMessage } from "@/core/i18n";

declare module "fastify" {
	interface FastifyRequest {
		user?: IdentityUser;
	}
}

function extractAuthToken(request: FastifyRequest): string | null {
	const authHeader = request.headers.authorization;
	if (authHeader) {
		const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : authHeader;
		return token;
	}

	const queryToken = (request.query as { token?: string })?.token;
	if (queryToken) {
		return queryToken;
	}

	return null;
}

export async function authMiddleware(request: FastifyRequest, reply: FastifyReply): Promise<void> {
	const locale = ((request.body as { locale?: string })?.locale as Locale) ?? "en-US";
	const authToken = extractAuthToken(request);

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
	logger.debug({ userId: user.userId, tenantId: user.tenantId }, "User authenticated");
}

export function createAuthHook() {
	return async (request: FastifyRequest, reply: FastifyReply) => {
		await authMiddleware(request, reply);
	};
}

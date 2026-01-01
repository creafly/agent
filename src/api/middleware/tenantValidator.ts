import { FastifyRequest, FastifyReply } from "fastify";
import { identityClient } from "@/infra/identity";
import { logger } from "@/core/logger";
import { Locale, getErrorMessage } from "@/core/i18n";

function extractAuthToken(request: FastifyRequest): string | null {
	const authHeader = request.headers.authorization;
	if (!authHeader) {
		return null;
	}

	const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : authHeader;

	return token;
}

export async function tenantValidatorMiddleware(
	request: FastifyRequest,
	reply: FastifyReply
): Promise<void> {
	const locale = ((request.body as { locale?: string })?.locale as Locale) ?? "en-US";

	const params = request.params as { tenantId?: string };
	const tenantId = params.tenantId;

	if (!tenantId) {
		return;
	}

	const authToken = extractAuthToken(request);

	if (!authToken) {
		logger.warn("Missing authorization header for tenant validation");
		reply.status(401).send({
			error: getErrorMessage(locale, "missingAuthorization"),
		});
		return;
	}

	const validationResult = await identityClient.validateTenantAccess(authToken, tenantId);

	if (!validationResult.valid) {
		logger.warn(
			{ tenantId, reason: validationResult.reason },
			"Tenant validation failed - tenant not found or inactive"
		);
		reply.status(404).send({
			error: getErrorMessage(locale, "tenantNotFound") || "Tenant not found",
		});
		return;
	}

	if (!validationResult.isMember) {
		logger.warn({ tenantId, userId: request.user?.userId }, "User is not a member of the tenant");
		reply.status(403).send({
			error: getErrorMessage(locale, "accessDenied") || "Access denied to tenant",
		});
		return;
	}

	logger.debug({ tenantId, userId: validationResult.userId }, "Tenant access validated");
}

export function createTenantValidatorHook() {
	return async (request: FastifyRequest, reply: FastifyReply) => {
		await tenantValidatorMiddleware(request, reply);
	};
}

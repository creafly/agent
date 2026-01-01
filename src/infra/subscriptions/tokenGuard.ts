import { FastifyRequest, FastifyReply } from "fastify";
import { subscriptionsClient } from "./client";
import { identityClient, type IdentityUser } from "@/infra/identity";
import { outboxRepository } from "@/infra/outbox/repository";
import type { UsageLoggedPayload } from "@/infra/outbox/types";
import { logger } from "@/core/logger";
import { monitoring } from "@/infra/monitoring/prometheus";
import type { TokenUsage } from "@/application/ai/runAgent";
import { Locale, getErrorMessage as getI18nErrorMessage } from "@/core/i18n";

declare module "fastify" {
	interface FastifyRequest {
		user?: IdentityUser;
	}
}

export interface TokenGuardOptions {
	operation: string;
	getLocale?: (body: unknown) => Locale;
	getUserId?: (body: unknown) => string | undefined;
}

export class TokenGuardError extends Error {
	public readonly statusCode: number;
	public readonly remainingTokens: number;

	constructor(message: string, statusCode: number, remainingTokens: number) {
		super(message);
		this.name = "TokenGuardError";
		this.statusCode = statusCode;
		this.remainingTokens = remainingTokens;
	}
}

function extractAuthToken(request: FastifyRequest): string | null {
	const authHeader = request.headers.authorization;
	if (!authHeader) {
		return null;
	}

	const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : authHeader;

	return token;
}

function getTokenLimitExceededMessage(locale: Locale): string {
	return getI18nErrorMessage(locale, "tokenLimitExceeded");
}

function getNoActiveSubscriptionMessage(locale: Locale): string {
	return getI18nErrorMessage(locale, "noActiveSubscription");
}

function getMissingAuthMessage(locale: Locale): string {
	return getI18nErrorMessage(locale, "missingAuthorization");
}

function getUnauthorizedMessage(locale: Locale): string {
	return getI18nErrorMessage(locale, "unauthorized");
}

async function verifyAuthentication(
	request: FastifyRequest,
	reply: FastifyReply,
	locale: Locale,
	authToken: string,
): Promise<IdentityUser | null> {
	const user = await identityClient.verifyToken(authToken);

	if (!user) {
		monitoring.increment("token_guard.auth_failed");
		logger.warn("Token verification failed via Identity service");
		reply.status(401);
		reply.send({ error: getUnauthorizedMessage(locale) });
		return null;
	}

	request.user = user;
	monitoring.increment("token_guard.auth_success");
	logger.debug({ userId: user.userId, tenantId: user.tenantId }, "User authenticated");

	return user;
}

export async function checkTokensBeforeGeneration(
	request: FastifyRequest,
	reply: FastifyReply,
	locale: Locale,
	tenantId?: string,
): Promise<{
	canProceed: boolean;
	authToken: string | null;
	user: IdentityUser | null;
}> {
	const authToken = extractAuthToken(request);

	if (!authToken) {
		logger.warn("Missing authorization header for token check");
		reply.status(401);
		reply.send({ error: getMissingAuthMessage(locale) });
		return { canProceed: false, authToken: null, user: null };
	}

	const user = await verifyAuthentication(request, reply, locale, authToken);
	if (!user) {
		return { canProceed: false, authToken, user: null };
	}

	const effectiveTenantId = tenantId ?? user.tenantId;

	const checkResult = await subscriptionsClient.checkCanGenerate(authToken, effectiveTenantId);

	const subscriptionStatus = checkResult.subscription?.status;
	const isSubscriptionValid = subscriptionStatus === "active" || subscriptionStatus === "trialing";

	if (!isSubscriptionValid && subscriptionStatus !== undefined) {
		monitoring.increment("token_guard.no_subscription");
		logger.warn(
			{ subscriptionStatus, userId: user.userId, tenantId: effectiveTenantId },
			"Token generation blocked - no active subscription",
		);
		reply.status(403);
		reply.send({
			error: getNoActiveSubscriptionMessage(locale),
			code: "NO_ACTIVE_SUBSCRIPTION",
			subscriptionStatus,
		});
		return { canProceed: false, authToken, user };
	}

	if (!checkResult.subscription && !checkResult.canGenerate) {
		monitoring.increment("token_guard.no_subscription");
		logger.warn(
			{ userId: user.userId, tenantId: effectiveTenantId },
			"Token generation blocked - no subscription found",
		);
		reply.status(403);
		reply.send({
			error: getNoActiveSubscriptionMessage(locale),
			code: "NO_ACTIVE_SUBSCRIPTION",
		});
		return { canProceed: false, authToken, user };
	}

	if (!checkResult.canGenerate) {
		monitoring.increment("token_guard.rejected");
		logger.warn(
			{
				remainingTokens: checkResult.remainingTokens,
				userId: user.userId,
				tenantId: effectiveTenantId,
			},
			"Token generation blocked - limit exceeded",
		);
		reply.status(402);
		reply.send({
			error: getTokenLimitExceededMessage(locale),
			remainingTokens: checkResult.remainingTokens,
		});
		return { canProceed: false, authToken, user };
	}

	monitoring.increment("token_guard.allowed");
	logger.debug({ userId: user.userId, tenantId: effectiveTenantId }, "Token check passed");

	return { canProceed: true, authToken, user };
}

export async function logTokenUsageAfterGeneration(
	authToken: string,
	userId: string | undefined,
	tenantId: string | undefined,
	tokenUsage: TokenUsage | undefined,
	operation: string,
): Promise<void> {
	if (!tokenUsage || tokenUsage.totalTokens <= 0) {
		logger.debug("No token usage to log");
		return;
	}

	if (!tenantId) {
		logger.warn("No tenantId provided, skipping usage logging");
		return;
	}

	const payload: UsageLoggedPayload = {
		userId: userId ?? "anonymous",
		tenantId,
		inputTokens: tokenUsage.promptTokens ?? 0,
		outputTokens: tokenUsage.completionTokens ?? 0,
		operation,
		authToken,
	};

	try {
		await outboxRepository.create("usage.logged", payload);
		logger.debug(
			{
				userId: payload.userId,
				tenantId: payload.tenantId,
				inputTokens: payload.inputTokens,
				outputTokens: payload.outputTokens,
				operation,
			},
			"Usage event queued in outbox",
		);
		monitoring.increment("token_guard.usage_logged");
	} catch (error) {
		logger.error({ error }, "Failed to queue usage event in outbox");
	}
}

export async function logTokenUsageForBackgroundJob(
	userId: string,
	tenantId: string,
	tokenUsage: { inputTokens: number; outputTokens: number; totalTokens: number; model?: string },
	operation: string,
): Promise<void> {
	if (!tokenUsage || tokenUsage.totalTokens <= 0) {
		logger.debug("No token usage to log for background job");
		return;
	}

	const payload: UsageLoggedPayload = {
		userId,
		tenantId,
		inputTokens: tokenUsage.inputTokens,
		outputTokens: tokenUsage.outputTokens,
		operation,
		authToken: "background-job",
	};

	try {
		await outboxRepository.create("usage.logged", payload);
		logger.debug(
			{
				userId,
				tenantId,
				inputTokens: payload.inputTokens,
				outputTokens: payload.outputTokens,
				operation,
			},
			"Background job usage event queued in outbox",
		);
		monitoring.increment("token_guard.background_usage_logged");
	} catch (error) {
		logger.error({ error }, "Failed to queue background job usage event in outbox");
	}
}

export function withTokenGuard<TBody extends { locale?: string; userId?: string }>(
	options: TokenGuardOptions,
	handler: (
		request: FastifyRequest,
		reply: FastifyReply,
		authToken: string,
	) => Promise<{ result: unknown; tokenUsage?: TokenUsage }>,
) {
	return async (request: FastifyRequest, reply: FastifyReply) => {
		const body = request.body as TBody;
		const locale = options.getLocale
			? options.getLocale(body)
			: ((body.locale ?? "en-US") as Locale);

		const { canProceed, authToken, user } = await checkTokensBeforeGeneration(
			request,
			reply,
			locale,
		);

		if (!canProceed || !authToken) {
			return;
		}

		const { result, tokenUsage } = await handler(request, reply, authToken);

		const userId = user?.userId ?? (options.getUserId ? options.getUserId(body) : body.userId);
		const tenantId = user?.tenantId;
		await logTokenUsageAfterGeneration(authToken, userId, tenantId, tokenUsage, options.operation);

		return result;
	};
}

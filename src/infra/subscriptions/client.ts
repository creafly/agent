import { appConfig } from "@/core/config/appConfig";
import { logger } from "@/core/logger";
import { BaseHttpClient } from "@/infra/http";

export interface CheckCanGenerateResponse {
	canGenerate: boolean;
	remainingTokens: number;
	subscription?: {
		id: string;
		status: string;
		plan: {
			name: string;
			tokenLimit: number;
		};
	};
	degraded?: boolean;
}

export interface LogUsageRequest {
	tenantId: string;
	userId: string;
	inputTokens: number;
	outputTokens: number;
}

const degradationUsage = new Map<string, { count: number; resetAt: number }>();
const DEGRADATION_WINDOW_MS = 60 * 60 * 1000;

function getDegradationResponse(tenantId: string): CheckCanGenerateResponse {
	const policy = appConfig.SUBSCRIPTION_DEGRADATION_POLICY;
	const limit = appConfig.SUBSCRIPTION_DEGRADATION_LIMIT;

	if (policy === "deny") {
		logger.warn(
			{ tenantId, policy },
			"Subscription service unavailable, denying generation per policy",
		);
		return {
			canGenerate: false,
			remainingTokens: 0,
			degraded: true,
		};
	}

	if (policy === "limited") {
		const now = Date.now();
		let usage = degradationUsage.get(tenantId);

		if (!usage || now > usage.resetAt) {
			usage = { count: 0, resetAt: now + DEGRADATION_WINDOW_MS };
			degradationUsage.set(tenantId, usage);
		}

		if (usage.count >= limit) {
			logger.warn(
				{ tenantId, count: usage.count, limit },
				"Subscription service unavailable, degradation limit reached",
			);
			return {
				canGenerate: false,
				remainingTokens: 0,
				degraded: true,
			};
		}

		usage.count++;
		logger.warn(
			{ tenantId, count: usage.count, limit, policy },
			"Subscription service unavailable, allowing limited generation",
		);
		return {
			canGenerate: true,
			remainingTokens: limit - usage.count,
			degraded: true,
		};
	}

	logger.warn(
		{ tenantId, policy },
		"Subscription service unavailable, allowing generation (dev mode only)",
	);
	return {
		canGenerate: true,
		remainingTokens: -1,
		degraded: true,
	};
}

export class SubscriptionsClient extends BaseHttpClient {
	private readonly subscriptionsInternalApiKey: string;

	constructor(baseUrl?: string) {
		super({
			baseUrl: baseUrl ?? appConfig.SUBSCRIPTIONS_SERVICE_URL,
			serviceName: "Subscriptions",
		});
		this.subscriptionsInternalApiKey = appConfig.SUBSCRIPTIONS_INTERNAL_API_KEY;
	}

	async checkCanGenerate(authToken: string, tenantId?: string): Promise<CheckCanGenerateResponse> {
		const response = await this.get<CheckCanGenerateResponse>(
			"/api/v1/subscription/check",
			authToken,
			{ tenantId },
		);

		if (!response.ok) {
			if (response.status >= 500 || response.status === 0) {
				return getDegradationResponse(tenantId || "unknown");
			}
			return { canGenerate: false, remainingTokens: 0 };
		}

		return response.data ?? { canGenerate: false, remainingTokens: 0 };
	}

	async logUsage(request: LogUsageRequest, authToken: string): Promise<boolean> {
		logger.info({ request: JSON.stringify(request) }, "Logging token usage - request body");

		const response = await this.post<unknown, LogUsageRequest>(
			"/api/v1/usage",
			request,
			authToken,
			{ tenantId: request.tenantId },
		);

		if (!response.ok) {
			return false;
		}

		logger.info(
			{
				userId: request.userId,
				inputTokens: request.inputTokens,
				outputTokens: request.outputTokens,
			},
			"Token usage logged",
		);

		return true;
	}

	async logUsageInternal(request: LogUsageRequest): Promise<boolean> {
		if (!this.subscriptionsInternalApiKey) {
			logger.error(
				"SUBSCRIPTIONS_INTERNAL_API_KEY not configured, cannot log usage for background job",
			);
			return false;
		}

		logger.info(
			{ request: JSON.stringify(request) },
			"Logging token usage (internal) - request body",
		);

		const response = await this.post<unknown, LogUsageRequest>(
			"/api/v1/internal/usage",
			request,
			undefined,
			{
				tenantId: request.tenantId,
				headers: { "X-Internal-API-Key": this.subscriptionsInternalApiKey },
			},
		);

		if (!response.ok) {
			return false;
		}

		logger.info(
			{
				userId: request.userId,
				inputTokens: request.inputTokens,
				outputTokens: request.outputTokens,
			},
			"Token usage logged (internal)",
		);

		return true;
	}
}

let _subscriptionsClient: SubscriptionsClient | null = null;

export function getSubscriptionsClient(): SubscriptionsClient {
	if (!_subscriptionsClient) {
		_subscriptionsClient = new SubscriptionsClient();
	}
	return _subscriptionsClient;
}

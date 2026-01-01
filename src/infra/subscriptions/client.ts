import { appConfig } from "@/core/config/appConfig";
import { logger } from "@/core/logger";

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
}

export interface LogUsageRequest {
	tenantId: string;
	userId: string;
	inputTokens: number;
	outputTokens: number;
}

export class SubscriptionsClient {
	private readonly baseUrl: string;
	private readonly subscriptionsInternalApiKey: string;

	constructor(baseUrl?: string) {
		this.baseUrl = baseUrl ?? appConfig.SUBSCRIPTIONS_SERVICE_URL;
		this.subscriptionsInternalApiKey = appConfig.SUBSCRIPTIONS_INTERNAL_API_KEY;
	}

	async checkCanGenerate(authToken: string, tenantId?: string): Promise<CheckCanGenerateResponse> {
		const url = `${this.baseUrl}/api/v1/subscription/check`;

		logger.debug({ url, tenantId }, "Checking token availability");

		const headers: Record<string, string> = {
			Authorization: authToken.startsWith("Bearer ") ? authToken : `Bearer ${authToken}`,
			"Content-Type": "application/json",
		};

		if (tenantId) {
			headers["X-Tenant-ID"] = tenantId;
		}

		try {
			const response = await fetch(url, {
				method: "GET",
				headers,
			});

			if (!response.ok) {
				const errorText = await response.text();
				logger.error({ status: response.status, error: errorText }, "Failed to check subscription");

				if (response.status >= 500) {
					logger.warn("Subscription service unavailable, allowing generation");
					return {
						canGenerate: true,
						remainingTokens: -1,
					};
				}

				return {
					canGenerate: false,
					remainingTokens: 0,
				};
			}

			const data = (await response.json()) as CheckCanGenerateResponse;
			logger.debug(
				{
					canGenerate: data.canGenerate,
					remainingTokens: data.remainingTokens,
				},
				"Token check result",
			);

			return data;
		} catch (error) {
			logger.error({ error }, "Failed to connect to subscription service");
			return {
				canGenerate: true,
				remainingTokens: -1,
			};
		}
	}

	async logUsage(request: LogUsageRequest, authToken: string): Promise<boolean> {
		const url = `${this.baseUrl}/api/v1/usage`;

		logger.info({ url, request: JSON.stringify(request) }, "Logging token usage - request body");

		const headers: Record<string, string> = {
			Authorization: authToken.startsWith("Bearer ") ? authToken : `Bearer ${authToken}`,
			"Content-Type": "application/json",
		};

		if (request.tenantId) {
			headers["X-Tenant-ID"] = request.tenantId;
		}

		try {
			const response = await fetch(url, {
				method: "POST",
				headers,
				body: JSON.stringify(request),
			});

			if (!response.ok) {
				const errorText = await response.text();
				logger.error({ status: response.status, error: errorText }, "Failed to log token usage");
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
		} catch (error) {
			logger.error({ error }, "Failed to connect to subscription service for usage logging");
			return false;
		}
	}

	async logUsageInternal(request: LogUsageRequest): Promise<boolean> {
		if (!this.subscriptionsInternalApiKey) {
			logger.error("SUBSCRIPTIONS_INTERNAL_API_KEY not configured, cannot log usage for background job");
			return false;
		}

		const url = `${this.baseUrl}/api/v1/internal/usage`;

		logger.info(
			{ url, request: JSON.stringify(request) },
			"Logging token usage (internal) - request body",
		);

		const headers: Record<string, string> = {
			"X-Internal-API-Key": this.subscriptionsInternalApiKey,
			"Content-Type": "application/json",
		};

		if (request.tenantId) {
			headers["X-Tenant-ID"] = request.tenantId;
		}

		try {
			const response = await fetch(url, {
				method: "POST",
				headers,
				body: JSON.stringify(request),
			});

			if (!response.ok) {
				const errorText = await response.text();
				logger.error(
					{ status: response.status, error: errorText },
					"Failed to log token usage (internal)",
				);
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
		} catch (error) {
			logger.error(
				{ error },
				"Failed to connect to subscription service for internal usage logging",
			);
			return false;
		}
	}
}

export const subscriptionsClient = new SubscriptionsClient();

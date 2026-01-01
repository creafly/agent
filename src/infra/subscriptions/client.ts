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
  userId: string;
  tokensUsed: number;
  operation: string;
}

export interface LogUsageResponse {
  id: string;
  tenantId: string;
  userId: string;
  tokensUsed: number;
  operation: string;
  createdAt: string;
}

export class SubscriptionsClient {
  private readonly baseUrl: string;

  constructor(baseUrl?: string) {
    this.baseUrl = baseUrl ?? appConfig.SUBSCRIPTIONS_SERVICE_URL;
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
        logger.error(
          { status: response.status, error: errorText },
          "Failed to check subscription"
        );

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
        "Token check result"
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

  async logUsage(
    request: LogUsageRequest,
    authToken: string,
    tenantId?: string
  ): Promise<LogUsageResponse | null> {
    const url = `${this.baseUrl}/api/v1/usage`;

    logger.debug(
      { url, userId: request.userId, tokensUsed: request.tokensUsed, tenantId },
      "Logging token usage"
    );

    const headers: Record<string, string> = {
      Authorization: authToken.startsWith("Bearer ") ? authToken : `Bearer ${authToken}`,
      "Content-Type": "application/json",
    };

    if (tenantId) {
      headers["X-Tenant-ID"] = tenantId;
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
          "Failed to log token usage"
        );
        return null;
      }

      const data = (await response.json()) as LogUsageResponse;
      logger.info(
        { usageId: data.id, tokensUsed: data.tokensUsed },
        "Token usage logged"
      );

      return data;
    } catch (error) {
      logger.error(
        { error },
        "Failed to connect to subscription service for usage logging"
      );
      return null;
    }
  }
}

export const subscriptionsClient = new SubscriptionsClient();

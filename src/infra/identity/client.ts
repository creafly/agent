import { appConfig } from "@/core/config/appConfig";
import { logger } from "@/core/logger";

export interface VerifyTokenResponse {
  valid: boolean;
  userId?: string;
  email?: string;
  tenantId?: string;
}

export interface ValidateTenantResponse {
  valid: boolean;
  isMember: boolean;
  tenantId?: string;
  userId?: string;
  reason?: string;
  error?: string;
}

export interface IdentityUser {
  userId: string;
  email: string;
  tenantId?: string;
}

export class IdentityClient {
  private readonly baseUrl: string;

  constructor(baseUrl?: string) {
    this.baseUrl = baseUrl ?? appConfig.IDENTITY_SERVICE_URL;
  }

  async verifyToken(accessToken: string): Promise<IdentityUser | null> {
    const url = `${this.baseUrl}/api/v1/auth/verify`;

    logger.debug({ url }, "Verifying token with Identity service");

    try {
      const response = await fetch(url, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        logger.warn(
          { status: response.status, error: errorText },
          "Token verification failed"
        );
        return null;
      }

      const data = (await response.json()) as VerifyTokenResponse;

      if (!data.valid || !data.userId) {
        logger.debug("Token is not valid or missing userId");
        return null;
      }

      logger.debug(
        { userId: data.userId, email: data.email },
        "Token verified successfully"
      );

      return {
        userId: data.userId,
        email: data.email ?? "",
        tenantId: data.tenantId,
      };
    } catch (error) {
      logger.error({ error }, "Failed to connect to Identity service");
      return null;
    }
  }

  async validateTenantAccess(
    accessToken: string,
    tenantId: string
  ): Promise<ValidateTenantResponse> {
    const url = `${this.baseUrl}/api/v1/tenants/${tenantId}/validate`;

    logger.debug({ url, tenantId }, "Validating tenant access with Identity service");

    try {
      const response = await fetch(url, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (response.status === 401) {
        return { valid: false, isMember: false, reason: "unauthorized" };
      }

      if (!response.ok) {
        const errorText = await response.text();
        logger.warn(
          { status: response.status, error: errorText },
          "Tenant validation failed"
        );
        return { valid: false, isMember: false, reason: "request_failed" };
      }

      const data = (await response.json()) as ValidateTenantResponse;

      logger.debug(
        { tenantId, valid: data.valid, isMember: data.isMember },
        "Tenant validation result"
      );

      return data;
    } catch (error) {
      logger.error({ error }, "Failed to validate tenant access");
      return { valid: false, isMember: false, reason: "connection_failed" };
    }
  }
}

export const identityClient = new IdentityClient();

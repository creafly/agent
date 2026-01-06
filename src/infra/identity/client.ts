import { appConfig } from "@/core/config/appConfig";
import { BaseHttpClient } from "@/infra/http";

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

export class IdentityClient extends BaseHttpClient {
	constructor(baseUrl?: string) {
		super({
			baseUrl: baseUrl ?? appConfig.IDENTITY_SERVICE_URL,
			serviceName: "Identity",
		});
	}

	async verifyToken(accessToken: string): Promise<IdentityUser | null> {
		const response = await this.get<VerifyTokenResponse>("/api/v1/auth/verify", accessToken);

		if (!response.ok || !response.data) {
			return null;
		}

		const data = response.data;
		if (!data.valid || !data.userId) {
			return null;
		}

		return {
			userId: data.userId,
			email: data.email ?? "",
			tenantId: data.tenantId,
		};
	}

	async validateTenantAccess(
		accessToken: string,
		tenantId: string,
	): Promise<ValidateTenantResponse> {
		const response = await this.get<ValidateTenantResponse>(
			`/api/v1/tenants/${tenantId}/validate`,
			accessToken,
		);

		if (response.status === 401) {
			return { valid: false, isMember: false, reason: "unauthorized" };
		}

		if (!response.ok) {
			return { valid: false, isMember: false, reason: "request_failed" };
		}

		return response.data ?? { valid: false, isMember: false, reason: "no_data" };
	}
}

export const identityClient = new IdentityClient();

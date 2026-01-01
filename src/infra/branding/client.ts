import { appConfig } from "@/core/config/appConfig";
import { logger } from "@/core/logger";
import type { TenantBranding, BrandingContext } from "./types";

export class BrandingClient {
	private readonly baseUrl: string;

	constructor(baseUrl?: string) {
		this.baseUrl = baseUrl ?? appConfig.BRANDING_SERVICE_URL;
	}

	async getBrandingByTenant(accessToken: string, tenantId: string): Promise<TenantBranding | null> {
		const url = `${this.baseUrl}/api/v1/branding`;

		logger.debug({ url, tenantId }, "Fetching branding from Branding service");

		try {
			const response = await fetch(url, {
				method: "GET",
				headers: {
					Authorization: `Bearer ${accessToken}`,
					"X-Tenant-ID": tenantId,
					"Content-Type": "application/json",
				},
			});

			if (response.status === 404) {
				logger.debug({ tenantId }, "No branding found for tenant");
				return null;
			}

			if (!response.ok) {
				const errorText = await response.text();
				logger.warn({ status: response.status, error: errorText }, "Failed to fetch branding");
				return null;
			}

			const data = await response.json();
			logger.debug(
				{ tenantId, hasLogos: data.logos?.length > 0, hasColors: data.colors?.length > 0 },
				"Branding fetched successfully",
			);

			return data as TenantBranding;
		} catch (error) {
			logger.error({ error }, "Failed to connect to Branding service");
			return null;
		}
	}

	async getBrandingContext(accessToken: string, tenantId: string): Promise<BrandingContext | null> {
		const branding = await this.getBrandingByTenant(accessToken, tenantId);

		if (!branding) {
			return null;
		}

		const primaryLogo =
			branding.logos?.find((logo) => logo.type === "primary") || branding.logos?.[0];
		const logoUrl = primaryLogo?.fileUrl;

		const brandName = primaryLogo?.name || undefined;

		return {
			brandName,
			logoUrl,
			colors: branding.colors || [],
			fonts: branding.fonts || [],
			spacings: branding.spacings || [],
			radii: branding.radii || [],
		};
	}

	formatBrandingForPrompt(context: BrandingContext): string {
		const lines: string[] = [];

		if (context.brandName) {
			lines.push(`Brand Name: ${context.brandName}`);
		}

		if (context.logoUrl) {
			lines.push(`Logo URL: ${context.logoUrl}`);
		}

		if (context.colors.length > 0) {
			lines.push("\nBrand Colors:");
			context.colors
				.sort((a, b) => a.order - b.order)
				.forEach((color) => {
					lines.push(`  - ${color.name}: ${color.value}`);
				});
		}

		if (context.fonts.length > 0) {
			lines.push("\nBrand Fonts:");
			context.fonts
				.sort((a, b) => a.order - b.order)
				.forEach((font) => {
					lines.push(`  - ${font.name}: ${font.fontFamily} (${font.fontWeight})`);
				});
		}

		if (context.spacings.length > 0) {
			lines.push("\nBrand Spacings:");
			context.spacings
				.sort((a, b) => a.order - b.order)
				.forEach((spacing) => {
					lines.push(`  - ${spacing.name}: ${spacing.value}px`);
				});
		}

		if (context.radii.length > 0) {
			lines.push("\nBrand Border Radii:");
			context.radii
				.sort((a, b) => a.order - b.order)
				.forEach((radius) => {
					lines.push(`  - ${radius.name}: ${radius.value}px`);
				});
		}

		if (lines.length === 0) {
			return "";
		}

		return `Use the following brand guidelines for consistent styling:\n${lines.join("\n")}`;
	}
}

export const brandingClient = new BrandingClient();

import { appConfig } from "@/core/config/appConfig";
import { BaseHttpClient } from "@/infra/http";
import type { TenantBranding, BrandingContext } from "./types";

export class BrandingClient extends BaseHttpClient {
	constructor(baseUrl?: string) {
		super({
			baseUrl: baseUrl ?? appConfig.BRANDING_SERVICE_URL,
			serviceName: "Branding",
		});
	}

	async getBrandingByTenant(accessToken: string, tenantId: string): Promise<TenantBranding | null> {
		const response = await this.get<TenantBranding>("/api/v1/branding", accessToken, { tenantId });

		if (response.status === 404 || !response.ok) {
			return null;
		}

		return response.data ?? null;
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

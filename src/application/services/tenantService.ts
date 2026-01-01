import type { BrandingContext } from "@/infra/branding";

export interface TenantBranding {
	tenantId: string;
	brandName?: string | null;
	primaryColor?: string | null;
	secondaryColor?: string | null;
	font?: string | null;
	logoUrl?: string | null;
}

export interface ExtendedBranding extends TenantBranding {
	brandingContext?: BrandingContext;
}

const DEFAULT_BRANDING = {
	primaryColor: "#0066cc",
	secondaryColor: "#333333",
	font: "Arial, sans-serif",
} as const;

export class TenantService {
	normalizeBranding(
		branding: TenantBranding
	): Required<Omit<TenantBranding, "brandName" | "logoUrl">> &
		Pick<TenantBranding, "brandName" | "logoUrl"> {
		return {
			tenantId: branding.tenantId,
			brandName: branding.brandName ?? null,
			primaryColor: branding.primaryColor ?? DEFAULT_BRANDING.primaryColor,
			secondaryColor: branding.secondaryColor ?? DEFAULT_BRANDING.secondaryColor,
			font: branding.font ?? DEFAULT_BRANDING.font,
			logoUrl: branding.logoUrl ?? null,
		};
	}

	formatBrandingForPrompt(branding: TenantBranding): string {
		const normalized = this.normalizeBranding(branding);
		const lines: string[] = [];

		if (normalized.brandName) {
			lines.push(`Brand Name: ${normalized.brandName}`);
		}
		if (normalized.primaryColor) {
			lines.push(`Primary Color: ${normalized.primaryColor}`);
		}
		if (normalized.secondaryColor) {
			lines.push(`Secondary Color: ${normalized.secondaryColor}`);
		}
		if (normalized.font) {
			lines.push(`Font: ${normalized.font}`);
		}
		if (normalized.logoUrl) {
			lines.push(`Logo URL: ${normalized.logoUrl}`);
		}

		return lines.length > 0 ? `Use the following brand guidelines:\n${lines.join("\n")}` : "";
	}

	formatExtendedBrandingForPrompt(branding: ExtendedBranding): string {
		if (branding.brandingContext) {
			return this.formatBrandingContextForPrompt(branding.brandingContext);
		}

		return this.formatBrandingForPrompt(branding);
	}

	formatBrandingContextForPrompt(context: BrandingContext): string {
		const lines: string[] = [];

		if (context.brandName) {
			lines.push(`Brand Name: ${context.brandName}`);
		}

		if (context.logoUrl) {
			lines.push(`Logo URL: ${context.logoUrl}`);
		}

		if (context.colors.length > 0) {
			lines.push("\nBrand Colors (use these for consistent styling):");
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
					lines.push(`  - ${font.name}: ${font.fontFamily} (weight: ${font.fontWeight})`);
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

	validateTenantId(tenantId: string | undefined | null): tenantId is string {
		return typeof tenantId === "string" && tenantId.length > 0;
	}
}

export const tenantService = new TenantService();

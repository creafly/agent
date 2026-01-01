import {
	TenantBranding,
	ExtendedBranding,
	tenantService,
} from "@/application/services/tenantService";

export function buildTaskWithBranding(
	task: string,
	branding?: TenantBranding | ExtendedBranding
): string {
	if (!branding) return task;

	if ("brandingContext" in branding && branding.brandingContext) {
		const brandingPrompt = tenantService.formatExtendedBrandingForPrompt(
			branding as ExtendedBranding
		);
		if (!brandingPrompt) return task;
		return `${task}\n\n${brandingPrompt}`;
	}

	const brandingPrompt = tenantService.formatBrandingForPrompt(branding);
	if (!brandingPrompt) return task;

	return `${task}\n\n${brandingPrompt}`;
}

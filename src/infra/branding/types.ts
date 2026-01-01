export interface BrandLogo {
	id: string;
	tenantId: string;
	name: string;
	type: string;
	fileId: string;
	fileUrl: string;
	width?: number;
	height?: number;
	order: number;
}

export interface BrandColor {
	id: string;
	name: string;
	value: string;
	order: number;
}

export interface BrandFont {
	id: string;
	name: string;
	fontFamily: string;
	fontWeight: string;
	order: number;
}

export interface BrandSpacing {
	id: string;
	name: string;
	value: number;
	order: number;
}

export interface BrandRadius {
	id: string;
	name: string;
	value: number;
	order: number;
}

export interface TenantBranding {
	tenantId: string;
	logos: BrandLogo[];
	colors: BrandColor[];
	fonts: BrandFont[];
	spacings: BrandSpacing[];
	radii: BrandRadius[];
}

export interface BrandingContext {
	brandName?: string;
	logoUrl?: string;
	colors: BrandColor[];
	fonts: BrandFont[];
	spacings: BrandSpacing[];
	radii: BrandRadius[];
}

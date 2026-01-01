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

export interface Brand {
	id: string;
	tenantId: string;
	name: string;
	logoId?: string | null;
	colors: BrandColor[];
	fonts: BrandFont[];
	spacings: BrandSpacing[];
	radii: BrandRadius[];
	createdAt: string;
	updatedAt: string;
}

export interface BrandResponse {
	brand: Brand;
}

export interface BrandingContext {
	brandName?: string;
	logoUrl?: string;
	colors: BrandColor[];
	fonts: BrandFont[];
	spacings: BrandSpacing[];
	radii: BrandRadius[];
}

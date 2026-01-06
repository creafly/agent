import { JSDOM } from "jsdom";
import { z } from "zod";
import { logger } from "@/core/logger";
import { agentConfig } from "@/core/config/agentConfig";
import { createSafeFetch } from "@/infra/security";
import { createChatModel } from "@/application/ai/llmFactory";

export interface ParsedLogo {
	url: string;
	type: string;
	name?: string;
	width?: number;
	height?: number;
}

export interface ParsedColor {
	name: string;
	value: string;
}

export interface ParsedFont {
	name: string;
	fontFamily: string;
	fontWeight: string;
}

export interface ParsedSpacing {
	name: string;
	value: number;
}

export interface ParsedRadius {
	name: string;
	value: number;
}

export interface ParsedBranding {
	logos: ParsedLogo[];
	colors: ParsedColor[];
	fonts: ParsedFont[];
	spacings: ParsedSpacing[];
	radii: ParsedRadius[];
	companyName: string | null;
	tagline: string | null;
}

export interface BrandingParseResult {
	branding: ParsedBranding;
	tokenUsage: {
		promptTokens: number;
		completionTokens: number;
		totalTokens: number;
	};
}

const BrandingSchema = z.object({
	logos: z.array(
		z.object({
			url: z.string().describe("Full URL to the logo image"),
			type: z.string().describe("Type of logo: primary, secondary, favicon, icon, etc."),
			name: z
				.string()
				.optional()
				.describe(
					"Unique name for the logo including dimensions if multiple of same type, e.g. 'primary 128x128', 'primary 256x256'",
				),
			width: z.number().optional().describe("Width in pixels if known"),
			height: z.number().optional().describe("Height in pixels if known"),
		}),
	),
	colors: z.array(
		z.object({
			name: z
				.string()
				.describe(
					"Semantic name for the color: primary, secondary, accent, background, text, etc.",
				),
			value: z.string().describe("Hex color value like #FFFFFF"),
		}),
	),
	fonts: z.array(
		z.object({
			name: z.string().describe("Display name for the font: heading, body, accent, etc."),
			fontFamily: z.string().describe("CSS font-family value"),
			fontWeight: z.string().describe("Font weight like normal, bold, 400, 700, etc."),
		}),
	),
	spacings: z.array(
		z.object({
			name: z
				.string()
				.describe("Semantic name for spacing: xs, sm, md, lg, xl, 2xl, section, etc."),
			value: z.number().describe("Spacing value in pixels"),
		}),
	),
	radii: z.array(
		z.object({
			name: z
				.string()
				.describe("Semantic name for border radius: none, sm, md, lg, xl, full, etc."),
			value: z.number().describe("Border radius value in pixels"),
		}),
	),
	companyName: z.string().nullable().describe("The company or brand name"),
	tagline: z.string().nullable().describe("The company tagline or slogan if present"),
});

const safeFetch = createSafeFetch({
	allowLocalhost: false,
	allowPrivateIps: false,
	allowedProtocols: ["http:", "https:"],
	maxUrlLength: 2048,
	dnsTimeout: 5000,
});

async function fetchWebsiteContent(url: string): Promise<string> {
	const response = await safeFetch(url, {
		headers: {
			"User-Agent":
				"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
			Accept:
				"text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
			"Accept-Language": "en-US,en;q=0.9,ru;q=0.8",
			"Accept-Encoding": "gzip, deflate, br",
			"Cache-Control": "no-cache",
			Pragma: "no-cache",
			"Sec-Ch-Ua": '"Chromium";v="122", "Not(A:Brand";v="24", "Google Chrome";v="122"',
			"Sec-Ch-Ua-Mobile": "?0",
			"Sec-Ch-Ua-Platform": '"Windows"',
			"Sec-Fetch-Dest": "document",
			"Sec-Fetch-Mode": "navigate",
			"Sec-Fetch-Site": "none",
			"Sec-Fetch-User": "?1",
			"Upgrade-Insecure-Requests": "1",
			DNT: "1",
		},
	});

	if (!response.ok) {
		throw new Error(`Failed to fetch website: ${response.status} ${response.statusText}`);
	}

	return response.text();
}

function extractMetadata(
	dom: JSDOM,
	baseUrl: string,
): {
	potentialLogos: string[];
	inlineStyles: string;
	metaInfo: Record<string, string>;
} {
	const document = dom.window.document;
	const potentialLogos: string[] = [];
	const metaInfo: Record<string, string> = {};

	const linkElements = document.querySelectorAll('link[rel*="icon"], link[rel="apple-touch-icon"]');
	linkElements.forEach((link) => {
		const href = link.getAttribute("href");
		if (href) {
			potentialLogos.push(resolveUrl(href, baseUrl));
		}
	});

	const imgElements = document.querySelectorAll("img");
	imgElements.forEach((img) => {
		const src = img.getAttribute("src");
		const alt = img.getAttribute("alt")?.toLowerCase() || "";
		const className = img.getAttribute("class")?.toLowerCase() || "";
		const id = img.getAttribute("id")?.toLowerCase() || "";

		if (src) {
			const isLikelyLogo =
				alt.includes("logo") ||
				className.includes("logo") ||
				id.includes("logo") ||
				src.toLowerCase().includes("logo");

			if (isLikelyLogo) {
				potentialLogos.push(resolveUrl(src, baseUrl));
			}
		}
	});

	const titleElement = document.querySelector("title");
	if (titleElement) {
		metaInfo.title = titleElement.textContent || "";
	}

	const metaDescription = document.querySelector('meta[name="description"]');
	if (metaDescription) {
		metaInfo.description = metaDescription.getAttribute("content") || "";
	}

	const ogSiteName = document.querySelector('meta[property="og:site_name"]');
	if (ogSiteName) {
		metaInfo.siteName = ogSiteName.getAttribute("content") || "";
	}

	const ogImage = document.querySelector('meta[property="og:image"]');
	if (ogImage) {
		const ogImageUrl = ogImage.getAttribute("content");
		if (ogImageUrl) {
			potentialLogos.push(resolveUrl(ogImageUrl, baseUrl));
		}
	}

	const styleElements = document.querySelectorAll("style");
	let inlineStyles = "";
	styleElements.forEach((style) => {
		inlineStyles += style.textContent || "";
	});

	const stylesheetLinks = document.querySelectorAll('link[rel="stylesheet"]');
	stylesheetLinks.forEach((link) => {
		const href = link.getAttribute("href");
		if (href) {
			metaInfo[`stylesheet_${stylesheetLinks.length}`] = resolveUrl(href, baseUrl);
		}
	});

	return { potentialLogos, inlineStyles, metaInfo };
}

function resolveUrl(url: string, baseUrl: string): string {
	try {
		return new URL(url, baseUrl).href;
	} catch {
		return url;
	}
}

function extractColorsFromStyles(inlineStyles: string): string[] {
	const colors: string[] = [];

	const hexPattern = /#([0-9a-fA-F]{3,8})\b/g;
	let match;
	while ((match = hexPattern.exec(inlineStyles)) !== null) {
		const hex = match[0].toUpperCase();
		if (!colors.includes(hex)) {
			colors.push(hex);
		}
	}

	const rgbPattern = /rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/g;
	while ((match = rgbPattern.exec(inlineStyles)) !== null) {
		const r = parseInt(match[1], 10);
		const g = parseInt(match[2], 10);
		const b = parseInt(match[3], 10);
		const hex =
			`#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`.toUpperCase();
		if (!colors.includes(hex)) {
			colors.push(hex);
		}
	}

	return colors;
}

function extractFontsFromStyles(inlineStyles: string): string[] {
	const fonts: string[] = [];

	const fontFamilyPattern = /font-family\s*:\s*([^;{}]+)/gi;
	let match;
	while ((match = fontFamilyPattern.exec(inlineStyles)) !== null) {
		const fontValue = match[1].trim();
		if (!fonts.includes(fontValue)) {
			fonts.push(fontValue);
		}
	}

	return fonts;
}

function extractSpacingsFromStyles(inlineStyles: string): number[] {
	const spacings: number[] = [];

	const spacingPatterns = [
		/(?:padding|margin|gap)\s*:\s*(\d+)px/gi,
		/(?:padding|margin|gap)-(?:top|right|bottom|left)\s*:\s*(\d+)px/gi,
		/--[\w-]*spacing[\w-]*\s*:\s*(\d+)px/gi,
	];

	for (const pattern of spacingPatterns) {
		let match;
		while ((match = pattern.exec(inlineStyles)) !== null) {
			const value = parseInt(match[1], 10);
			if (value > 0 && value <= 200 && !spacings.includes(value)) {
				spacings.push(value);
			}
		}
	}

	return spacings.sort((a, b) => a - b);
}

function extractRadiiFromStyles(inlineStyles: string): number[] {
	const radii: number[] = [];

	const radiusPatterns = [/border-radius\s*:\s*(\d+)px/gi, /--[\w-]*radius[\w-]*\s*:\s*(\d+)px/gi];

	for (const pattern of radiusPatterns) {
		let match;
		while ((match = pattern.exec(inlineStyles)) !== null) {
			const value = parseInt(match[1], 10);
			if (value >= 0 && value <= 100 && !radii.includes(value)) {
				radii.push(value);
			}
		}
	}

	return radii.sort((a, b) => a - b);
}

export async function parseBrandingFromWebsite(url: string): Promise<BrandingParseResult> {
	logger.info({ url }, "Starting branding parse");

	const html = await fetchWebsiteContent(url);

	const dom = new JSDOM(html);
	const baseUrl = new URL(url).origin;

	const { potentialLogos, inlineStyles, metaInfo } = extractMetadata(dom, baseUrl);
	const extractedColors = extractColorsFromStyles(inlineStyles);
	const extractedFonts = extractFontsFromStyles(inlineStyles);
	const extractedSpacings = extractSpacingsFromStyles(inlineStyles);
	const extractedRadii = extractRadiiFromStyles(inlineStyles);

	const bodyText = dom.window.document.body?.textContent || "";
	const visibleText = bodyText.replace(/\s+/g, " ").trim().slice(0, 5000);

	const llm = await createChatModel({
		modelName: agentConfig.LLM_BRANDING_PARSER_MODEL_NAME,
		temperature: agentConfig.LLM_BRANDING_TEMPERATURE,
		modelProvider: agentConfig.LLM_BRANDING_MODEL_PROVIDER ?? agentConfig.LLM_MODEL_PROVIDER,
		baseUrl: agentConfig.LLM_BRANDING_BASE_URL ?? agentConfig.LLM_BASE_URL,
		apiKey: agentConfig.LLM_BRANDING_API_KEY ?? agentConfig.LLM_API_KEY,
	});

	const structuredLlm = llm.withStructuredOutput(BrandingSchema, {
		includeRaw: true,
	});

	const prompt = `Analyze the following website data to extract branding information.

Website URL: ${url}

Meta Information:
${JSON.stringify(metaInfo, null, 2)}

Potential Logo URLs found:
${potentialLogos.slice(0, 10).join("\n")}

Colors found in CSS:
${extractedColors.slice(0, 20).join(", ")}

Fonts found in CSS:
${extractedFonts.slice(0, 10).join("\n")}

Spacings found in CSS (in pixels):
${extractedSpacings.slice(0, 15).join(", ")}

Border radii found in CSS (in pixels):
${extractedRadii.slice(0, 10).join(", ")}

Visible text on page (first 5000 chars):
${visibleText}

Based on this information, extract:
1. Logos: Identify the most likely brand logos from the potential URLs. Categorize them as primary, secondary, favicon, etc. IMPORTANT: If there are multiple logos of the same type (e.g. multiple primary logos with different sizes), give each a unique name including dimensions like "primary 128x128", "primary 256x256", etc.
2. Colors: Select the 4-8 most important brand colors from the extracted colors. Assign semantic names like primary, secondary, accent, background, text.
3. Fonts: Identify the main fonts used. Categorize them as heading, body, accent, etc.
4. Spacings: Select 4-8 common spacing values in pixels. Assign semantic names like xs, sm, md, lg, xl, 2xl, section.
5. Radii: Select 3-6 border radius values in pixels. Assign semantic names like none (0), sm, md, lg, xl, full.
6. Company Name: Extract the brand/company name
7. Tagline: Extract the company tagline or slogan if present

Return only high-quality, relevant branding elements. Filter out common colors like pure white (#FFFFFF) and pure black (#000000) unless they're clearly part of the brand identity.`;

	try {
		const response = await structuredLlm.invoke(prompt);
		const result = response.parsed;
		const rawMessage = response.raw as {
			usage_metadata?: { input_tokens?: number; output_tokens?: number };
		};

		const usageMetadata = rawMessage.usage_metadata;
		const tokenUsage = {
			promptTokens: usageMetadata?.input_tokens ?? 0,
			completionTokens: usageMetadata?.output_tokens ?? 0,
			totalTokens: (usageMetadata?.input_tokens ?? 0) + (usageMetadata?.output_tokens ?? 0),
		};

		logger.info(
			{
				url,
				logosFound: result.logos.length,
				colorsFound: result.colors.length,
				fontsFound: result.fonts.length,
				spacingsFound: result.spacings.length,
				radiiFound: result.radii.length,
				companyName: result.companyName,
				tokenUsage,
			},
			"AI branding analysis complete",
		);

		return {
			branding: {
				logos: result.logos.map((logo) => ({
					url: logo.url,
					type: logo.type,
					name:
						logo.name ||
						(logo.width && logo.height ? `${logo.type} ${logo.width}x${logo.height}` : logo.type),
					width: logo.width,
					height: logo.height,
				})),
				colors: result.colors,
				fonts: result.fonts,
				spacings: result.spacings,
				radii: result.radii,
				companyName: result.companyName,
				tagline: result.tagline,
			},
			tokenUsage,
		};
	} catch (error) {
		logger.error({ error, url }, "AI branding analysis failed, returning extracted data");

		const spacingNames = ["xs", "sm", "md", "lg", "xl", "2xl", "3xl", "4xl"];
		const radiusNames = ["none", "sm", "md", "lg", "xl", "full"];

		return {
			branding: {
				logos: potentialLogos.slice(0, 5).map((logoUrl) => ({
					url: logoUrl,
					type: logoUrl.includes("favicon") ? "favicon" : "primary",
					name: logoUrl.includes("favicon") ? "favicon" : "primary",
				})),
				colors: extractedColors.slice(0, 8).map((color, index) => ({
					name: index === 0 ? "primary" : index === 1 ? "secondary" : `color-${index + 1}`,
					value: color,
				})),
				fonts: extractedFonts.slice(0, 3).map((font, index) => ({
					name: index === 0 ? "heading" : index === 1 ? "body" : `font-${index + 1}`,
					fontFamily: font,
					fontWeight: "normal",
				})),
				spacings: extractedSpacings.slice(0, 8).map((value, index) => ({
					name: spacingNames[index] || `spacing-${index + 1}`,
					value,
				})),
				radii: extractedRadii.slice(0, 6).map((value, index) => ({
					name: radiusNames[index] || `radius-${index + 1}`,
					value,
				})),
				companyName: metaInfo.siteName || metaInfo.title || null,
				tagline: metaInfo.description || null,
			},
			tokenUsage: {
				promptTokens: 0,
				completionTokens: 0,
				totalTokens: 0,
			},
		};
	}
}

import { FastifyInstance } from "fastify";
import { logger } from "@/core/logger";
import { createAuthHook } from "@/api/middleware/auth";
import { logTokenUsageAfterGeneration } from "@/infra/subscriptions/tokenGuard";
import {
	parseBrandingFromWebsite,
	type ParsedBranding,
} from "@/application/services/brandingParser";
import { sanitizeError } from "@/core/utils";

interface ParseBrandingRequest {
	websiteUrl: string;
}

interface ParseBrandingResponse {
	success: boolean;
	logos?: ParsedBranding["logos"];
	colors?: ParsedBranding["colors"];
	fonts?: ParsedBranding["fonts"];
	spacings?: ParsedBranding["spacings"];
	radii?: ParsedBranding["radii"];
	companyName?: string;
	tagline?: string;
	error?: string;
}

const parseBrandingBodySchema = {
	type: "object",
	required: ["websiteUrl"],
	properties: {
		websiteUrl: {
			type: "string",
			format: "uri",
			description: "The website URL to parse branding from",
		},
	},
};

const parseBrandingResponseSchema = {
	type: "object",
	properties: {
		success: { type: "boolean" },
		logos: {
			type: "array",
			items: {
				type: "object",
				properties: {
					url: { type: "string" },
					type: { type: "string" },
					name: { type: "string", nullable: true },
					width: { type: "number", nullable: true },
					height: { type: "number", nullable: true },
				},
			},
		},
		colors: {
			type: "array",
			items: {
				type: "object",
				properties: {
					name: { type: "string" },
					value: { type: "string" },
				},
			},
		},
		fonts: {
			type: "array",
			items: {
				type: "object",
				properties: {
					name: { type: "string" },
					fontFamily: { type: "string" },
					fontWeight: { type: "string" },
				},
			},
		},
		spacings: {
			type: "array",
			items: {
				type: "object",
				properties: {
					name: { type: "string" },
					value: { type: "number" },
				},
			},
		},
		radii: {
			type: "array",
			items: {
				type: "object",
				properties: {
					name: { type: "string" },
					value: { type: "number" },
				},
			},
		},
		companyName: { type: "string", nullable: true },
		tagline: { type: "string", nullable: true },
		error: { type: "string" },
	},
};

const errorResponseSchema = {
	type: "object",
	properties: {
		error: { type: "string" },
	},
};

export async function brandingRoutes(app: FastifyInstance) {
	app.addHook("preHandler", createAuthHook());

	app.post<{ Body: ParseBrandingRequest }>(
		"/branding/parse",
		{
			schema: {
				tags: ["branding"],
				summary: "Parse branding from website",
				description:
					"Fetches a website and extracts branding information including logos, colors, fonts, company name, and tagline",
				body: parseBrandingBodySchema,
				response: {
					200: parseBrandingResponseSchema,
					400: errorResponseSchema,
					500: errorResponseSchema,
				},
			},
		},
		async (req, reply) => {
			const { websiteUrl } = req.body;
			const tenantId = req.headers["x-tenant-id"] as string;
			const userId = req.user?.userId;
			const authToken = req.headers.authorization?.replace("Bearer ", "");

			if (!websiteUrl) {
				reply.status(400);
				return { success: false, error: "Website URL is required" };
			}

			try {
				new URL(websiteUrl);
			} catch {
				reply.status(400);
				return { success: false, error: "Invalid URL format" };
			}

			logger.info({ websiteUrl, tenantId, userId }, "Branding parse request received");

			try {
				const { branding, tokenUsage } = await parseBrandingFromWebsite(websiteUrl);

				logger.info(
					{
						websiteUrl,
						tenantId,
						logosFound: branding.logos.length,
						colorsFound: branding.colors.length,
						fontsFound: branding.fonts.length,
						tokenUsage,
					},
					"Branding parsed successfully",
				);

				if (authToken && tokenUsage.totalTokens > 0) {
					await logTokenUsageAfterGeneration(
						authToken,
						userId,
						tenantId,
						tokenUsage,
						"branding_parse",
					);
				}

			const response: ParseBrandingResponse = {
				success: true,
				logos: branding.logos,
				colors: branding.colors,
				fonts: branding.fonts,
				spacings: branding.spacings,
				radii: branding.radii,
				companyName: branding.companyName ?? undefined,
				tagline: branding.tagline ?? undefined,
			};

				return response;
			} catch (error) {
				logger.error({ error, websiteUrl, tenantId }, "Failed to parse branding");

				reply.status(500);
				return {
					success: false,
					error: sanitizeError(error, {
						fallbackMessage: "Failed to parse branding from website",
						context: { websiteUrl, tenantId },
					}),
				};
			}
		},
	);
}

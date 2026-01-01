import Fastify from "fastify";
import cors from "@fastify/cors";
import compress from "@fastify/compress";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import type { FastifySwaggerUiOptions } from "@fastify/swagger-ui";
import { templateRoutes } from "@/api/routes/api/v1/templateRoutes";
import { healthRoutes } from "@/api/routes/health";
import { appConfig } from "@/core/config/appConfig";
import apiRoutes from "@/api/routes/api";
import { requestIdMiddleware, contentTypeValidator, ipRateLimiter } from "@/api/middleware";
import { logger } from "@/core/logger";

const swaggerConfig = {
	openapi: {
		openapi: "3.0.0",
		info: {
			title: appConfig.APPLICATION_NAME,
			description: appConfig.APPLICATION_DESCRIPTION,
			version: appConfig.APPLICATION_VERSION,
		},
		servers: [
			{
				url: `http://localhost:${appConfig.API_PORT}`,
				description: "Development server",
			},
		],
		tags: [
			{ name: "agents", description: "AI Agent endpoints" },
			{ name: "a2a", description: "A2A protocol endpoints" },
			{ name: "templates", description: "Template CRUD endpoints" },
			{ name: "blocks", description: "Block types endpoints" },
			{ name: "branding", description: "Branding parsing endpoints" },
			{ name: "health", description: "Health check endpoints" },
			{ name: "monitoring", description: "Monitoring and metrics endpoints" },
			{ name: "stats", description: "Usage statistics endpoints" },
		],
	},
};

const swaggerUiConfig: FastifySwaggerUiOptions = {
	routePrefix: "/docs",
	uiConfig: {
		docExpansion: "list" as const,
		deepLinking: true,
	},
	staticCSP: true,
};

const DEFAULT_BODY_LIMIT = 1024 * 1024;

export async function buildApp() {
	const app = Fastify({
		logger: {
			level: appConfig.LOG_LEVEL,
		},
		genReqId: () => "",
		requestIdHeader: "x-request-id",
		requestIdLogLabel: "requestId",
		bodyLimit: DEFAULT_BODY_LIMIT,
	});

	app.addHook("onSend", async (request, reply) => {
		reply.header("X-Content-Type-Options", "nosniff");
		reply.header("X-Frame-Options", "DENY");
		reply.header("X-XSS-Protection", "1; mode=block");
		reply.header("Referrer-Policy", "strict-origin-when-cross-origin");
		reply.header("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
		reply.header("Permissions-Policy", "geolocation=(), microphone=(), camera=()");

		if (appConfig.NODE_ENV === "production") {
			reply.header("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
		}
	});

	await app.register(requestIdMiddleware);
	await app.register(ipRateLimiter);
	await app.register(contentTypeValidator);

	const corsOrigins = appConfig.CORS_ORIGIN.split(",").map((o) => o.trim());

	const hasWildcard = corsOrigins.includes("*");
	const credentials = appConfig.CORS_ALLOW_CREDENTIALS;

	if (hasWildcard && credentials) {
		logger.warn(
			"CORS wildcard (*) with credentials is not allowed. " +
				"Disabling credentials or specify explicit origins in CORS_ALLOWED_ORIGINS.",
		);
	}

	await app.register(cors, {
		origin: hasWildcard && credentials ? false : corsOrigins,
		methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
		allowedHeaders: ["Content-Type", "Authorization"],
		credentials: hasWildcard ? false : credentials,
	});
	await app.register(compress, {
		global: true,
		encodings: ["gzip", "deflate"],
		threshold: 1024,
	});
	await app.register(swagger, swaggerConfig);
	await app.register(swaggerUi, swaggerUiConfig);

	await app.register(apiRoutes);
	await app.register(templateRoutes);
	await app.register(healthRoutes);

	return app;
}

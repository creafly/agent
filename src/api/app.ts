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
import { requestIdMiddleware } from "@/api/middleware";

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

export async function buildApp() {
	const app = Fastify({
		logger: {
			level: appConfig.LOG_LEVEL,
		},
		genReqId: () => "",
		requestIdHeader: "x-request-id",
		requestIdLogLabel: "requestId",
	});

	await app.register(requestIdMiddleware);

	const corsOrigins = appConfig.CORS_ORIGIN.split(",").map((o) => o.trim());

	await app.register(cors, {
		origin: corsOrigins,
		methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
		allowedHeaders: ["Content-Type", "Authorization"],
		credentials: true,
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

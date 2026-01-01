import { FastifyInstance } from "fastify";
import { templateRoutes } from "@/api/routes/api/v1/templateRoutes";
import { agentsRoutes } from "@/api/routes/api/v1/agents";
import { a2aRoutes } from "@/api/routes/api/v1/a2a";
import { brandingRoutes } from "@/api/routes/api/v1/brandingRoutes";
import { conversationRoutes } from "@/api/routes/api/v1/conversationRoutes";
import { jobRoutes } from "@/api/routes/api/v1/jobRoutes";
import { internalTemplatesRoutes } from "@/api/routes/api/v1/internalTemplatesRoutes";

export default async function v1Routes(app: FastifyInstance) {
	await app.register(agentsRoutes, {
		prefix: "/v1/agents",
	});

	await app.register(a2aRoutes, {
		prefix: "/v1/a2a",
	});

	await app.register(templateRoutes, {
		prefix: "/v1",
	});

	await app.register(brandingRoutes, {
		prefix: "/v1",
	});

	await app.register(conversationRoutes, {
		prefix: "/v1",
	});

	await app.register(jobRoutes, {
		prefix: "/v1/jobs",
	});

	await app.register(internalTemplatesRoutes, {
		prefix: "/v1/internal",
	});
}

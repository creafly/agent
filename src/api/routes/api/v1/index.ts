import { FastifyInstance } from "fastify";
import { templateRoutes } from "@/api/routes/api/v1/templateRoutes";
import { agentsRoutes } from "@/api/routes/api/v1/agents";
import { a2aRoutes } from "@/api/routes/api/v1/a2a";
import { emailRoutes } from "@/api/routes/api/v1/emailRoutes";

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

	await app.register(emailRoutes, {
		prefix: "/v1",
	});
}

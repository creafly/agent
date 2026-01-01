import { FastifyInstance } from "fastify";
import { a2aContentAgentRoutes } from "@/api/routes/api/v1/a2a/contentAgentA2A";

export async function a2aRoutes(app: FastifyInstance) {
	await app.register(a2aContentAgentRoutes, {
		prefix: "/content-agent",
	});
}

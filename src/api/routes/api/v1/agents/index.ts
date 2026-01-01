import { FastifyInstance } from "fastify";
import { contentAgentRoutes } from "@/api/routes/api/v1/agents/contentAgentRoutes";

export async function agentsRoutes(app: FastifyInstance) {
	await app.register(contentAgentRoutes, {
		prefix: "/content-agent",
	});
}

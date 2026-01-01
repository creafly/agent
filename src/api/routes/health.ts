import { FastifyInstance } from "fastify";
import { healthResponseSchema } from "@/api/schemas";

export async function healthRoutes(app: FastifyInstance) {
  app.get(
    "/health",
    {
      schema: {
        tags: ["health"],
        summary: "Health check",
        description: "Returns the health status of the API",
        response: {
          200: healthResponseSchema,
        },
      },
    },
    async (_req, _reply) => {
      return {
        status: "ok",
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
      };
    }
  );
}

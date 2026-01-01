import { FastifyInstance } from "fastify";
import { healthResponseSchema } from "@/api/schemas";
import { monitoring } from "@/infra/monitoring/prometheus";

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

  app.get(
    "/metrics",
    {
      schema: {
        tags: ["monitoring"],
        summary: "Prometheus metrics",
        description: "Returns metrics in Prometheus text format",
        response: {
          200: { type: "string" },
        },
      },
    },
    async (_req, reply) => {
      const metrics = await monitoring.getPrometheusMetrics();
      reply.header("Content-Type", monitoring.getPrometheusContentType());
      return metrics;
    }
  );
}

import { FastifyInstance } from "fastify";
import v1Routes from "@/api/routes/api/v1";

export default async function apiRoutes(app: FastifyInstance) {
  await app.register(v1Routes, {
    prefix: "/api",
  });
}

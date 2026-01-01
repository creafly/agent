import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import fp from "fastify-plugin";
import { randomUUID } from "crypto";

declare module "fastify" {
  interface FastifyRequest {
    requestId: string;
  }
}

const REQUEST_ID_HEADER = "X-Request-ID";

async function requestIdPlugin(fastify: FastifyInstance) {
  fastify.addHook("onRequest", async (request: FastifyRequest, reply: FastifyReply) => {
    const existingId = request.headers[REQUEST_ID_HEADER.toLowerCase()] as string | undefined;
    const requestId = existingId || randomUUID();
    
    request.requestId = requestId;
    reply.header(REQUEST_ID_HEADER, requestId);
  });
}

export const requestIdMiddleware = fp(requestIdPlugin, {
  name: "request-id",
  fastify: "5.x",
});

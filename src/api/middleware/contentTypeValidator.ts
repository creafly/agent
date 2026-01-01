import { FastifyPluginAsync } from "fastify";
import fp from "fastify-plugin";
import { logger } from "@/core/logger";

const ALLOWED_CONTENT_TYPES = [
	"application/json",
	"application/json; charset=utf-8",
	"application/json;charset=utf-8",
	"application/json; charset=UTF-8",
	"application/json;charset=UTF-8",
];

const METHODS_REQUIRING_BODY = ["POST", "PUT", "PATCH"];

const contentTypeValidatorPlugin: FastifyPluginAsync = async (app) => {
	app.addHook("preHandler", async (request, reply) => {
		const method = request.method.toUpperCase();

		if (!METHODS_REQUIRING_BODY.includes(method)) {
			return;
		}

		if (!request.body && request.headers["content-length"] === "0") {
			return;
		}

		const contentType = request.headers["content-type"];

		if (!contentType) {
			logger.warn(
				{ method, url: request.url },
				"Missing Content-Type header for request with body",
			);
			reply.status(415).send({
				error: "Content-Type header is required",
				message: "Please specify Content-Type: application/json",
			});
			return;
		}

		const normalizedContentType = contentType.toLowerCase().replace(/\s+/g, "");
		const isValidContentType = ALLOWED_CONTENT_TYPES.some((allowed) =>
			normalizedContentType.startsWith(allowed.toLowerCase().replace(/\s+/g, "")),
		);

		if (!isValidContentType) {
			logger.warn({ method, url: request.url, contentType }, "Invalid Content-Type header");
			reply.status(415).send({
				error: "Unsupported Media Type",
				message: "Content-Type must be application/json",
				received: contentType,
			});
			return;
		}
	});
};

export const contentTypeValidator = fp(contentTypeValidatorPlugin, {
	name: "content-type-validator",
});

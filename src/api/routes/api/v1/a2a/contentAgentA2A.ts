import { FastifyInstance } from "fastify";

/**
 * A2A (Agent-to-Agent) Compatible Routes for Content Agent
 * Base path: /api/v1/a2a/content-agent
 *
 * This implements the A2A protocol for agent-to-agent communication.
 * See: https://github.com/google/A2A
 *
 * TODO: Implement A2A protocol endpoints:
 * - GET /.well-known/agent.json - Agent card
 * - POST /tasks/send - Send task to agent
 * - GET /tasks/:id - Get task status
 * - POST /tasks/:id/cancel - Cancel task
 */
export async function a2aContentAgentRoutes(app: FastifyInstance) {
	app.get(
		"/.well-known/agent.json",
		{
			schema: {
				tags: ["a2a"],
				summary: "A2A Agent Card",
				description: "Returns the agent card for A2A protocol discovery",
				response: {
					200: {
						type: "object",
						properties: {
							name: { type: "string" },
							description: { type: "string" },
							url: { type: "string" },
							version: { type: "string" },
							capabilities: {
								type: "object",
								properties: {
									streaming: { type: "boolean" },
									pushNotifications: { type: "boolean" },
									stateTransitionHistory: { type: "boolean" },
								},
							},
							defaultInputModes: {
								type: "array",
								items: { type: "string" },
							},
							defaultOutputModes: {
								type: "array",
								items: { type: "string" },
							},
							skills: {
								type: "array",
								items: {
									type: "object",
									properties: {
										id: { type: "string" },
										name: { type: "string" },
										description: { type: "string" },
									},
								},
							},
						},
					},
				},
			},
		},
		async () => {
			return {
				name: "Content Agent",
				description: "AI agent for generating email templates and content",
				url: process.env.API_BASE_URL || "http://localhost:3000",
				version: "1.0.0",
				capabilities: {
					streaming: false,
					pushNotifications: false,
					stateTransitionHistory: false,
				},
				defaultInputModes: ["text"],
				defaultOutputModes: ["text", "json"],
				skills: [
					{
						id: "generate-email",
						name: "Generate Email",
						description: "Generate email templates from natural language descriptions",
					},
					{
						id: "refine-content",
						name: "Refine Content",
						description: "Refine existing content based on instructions",
					},
				],
			};
		}
	);

	app.post(
		"/tasks/send",
		{
			schema: {
				tags: ["a2a"],
				summary: "Send task (A2A)",
				description: "Send a task to the agent using A2A protocol (not yet implemented)",
				response: {
					501: {
						type: "object",
						properties: {
							error: { type: "string" },
							message: { type: "string" },
						},
					},
				},
			},
		},
		async (_req, reply) => {
			reply.status(501);
			return {
				error: "not_implemented",
				message:
					"A2A protocol endpoints are not yet implemented. Use /api/v1/agents/content-agent instead.",
			};
		}
	);
}

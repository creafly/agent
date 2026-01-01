import { FastifyInstance } from "fastify";
import {
  runEmailAgent,
  runEmailAgentWithRetry,
  runAgentWithConversation,
  getAgentUsageStats,
} from "@/application/ai/runAgent";
import {
  renderEmail,
  renderEmailWithPlainText,
  generateInteractivePreview,
} from "@/application/renderer/renderEmail";
import { logger } from "@/core/logger";
import {
  tenantService,
  type TenantBranding,
} from "@/application/services/tenantService";
import { monitoring } from "@/infra/monitoring/prometheus";
import {
  taskBodySchema,
  refineBodySchema,
  emailGenerateResponseSchema,
  emailPreviewResponseSchema,
  errorResponseSchema,
  healthResponseSchema,
  statsResponseSchema,
  EmailRequestBody,
  RefineRequestBody,
} from "@/api/schemas";
import { buildTaskWithBranding } from "@/api/helper";
import { parseLocale, getErrorMessage } from "@/core/i18n";
import {
  checkTokensBeforeGeneration,
  logTokenUsageAfterGeneration,
} from "@/infra/subscriptions/tokenGuard";

export async function emailRoutes(app: FastifyInstance) {
  app.post(
    "/email/preview",
    {
      schema: {
        tags: ["email"],
        summary: "Generate email preview (JSON)",
        description:
          "Generates an email from a task description and returns JSON with HTML",
        body: taskBodySchema,
        response: {
          200: emailPreviewResponseSchema,
          400: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const body = req.body as EmailRequestBody;
      const locale = parseLocale(body.locale);

      if (!body.task || typeof body.task !== "string") {
        reply.status(400);
        return { error: getErrorMessage(locale, "missingTask") };
      }

      if (!tenantService.validateTenantId(body.tenantId)) {
        reply.status(400);
        return { error: getErrorMessage(locale, "missingTenantId") };
      }

      const { canProceed, authToken } = await checkTokensBeforeGeneration(
        req,
        reply,
        locale,
        body.tenantId
      );
      if (!canProceed) {
        return;
      }

      const branding: TenantBranding | undefined = body.branding
        ? { tenantId: body.tenantId, ...body.branding }
        : undefined;

      const taskWithBranding = buildTaskWithBranding(body.task, branding);

      logger.info(
        {
          task: body.task,
          tenantId: body.tenantId,
          userId: body.userId,
          locale,
        },
        "Email preview request received"
      );

      try {
        const result = await runEmailAgent(taskWithBranding, {
          userId: body.userId,
          useCache: body.useCache ?? true,
          locale,
        });

        const html = await renderEmail(result.output);

        if (authToken) {
          await logTokenUsageAfterGeneration(
            authToken,
            body.userId,
            body.tenantId,
            result.tokenUsage,
            "email_preview"
          );
        }

        return {
          template: result.output.template,
          subject: result.output.subject,
          html,
        };
      } catch (error) {
        logger.error(
          { error, task: body.task, tenantId: body.tenantId },
          "Failed to generate email preview"
        );
        reply.status(500);
        return {
          error:
            error instanceof Error
              ? error.message
              : getErrorMessage(locale, "unknownError"),
        };
      }
    }
  );

  app.post(
    "/email/preview/visual",
    {
      schema: {
        tags: ["email"],
        summary: "Generate visual email preview (HTML page)",
        description:
          "Generates an email and returns an HTML page for viewing in browser",
        body: taskBodySchema,
        response: {
          200: { type: "string", description: "HTML page with email preview" },
          400: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const body = req.body as EmailRequestBody;
      const locale = parseLocale(body.locale);

      if (!body.task || typeof body.task !== "string") {
        reply.status(400);
        return { error: getErrorMessage(locale, "missingTask") };
      }

      if (!tenantService.validateTenantId(body.tenantId)) {
        reply.status(400);
        return { error: getErrorMessage(locale, "missingTenantId") };
      }

      const { canProceed, authToken } = await checkTokensBeforeGeneration(
        req,
        reply,
        locale,
        body.tenantId
      );
      if (!canProceed) {
        return;
      }

      const branding: TenantBranding | undefined = body.branding
        ? { tenantId: body.tenantId, ...body.branding }
        : undefined;

      const taskWithBranding = buildTaskWithBranding(body.task, branding);

      logger.info(
        {
          task: body.task,
          tenantId: body.tenantId,
          userId: body.userId,
          locale,
        },
        "Visual preview request received"
      );

      try {
        const result = await runEmailAgent(taskWithBranding, {
          userId: body.userId,
          useCache: body.useCache ?? true,
          locale,
        });

        const html = await generateInteractivePreview(result.output);

        if (authToken) {
          await logTokenUsageAfterGeneration(
            authToken,
            body.userId,
            body.tenantId,
            result.tokenUsage,
            "email_preview_visual"
          );
        }

        reply.header("Content-Type", "text/html; charset=utf-8");
        return html;
      } catch (error) {
        logger.error(
          { error, task: body.task, tenantId: body.tenantId },
          "Failed to generate visual preview"
        );
        reply.status(500);
        return {
          error:
            error instanceof Error
              ? error.message
              : getErrorMessage(locale, "unknownError"),
        };
      }
    }
  );

  app.post(
    "/email/generate",
    {
      schema: {
        tags: ["email"],
        summary: "Generate full email",
        description: "Generates an email with HTML, plain text, and metadata",
        body: taskBodySchema,
        response: {
          200: emailGenerateResponseSchema,
          400: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const body = req.body as EmailRequestBody;
      const locale = parseLocale(body.locale);

      if (!body.task || typeof body.task !== "string") {
        reply.status(400);
        return { error: getErrorMessage(locale, "missingTask") };
      }

      if (!tenantService.validateTenantId(body.tenantId)) {
        reply.status(400);
        return { error: getErrorMessage(locale, "missingTenantId") };
      }

      const { canProceed, authToken } = await checkTokensBeforeGeneration(
        req,
        reply,
        locale,
        body.tenantId
      );
      if (!canProceed) {
        return;
      }

      const branding: TenantBranding | undefined = body.branding
        ? { tenantId: body.tenantId, ...body.branding }
        : undefined;

      const taskWithBranding = buildTaskWithBranding(body.task, branding);

      logger.info(
        {
          task: body.task,
          tenantId: body.tenantId,
          userId: body.userId,
          locale,
        },
        "Email generation request received"
      );

      try {
        const result = await runEmailAgentWithRetry(taskWithBranding, {
          userId: body.userId,
          useCache: body.useCache ?? true,
          locale,
        });

        if (!result) {
          reply.status(500);
          return {
            error: getErrorMessage(locale, "agentFailedRetries"),
          };
        }

        const { html, plainText } = await renderEmailWithPlainText(
          result.output
        );

        const blockCount =
          result.output.template === "media_digest" &&
          "blocks" in result.output.props
            ? result.output.props.blocks.length
            : undefined;

        if (authToken) {
          await logTokenUsageAfterGeneration(
            authToken,
            body.userId,
            body.tenantId,
            result.tokenUsage,
            "email_generate"
          );
        }

        return {
          template: result.output.template,
          subject: result.output.subject,
          html,
          plainText,
          metadata: {
            renderedAt: new Date().toISOString(),
            size: html.length,
            blockCount,
          },
        };
      } catch (error) {
        logger.error(
          { error, task: body.task, tenantId: body.tenantId },
          "Failed to generate email"
        );
        reply.status(500);
        return {
          error:
            error instanceof Error
              ? error.message
              : getErrorMessage(locale, "unknownError"),
        };
      }
    }
  );

  app.post(
    "/email/json",
    {
      schema: {
        tags: ["email"],
        summary: "Generate email JSON or conversational response",
        description:
          "Returns the agent output - either email JSON with HTML or a conversational text response",
        body: taskBodySchema,
        response: {
          200: {
            type: "object",
            properties: {
              type: { type: "string", enum: ["email", "conversation"] },
              output: { type: "object", additionalProperties: true },
              message: { type: "string" },
              html: { type: "string" },
              tokenUsage: {
                type: "object",
                properties: {
                  promptTokens: { type: "number" },
                  completionTokens: { type: "number" },
                  totalTokens: { type: "number" },
                  modelName: { type: "string" },
                },
              },
            },
          },
          400: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const body = req.body as EmailRequestBody;
      const locale = parseLocale(body.locale);

      if (!body.task || typeof body.task !== "string") {
        reply.status(400);
        return { error: getErrorMessage(locale, "missingTask") };
      }

      if (!tenantService.validateTenantId(body.tenantId)) {
        reply.status(400);
        return { error: getErrorMessage(locale, "missingTenantId") };
      }

      const { canProceed, authToken } = await checkTokensBeforeGeneration(
        req,
        reply,
        locale,
        body.tenantId
      );
      if (!canProceed) {
        return;
      }

      const branding: TenantBranding | undefined = body.branding
        ? { tenantId: body.tenantId, ...body.branding }
        : undefined;

      const taskWithBranding = buildTaskWithBranding(body.task, branding);

      logger.info(
        {
          task: body.task,
          tenantId: body.tenantId,
          userId: body.userId,
          locale,
        },
        "Email JSON request received"
      );

      try {
        const result = await runAgentWithConversation(taskWithBranding, {
          userId: body.userId,
          useCache: body.useCache ?? true,
          locale,
        });

        if (authToken) {
          await logTokenUsageAfterGeneration(
            authToken,
            body.userId,
            body.tenantId,
            result.tokenUsage,
            "email_json"
          );
        }

        if (result.type === "conversation") {
          return {
            type: "conversation",
            message: result.message,
            tokenUsage: result.tokenUsage,
          };
        }

        let html: string | undefined;
        try {
          html = await renderEmail(result.output);
        } catch (renderError) {
          logger.warn(
            { error: renderError, template: result.output.template },
            "Failed to render HTML for email JSON response"
          );
        }

        return {
          type: "email",
          output: result.output,
          html,
          tokenUsage: result.tokenUsage,
        };
      } catch (error) {
        logger.error(
          { error, task: body.task, tenantId: body.tenantId },
          "Failed to generate email JSON"
        );
        reply.status(500);
        return {
          error:
            error instanceof Error
              ? error.message
              : getErrorMessage(locale, "unknownError"),
        };
      }
    }
  );

  app.post(
    "/email/refine",
    {
      schema: {
        tags: ["email"],
        summary: "Refine existing template",
        description:
          "Takes an existing template and refines it based on the provided instructions",
        body: refineBodySchema,
        response: {
          200: {
            type: "object",
            properties: {
              output: { type: "object", additionalProperties: true },
              html: { type: "string" },
              tokenUsage: {
                type: "object",
                properties: {
                  promptTokens: { type: "number" },
                  completionTokens: { type: "number" },
                  totalTokens: { type: "number" },
                  modelName: { type: "string" },
                },
              },
            },
          },
          400: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const body = req.body as RefineRequestBody;
      const locale = parseLocale(body.locale);

      if (!body.task || typeof body.task !== "string") {
        reply.status(400);
        return { error: getErrorMessage(locale, "missingTask") };
      }

      if (!tenantService.validateTenantId(body.tenantId)) {
        reply.status(400);
        return { error: getErrorMessage(locale, "missingTenantId") };
      }

      if (!body.currentTemplate) {
        reply.status(400);
        return { error: "Current template is required" };
      }

      const { canProceed, authToken } = await checkTokensBeforeGeneration(
        req,
        reply,
        locale,
        body.tenantId
      );
      if (!canProceed) {
        return;
      }

      const branding: TenantBranding | undefined = body.branding
        ? { tenantId: body.tenantId, ...body.branding }
        : undefined;

      const currentTemplateJson = JSON.stringify(body.currentTemplate, null, 2);
      const refinementTask = `I have an existing email template that I want to modify. Here is the current state of the template:

\`\`\`json
${currentTemplateJson}
\`\`\`

Please refine this template according to the following instruction: ${body.task}

Keep the same template type (${body.currentTemplate.template}) and maintain the overall structure, but apply the requested changes. Return the complete updated template.`;

      const taskWithBranding = buildTaskWithBranding(refinementTask, branding);

      logger.info(
        {
          task: body.task,
          tenantId: body.tenantId,
          userId: body.userId,
          templateType: body.currentTemplate.template,
          locale,
        },
        "Email refine request received"
      );

      try {
        const result = await runEmailAgent(taskWithBranding, {
          userId: body.userId,
          useCache: false,
          locale,
        });

        let html: string | undefined;
        try {
          html = await renderEmail(result.output);
        } catch (renderError) {
          logger.warn(
            { error: renderError, template: result.output.template },
            "Failed to render HTML for refine response"
          );
        }

        if (authToken) {
          await logTokenUsageAfterGeneration(
            authToken,
            body.userId,
            body.tenantId,
            result.tokenUsage,
            "email_refine"
          );
        }

        return {
          output: result.output,
          html,
          tokenUsage: result.tokenUsage,
        };
      } catch (error) {
        logger.error(
          { error, task: body.task, tenantId: body.tenantId },
          "Failed to refine template"
        );
        reply.status(500);
        return {
          error:
            error instanceof Error
              ? error.message
              : getErrorMessage(locale, "unknownError"),
        };
      }
    }
  );

  app.get(
    "/stats/:userId",
    {
      schema: {
        tags: ["stats"],
        summary: "Get usage statistics",
        description: "Returns usage statistics for a specific user",
        params: {
          type: "object",
          properties: {
            userId: { type: "string" },
          },
          required: ["userId"],
        },
        response: {
          200: statsResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const { userId } = req.params as { userId: string };

      const stats = getAgentUsageStats(userId);

      if (!stats) {
        reply.status(404);
        return { error: getErrorMessage("en-US", "userNotFound") };
      }

      return stats;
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

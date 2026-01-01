import { TenantBranding } from "@/application/services/tenantService";
import { Locale } from "@/core/i18n";

const brandingSchema = {
  type: "object",
  properties: {
    brandName: { type: "string", nullable: true },
    primaryColor: { type: "string", nullable: true },
    secondaryColor: { type: "string", nullable: true },
    font: { type: "string", nullable: true },
    logoUrl: { type: "string", nullable: true },
  },
} as const;

const currentTemplateSchema = {
  type: "object",
  properties: {
    template: { type: "string", description: "Template type (e.g., media_digest)", minLength: 1, maxLength: 100 },
    subject: { type: "string", description: "Current email subject", minLength: 1, maxLength: 500 },
    props: { type: "object", additionalProperties: true, description: "Current template props" },
    blocks: {
      type: "array",
      items: { type: "object", additionalProperties: true },
      description: "Current blocks array (for media_digest)",
    },
  },
} as const;

const taskBodySchema = {
  type: "object",
  required: ["task", "tenantId"],
  properties: {
    task: { 
      type: "string", 
      description: "Email generation task description",
      minLength: 1,
      maxLength: 5000,
    },
    tenantId: {
      type: "string",
      description: "Tenant ID from external service",
      format: "uuid",
    },
    userId: {
      type: "string",
      description: "Optional user ID for rate limiting and caching",
      format: "uuid",
    },
    locale: {
      type: "string",
      enum: ["en-US", "ru-RU"],
      default: "en-US",
      description: "Locale for response messages and agent output (en-US, ru-RU)",
    },
    branding: {
      ...brandingSchema,
      description: "Optional tenant branding configuration",
    },
    useCache: {
      type: "boolean",
      default: true,
      description: "Whether to use cached results",
    },
    currentTemplate: {
      ...currentTemplateSchema,
      description: "Optional current template state for modification requests. When provided, the agent will modify this template instead of creating a new one.",
    },
  },
} as const;

const emailPreviewResponseSchema = {
  type: "object",
  properties: {
    template: { type: "string" },
    subject: { type: "string" },
    html: { type: "string" },
  },
} as const;

const emailGenerateResponseSchema = {
  type: "object",
  properties: {
    template: { type: "string" },
    subject: { type: "string" },
    html: { type: "string" },
    plainText: { type: "string" },
    metadata: {
      type: "object",
      properties: {
        renderedAt: { type: "string" },
        size: { type: "number" },
        blockCount: { type: "number" },
      },
    },
  },
} as const;

const errorResponseSchema = {
  type: "object",
  properties: {
    error: { type: "string" },
  },
} as const;

const healthResponseSchema = {
  type: "object",
  properties: {
    status: { type: "string" },
    timestamp: { type: "string" },
    uptime: { type: "number" },
  },
} as const;

const statsResponseSchema = {
  type: "object",
  properties: {
    userId: { type: "string" },
    rateLimiting: {
      type: "object",
      properties: {
        rateLimit: {
          type: "object",
          properties: {
            allowed: { type: "boolean" },
            remaining: { type: "number" },
            resetAt: { type: "number" },
            retryAfterMs: { type: "number" },
          },
        },
        quota: {
          type: "object",
          properties: {
            dailyRemaining: { type: "number" },
            monthlyRemaining: { type: "number" },
            dailyUsed: { type: "number" },
            monthlyUsed: { type: "number" },
          },
        },
      },
    },
    cache: {
      type: "object",
      properties: {
        size: { type: "number" },
        maxSize: { type: "number" },
        ttlMs: { type: "number" },
      },
    },
    monitoring: {
      type: "object",
      properties: {
        metrics: { type: "object" },
        alerts: { type: "array" },
        uptime: { type: "number" },
        startTime: { type: "number" },
      },
    },
  },
} as const;

interface CurrentTemplate {
  template: string;
  subject: string;
  props?: Record<string, unknown>;
  blocks?: Array<Record<string, unknown>>;
}

interface EmailRequestBody {
  task: string;
  tenantId: string;
  userId?: string;
  locale?: Locale;
  branding?: Omit<TenantBranding, "tenantId">;
  useCache?: boolean;
  currentTemplate?: CurrentTemplate;
}

const refineBodySchema = {
  type: "object",
  required: ["task", "tenantId", "currentTemplate"],
  properties: {
    task: {
      type: "string",
      description: "Refinement instruction (e.g., 'make it more formal', 'add a CTA button')",
      minLength: 1,
      maxLength: 2000,
    },
    tenantId: {
      type: "string",
      description: "Tenant ID from external service",
      format: "uuid",
    },
    userId: {
      type: "string",
      description: "Optional user ID for rate limiting and caching",
      format: "uuid",
    },
    locale: {
      type: "string",
      enum: ["en-US", "ru-RU"],
      default: "en-US",
      description: "Locale for response messages and agent output",
    },
    currentTemplate: {
      ...currentTemplateSchema,
      required: ["template", "subject"],
      description: "The current template state to refine",
    },
    branding: {
      ...brandingSchema,
      description: "Optional tenant branding configuration",
    },
  },
} as const;

interface RefineRequestBody {
  task: string;
  tenantId: string;
  userId?: string;
  locale?: Locale;
  currentTemplate: CurrentTemplate;
  branding?: Omit<TenantBranding, "tenantId">;
}

export {
  taskBodySchema,
  refineBodySchema,
  emailGenerateResponseSchema,
  emailPreviewResponseSchema,
  errorResponseSchema,
  healthResponseSchema,
  statsResponseSchema,
  EmailRequestBody,
  RefineRequestBody,
  CurrentTemplate,
};

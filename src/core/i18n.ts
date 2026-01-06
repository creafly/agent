import { readFileSync } from "fs";
import { join } from "path";
import { logger } from "@/core/logger";

export type Locale = "en-US" | "ru-RU";

export const DEFAULT_LOCALE: Locale = "en-US";
export const SUPPORTED_LOCALES: Locale[] = ["en-US", "ru-RU"];

export interface LocaleMessages {
  errors: {
    missingTask: string;
    missingTenantId: string;
    invalidLocale: string;
    userNotFound: string;
    unknownError: string;
    rateLimitExceeded: string;
    agentNoResponse: string;
    agentFailedRetries: string;
    tokenLimitExceeded: string;
    noActiveSubscription: string;
    missingAuthorization: string;
    unauthorized: string;
    tenantNotFound: string;
    accessDenied: string;
  };
  agent: {
    preferredLanguage: string;
    languageInstruction: string;
  };
  templates: {
    types: {
      media_digest: string;
      welcome: string;
      newsletter: string;
      order_confirmation: string;
      password_reset: string;
    };
  };
  progress: {
    queued: string;
    processing: string;
    generating: string;
    refining: string;
    rendering: string;
    finalizing: string;
  };
  agentEvents: {
    thinking: string;
    processingAttachments: string;
    callingTool: string;
    toolCompleted: string;
    generatingImage: string;
    generatingVideo: string;
  };
}

const localeCache = new Map<Locale, LocaleMessages>();

function loadLocale(locale: Locale): LocaleMessages {
  const cached = localeCache.get(locale);
  if (cached) {
    return cached;
  }

  try {
    const filePath = join(process.cwd(), "resources", `${locale}.json`);
    const content = readFileSync(filePath, "utf-8");
    const messages = JSON.parse(content) as LocaleMessages;
    localeCache.set(locale, messages);
    logger.debug({ locale }, "Locale loaded");
    return messages;
  } catch (error) {
    logger.error(
      { locale, error },
      "Failed to load locale, falling back to default"
    );
    if (locale !== DEFAULT_LOCALE) {
      return loadLocale(DEFAULT_LOCALE);
    }
    return getHardcodedFallback();
  }
}

function getHardcodedFallback(): LocaleMessages {
  return {
    errors: {
      missingTask: "Missing or invalid 'task' field",
      missingTenantId: "Missing or invalid 'tenantId' field",
      invalidLocale: "Invalid locale. Supported: en-US, ru-RU",
      userNotFound: "User not found",
      unknownError: "Unknown error",
      rateLimitExceeded: "Rate limit exceeded. Please try again later.",
      agentNoResponse: "Agent did not return structured response",
      agentFailedRetries: "Agent failed after all retries",
      tokenLimitExceeded: "Token limit exceeded. Please upgrade your subscription to continue generating content.",
      noActiveSubscription: "No active subscription. Please subscribe to a plan to generate content.",
      missingAuthorization: "Authorization header is required",
      unauthorized: "Unauthorized. Please login again.",
      tenantNotFound: "Tenant not found or inactive.",
      accessDenied: "Access denied. You are not a member of this tenant.",
    },
    agent: {
      preferredLanguage: "English",
      languageInstruction: "Respond in English.",
    },
    templates: {
      types: {
        media_digest: "Flexible block-based email template for rich content",
        welcome: "Welcome email for new users",
        newsletter: "Flexible newsletter template with custom blocks for articles and content",
        order_confirmation: "Order confirmation email with items and totals",
        password_reset: "Password reset email with secure link",
      },
    },
    progress: {
      queued: "Task queued...",
      processing: "Processing started...",
      generating: "Generating content...",
      refining: "Refining template...",
      rendering: "Rendering email...",
      finalizing: "Finalizing...",
    },
    agentEvents: {
      thinking: "Analyzing request...",
      processingAttachments: "Processing attached files...",
      callingTool: "Calling {toolName}...",
      toolCompleted: "{toolName} completed",
      generatingImage: "Generating image...",
      generatingVideo: "Generating video...",
    },
  };
}

export function isValidLocale(locale: string): locale is Locale {
  return SUPPORTED_LOCALES.includes(locale as Locale);
}

export function parseLocale(locale: string | undefined): Locale {
  if (!locale) {
    return DEFAULT_LOCALE;
  }
  return isValidLocale(locale) ? locale : DEFAULT_LOCALE;
}

export function getMessages(locale: Locale): LocaleMessages {
  return loadLocale(locale);
}

export function getErrorMessage(
  locale: Locale,
  key: keyof LocaleMessages["errors"]
): string {
  const messages = getMessages(locale);
  return messages.errors[key];
}

export function getAgentLanguageInstruction(locale: Locale): string {
  const messages = getMessages(locale);
  return messages.agent.languageInstruction;
}

export function getTemplateTypeDescription(
  locale: Locale,
  type: keyof LocaleMessages["templates"]["types"]
): string {
  const messages = getMessages(locale);
  return messages.templates.types[type];
}

export function getProgressMessage(
  locale: Locale,
  key: keyof LocaleMessages["progress"]
): string {
  const messages = getMessages(locale);
  return messages.progress[key];
}

export function getAgentEventMessage(
  locale: Locale,
  key: keyof LocaleMessages["agentEvents"],
  params?: Record<string, string>
): string {
  const messages = getMessages(locale);
  let message = messages.agentEvents[key];
  if (params) {
    for (const [paramKey, paramValue] of Object.entries(params)) {
      message = message.replace(`{${paramKey}}`, paramValue);
    }
  }
  return message;
}

export function preloadLocales(): void {
  for (const locale of SUPPORTED_LOCALES) {
    loadLocale(locale);
  }
  logger.info({ locales: SUPPORTED_LOCALES }, "Locales preloaded");
}

export function clearLocaleCache(): void {
  localeCache.clear();
}

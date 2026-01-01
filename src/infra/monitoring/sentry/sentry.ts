import * as Sentry from "@sentry/node";
import { logger } from "@/core/logger";
import { SentryConfig } from "@/infra/monitoring/sentry/config";

let isInitialized = false;

export function initSentry(config: SentryConfig): void {
  if (isInitialized) {
    logger.warn("Sentry already initialized, skipping");
    return;
  }

  if (!config.dsn) {
    logger.warn("Sentry DSN not provided, error tracking disabled");
    return;
  }

  Sentry.init({
    dsn: config.dsn,
    environment: config.environment,
    release: config.release,
    tracesSampleRate: config.tracesSampleRate ?? 0.1,
    profilesSampleRate: config.profilesSampleRate ?? 0.1,
    integrations: [
      Sentry.httpIntegration(),
      Sentry.onUncaughtExceptionIntegration(),
      Sentry.onUnhandledRejectionIntegration(),
    ],
  });

  isInitialized = true;
  logger.info({ environment: config.environment }, "Sentry initialized");
}

export function captureException(
  error: Error,
  context?: Record<string, unknown>
): string {
  if (!isInitialized) {
    logger.error({ error, context }, "Error captured (Sentry not initialized)");
    return "";
  }

  return Sentry.captureException(error, {
    extra: context,
  });
}

export function captureMessage(
  message: string,
  level: Sentry.SeverityLevel = "info",
  context?: Record<string, unknown>
): string {
  if (!isInitialized) {
    logger.info(
      { message, level, context },
      "Message captured (Sentry not initialized)"
    );
    return "";
  }

  return Sentry.captureMessage(message, {
    level,
    extra: context,
  });
}

export function setUser(user: {
  id: string;
  email?: string;
  tenantId?: string;
}): void {
  if (!isInitialized) return;

  Sentry.setUser({
    id: user.id,
    email: user.email,
    ...(user.tenantId && { tenant_id: user.tenantId }),
  });
}

export function clearUser(): void {
  if (!isInitialized) return;
  Sentry.setUser(null);
}

export function addBreadcrumb(
  category: string,
  message: string,
  level: Sentry.SeverityLevel = "info",
  data?: Record<string, unknown>
): void {
  if (!isInitialized) return;

  Sentry.addBreadcrumb({
    category,
    message,
    level,
    data,
    timestamp: Date.now() / 1000,
  });
}

export function startTransaction(name: string, op: string) {
  if (!isInitialized) return null;

  return Sentry.startSpan({ name, op }, (span) => span);
}

export async function flushSentry(timeout: number = 2000): Promise<boolean> {
  if (!isInitialized) return true;

  return Sentry.flush(timeout);
}

export { Sentry };

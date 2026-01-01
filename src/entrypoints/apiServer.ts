import { initTracing, shutdownTracing } from "@/infra/tracing";

initTracing();

import { buildApp } from "@/api/app";
import { appConfig } from "@/core/config/appConfig";
import { logger } from "@/core/logger";
import { initSentry, flushSentry } from "@/infra/monitoring/sentry/sentry";
import {
  OutboxWorker,
  outboxRepository,
  UsageEventHandler,
} from "@/infra/outbox";

async function main() {
  try {
    initSentry({
      dsn: process.env.SENTRY_DSN ?? "",
      environment: process.env.NODE_ENV ?? "development",
      release: appConfig.APPLICATION_VERSION,
      tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE) || 0.1,
    });

    const app = await buildApp();

    const outboxWorker = new OutboxWorker(
      outboxRepository,
      new UsageEventHandler(),
      {
        pollIntervalMs: 1000,
        batchSize: 100,
        maxRetries: 10,
      }
    );
    outboxWorker.start();

    await app.listen({
      port: appConfig.API_PORT,
      host: appConfig.API_HOST,
    });

    logger.info(
      {
        port: appConfig.API_PORT,
        host: appConfig.API_HOST,
        docs: `http://localhost:${appConfig.API_PORT}/docs`,
        metrics: `http://localhost:${appConfig.API_PORT}/metrics`,
      },
      "Server started"
    );

    const shutdown = async (signal: string) => {
      logger.info({ signal }, "Shutdown signal received");
      outboxWorker.stop();
      await flushSentry(2000);
      await shutdownTracing();
      await app.close();
      process.exit(0);
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (error) {
    logger.error({ error }, "Failed to start server");
    process.exit(1);
  }
}

main();

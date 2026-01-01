import { logger } from "@/core/logger";
import { OutboxRepository } from "./repository";
import type { EventHandler, OutboxConfig, OutboxEvent } from "./types";
import { defaultOutboxConfig } from "./types";

function calculateRetryDelay(retryCount: number): number {
  const delays = [
    1000,
    2000,
    4000,
    8000,
    16000,
    30000,
    60000,
    5 * 60 * 1000,
    10 * 60 * 1000,
    30 * 60 * 1000,
  ];
  return delays[Math.min(retryCount, delays.length - 1)];
}

export class OutboxWorker {
  private readonly repository: OutboxRepository;
  private readonly handler: EventHandler;
  private readonly config: OutboxConfig;
  private processInterval: NodeJS.Timeout | null = null;
  private cleanupInterval: NodeJS.Timeout | null = null;
  private isRunning = false;

  constructor(
    repository: OutboxRepository,
    handler: EventHandler,
    config: Partial<OutboxConfig> = {}
  ) {
    this.repository = repository;
    this.handler = handler;
    this.config = { ...defaultOutboxConfig, ...config };
  }

  start(): void {
    if (this.isRunning) {
      logger.warn("Outbox worker already running");
      return;
    }

    this.isRunning = true;
    logger.info("Starting outbox worker");

    this.processInterval = setInterval(
      () => this.processBatch(),
      this.config.pollIntervalMs
    );

    this.cleanupInterval = setInterval(
      () => this.runCleanup(),
      this.config.cleanupIntervalMs
    );

    logger.info("Outbox worker started");
  }

  stop(): void {
    if (!this.isRunning) {
      return;
    }

    this.isRunning = false;
    logger.info("Stopping outbox worker");

    if (this.processInterval) {
      clearInterval(this.processInterval);
      this.processInterval = null;
    }

    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }

    logger.info("Outbox worker stopped");
  }

  private async processBatch(): Promise<void> {
    try {
      const events = await this.repository.getPending(this.config.batchSize);

      if (events.length === 0) {
        return;
      }

      logger.debug({ count: events.length }, "Processing outbox events");

      for (const event of events) {
        await this.processEvent(event);
      }
    } catch (error) {
      logger.error({ error }, "Error fetching pending outbox events");
    }
  }

  private async processEvent(event: OutboxEvent): Promise<void> {
    try {
      await this.handler.handle(event);
      await this.repository.markProcessed(event.id);
      logger.debug({ eventId: event.id }, "Outbox event processed");
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      if (event.retryCount >= this.config.maxRetries - 1) {
        logger.error(
          {
            eventId: event.id,
            retryCount: event.retryCount,
            error: errorMessage,
          },
          "Outbox event failed after max retries"
        );
        await this.repository.markFailed(event.id, errorMessage);
      } else {
        const delay = calculateRetryDelay(event.retryCount);
        const nextRetryAt = new Date(Date.now() + delay);

        logger.warn(
          {
            eventId: event.id,
            retryCount: event.retryCount + 1,
            nextRetryAt,
            error: errorMessage,
          },
          "Outbox event failed, scheduling retry"
        );
        await this.repository.incrementRetry(
          event.id,
          nextRetryAt,
          errorMessage
        );
      }
    }
  }

  private async runCleanup(): Promise<void> {
    try {
      logger.debug("Running outbox cleanup");

      const processedCount = await this.repository.deleteOldProcessed(
        this.config.retentionHours
      );
      const failedCount = await this.repository.deleteOldFailed(
        this.config.failedRetentionDays
      );

      if (processedCount > 0 || failedCount > 0) {
        logger.info(
          { processedDeleted: processedCount, failedDeleted: failedCount },
          "Outbox cleanup completed"
        );
      }
    } catch (error) {
      logger.error({ error }, "Error during outbox cleanup");
    }
  }
}

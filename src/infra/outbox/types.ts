export interface OutboxEvent {
  id: string;
  eventType: string;
  payload: Record<string, unknown>;
  status: "pending" | "processed" | "failed";
  retryCount: number;
  nextRetryAt: Date | null;
  processedAt: Date | null;
  lastErrorAt: Date | null;
  lastError: string | null;
  createdAt: Date;
}

export interface UsageLoggedPayload {
  userId: string;
  tokensUsed: number;
  operation: string;
  authToken: string;
  tenantId?: string;
}

export type EventPayload = UsageLoggedPayload | Record<string, unknown>;

export interface EventHandler {
  handle(event: OutboxEvent): Promise<void>;
}

export interface OutboxConfig {
  pollIntervalMs: number;
  batchSize: number;
  maxRetries: number;
  cleanupIntervalMs: number;
  retentionHours: number;
  failedRetentionDays: number;
}

export const defaultOutboxConfig: OutboxConfig = {
  pollIntervalMs: 1000,
  batchSize: 100,
  maxRetries: 10,
  cleanupIntervalMs: 60 * 60 * 1000,
  retentionHours: 24,
  failedRetentionDays: 7,
};

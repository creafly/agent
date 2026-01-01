import { prisma } from "@/infra/prisma";
import type { Prisma } from "../../../generated/prisma/client";
import type { OutboxEvent, EventPayload } from "./types";

export class OutboxRepository {
  async create(eventType: string, payload: EventPayload): Promise<OutboxEvent> {
    const event = await prisma.outboxEvent.create({
      data: {
        eventType,
        payload: payload as Prisma.InputJsonValue,
        status: "pending",
        retryCount: 0,
      },
    });

    return this.mapToOutboxEvent(event);
  }

  async getPending(limit: number): Promise<OutboxEvent[]> {
    const events = await prisma.outboxEvent.findMany({
      where: {
        status: "pending",
        OR: [{ nextRetryAt: null }, { nextRetryAt: { lte: new Date() } }],
      },
      orderBy: { createdAt: "asc" },
      take: limit,
    });

    return events.map((e) => this.mapToOutboxEvent(e));
  }

  async markProcessed(id: string): Promise<void> {
    await prisma.outboxEvent.update({
      where: { id },
      data: {
        status: "processed",
        processedAt: new Date(),
      },
    });
  }

  async markFailed(id: string, error: string): Promise<void> {
    await prisma.outboxEvent.update({
      where: { id },
      data: {
        status: "failed",
        lastError: error,
        lastErrorAt: new Date(),
      },
    });
  }

  async incrementRetry(
    id: string,
    nextRetryAt: Date,
    error: string
  ): Promise<void> {
    await prisma.outboxEvent.update({
      where: { id },
      data: {
        retryCount: { increment: 1 },
        nextRetryAt,
        lastError: error,
        lastErrorAt: new Date(),
      },
    });
  }

  async deleteOldProcessed(olderThanHours: number): Promise<number> {
    const cutoff = new Date(Date.now() - olderThanHours * 60 * 60 * 1000);
    const result = await prisma.outboxEvent.deleteMany({
      where: {
        status: "processed",
        processedAt: { lt: cutoff },
      },
    });
    return result.count;
  }

  async deleteOldFailed(olderThanDays: number): Promise<number> {
    const cutoff = new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000);
    const result = await prisma.outboxEvent.deleteMany({
      where: {
        status: "failed",
        createdAt: { lt: cutoff },
      },
    });
    return result.count;
  }

  private mapToOutboxEvent(event: {
    id: string;
    eventType: string;
    payload: unknown;
    status: string;
    retryCount: number;
    nextRetryAt: Date | null;
    processedAt: Date | null;
    lastErrorAt: Date | null;
    lastError: string | null;
    createdAt: Date;
  }): OutboxEvent {
    return {
      id: event.id,
      eventType: event.eventType,
      payload: event.payload as Record<string, unknown>,
      status: event.status as "pending" | "processed" | "failed",
      retryCount: event.retryCount,
      nextRetryAt: event.nextRetryAt,
      processedAt: event.processedAt,
      lastErrorAt: event.lastErrorAt,
      lastError: event.lastError,
      createdAt: event.createdAt,
    };
  }
}

export const outboxRepository = new OutboxRepository();

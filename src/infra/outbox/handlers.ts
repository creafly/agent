import { logger } from "@/core/logger";
import { subscriptionsClient, type LogUsageRequest } from "@/infra/subscriptions/client";
import type { EventHandler, OutboxEvent, UsageLoggedPayload } from "./types";

export class UsageEventHandler implements EventHandler {
	async handle(event: OutboxEvent): Promise<void> {
		switch (event.eventType) {
			case "usage.logged":
				await this.handleUsageLogged(event);
				break;
			default:
				logger.warn({ eventType: event.eventType }, "Unknown event type in outbox");
		}
	}

	private async handleUsageLogged(event: OutboxEvent): Promise<void> {
		const payload = event.payload as unknown as UsageLoggedPayload;

		const request: LogUsageRequest = {
			tenantId: payload.tenantId,
			userId: payload.userId,
			inputTokens: payload.inputTokens,
			outputTokens: payload.outputTokens,
		};

		logger.debug(
			{
				eventId: event.id,
				userId: payload.userId,
				tenantId: payload.tenantId,
				inputTokens: payload.inputTokens,
				outputTokens: payload.outputTokens,
			},
			"Processing usage.logged event",
		);

		const isBackgroundJob = payload.authToken === "background-job";
		const success = isBackgroundJob
			? await subscriptionsClient.logUsageInternal(request)
			: await subscriptionsClient.logUsage(request, payload.authToken);

		if (!success) {
			throw new Error("Failed to log usage to subscriptions service");
		}

		logger.info(
			{ eventId: event.id, operation: payload.operation },
			"Usage logged successfully via outbox",
		);
	}
}

export class LogEventHandler implements EventHandler {
	async handle(event: OutboxEvent): Promise<void> {
		logger.info(
			{ eventId: event.id, eventType: event.eventType, payload: event.payload },
			"Outbox event processed (log handler)",
		);
	}
}

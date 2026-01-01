import { logger } from "@/core/logger";
import type { SSEEvent, JobStatus } from "./types";

interface JobSubscriber {
	id: string;
	userId: string;
	tenantId: string;
	lastEventId: number;
	send: (event: SSEEvent) => void;
	close: () => void;
}

export class SSEEventManager {
	private subscribers: Map<string, Map<string, JobSubscriber>> = new Map();
	private eventHistory: Map<string, SSEEvent[]> = new Map();
	private maxHistoryPerJob = 100;
	private heartbeatInterval: NodeJS.Timeout | null = null;
	private heartbeatIntervalMs = 15000;

	start(): void {
		if (this.heartbeatInterval) {
			return;
		}

		this.heartbeatInterval = setInterval(() => this.sendHeartbeats(), this.heartbeatIntervalMs);

		logger.info("SSE Event Manager started");
	}

	stop(): void {
		if (this.heartbeatInterval) {
			clearInterval(this.heartbeatInterval);
			this.heartbeatInterval = null;
		}

		for (const [_, subscribers] of this.subscribers) {
			for (const [, subscriber] of subscribers) {
				subscriber.close();
			}
		}

		this.subscribers.clear();
		this.eventHistory.clear();

		logger.info("SSE Event Manager stopped");
	}

	subscribe(
		jobId: string,
		subscriberId: string,
		userId: string,
		tenantId: string,
		send: (event: SSEEvent) => void,
		close: () => void,
		lastEventId?: number,
	): () => void {
		if (!this.subscribers.has(jobId)) {
			this.subscribers.set(jobId, new Map());
		}

		const jobSubscribers = this.subscribers.get(jobId)!;

		const subscriber: JobSubscriber = {
			id: subscriberId,
			userId,
			tenantId,
			lastEventId: lastEventId || 0,
			send,
			close,
		};

		jobSubscribers.set(subscriberId, subscriber);

		logger.debug(
			{ jobId, subscriberId, subscriberCount: jobSubscribers.size },
			"SSE subscriber added",
		);

		if (lastEventId !== undefined) {
			this.sendMissedEvents(jobId, subscriber);
		}

		return () => {
			this.unsubscribe(jobId, subscriberId);
		};
	}

	unsubscribe(jobId: string, subscriberId: string): void {
		const jobSubscribers = this.subscribers.get(jobId);
		if (!jobSubscribers) {
			return;
		}

		jobSubscribers.delete(subscriberId);

		if (jobSubscribers.size === 0) {
			this.subscribers.delete(jobId);
		}

		logger.debug({ jobId, subscriberId }, "SSE subscriber removed");
	}

	emit(event: SSEEvent): boolean {
		const jobId = "jobId" in event ? event.jobId : "";

		this.storeEvent(jobId, event);

		const jobSubscribers = this.subscribers.get(jobId);
		if (!jobSubscribers || jobSubscribers.size === 0) {
			return false;
		}

		for (const [subscriberId, subscriber] of jobSubscribers) {
			try {
				subscriber.send(event);
				subscriber.lastEventId = this.getEventId(event);
			} catch (error) {
				logger.error({ error, jobId, subscriberId }, "Failed to send SSE event");
				this.unsubscribe(jobId, subscriberId);
			}
		}

		return true;
	}

	getSubscriberCount(jobId: string): number {
		return this.subscribers.get(jobId)?.size || 0;
	}

	hasSubscribers(jobId: string): boolean {
		return (this.subscribers.get(jobId)?.size || 0) > 0;
	}

	clearHistory(jobId: string): void {
		this.eventHistory.delete(jobId);
	}

	getHistory(jobId: string): SSEEvent[] {
		return this.eventHistory.get(jobId) || [];
	}

	private storeEvent(jobId: string, event: SSEEvent): void {
		if (!this.eventHistory.has(jobId)) {
			this.eventHistory.set(jobId, []);
		}

		const history = this.eventHistory.get(jobId)!;
		history.push(event);

		if (history.length > this.maxHistoryPerJob) {
			history.splice(0, history.length - this.maxHistoryPerJob);
		}
	}

	private sendMissedEvents(jobId: string, subscriber: JobSubscriber): void {
		const history = this.eventHistory.get(jobId);
		if (!history) {
			return;
		}

		for (const event of history) {
			const eventId = this.getEventId(event);
			if (eventId > subscriber.lastEventId) {
				try {
					subscriber.send(event);
					subscriber.lastEventId = eventId;
				} catch (error) {
					logger.error(
						{ error, jobId, subscriberId: subscriber.id },
						"Failed to send missed SSE event",
					);
					break;
				}
			}
		}
	}

	private getEventId(event: SSEEvent): number {
		if (event.type === "job:chunk") {
			return event.position;
		}
		return new Date(event.timestamp).getTime();
	}

	private sendHeartbeats(): void {
		for (const [jobId, subscribers] of this.subscribers) {
			if (subscribers.size === 0) {
				continue;
			}

			const heartbeat: SSEEvent = {
				type: "job:heartbeat",
				jobId,
				status: "processing" as JobStatus,
				progress: 0,
				timestamp: new Date().toISOString(),
			};

			for (const [subscriberId, subscriber] of subscribers) {
				try {
					subscriber.send(heartbeat);
				} catch (error) {
					logger.debug(
						{ error, jobId, subscriberId },
						"Failed to send heartbeat, removing subscriber",
					);
					this.unsubscribe(jobId, subscriberId);
				}
			}
		}
	}
}

export const sseEventManager = new SSEEventManager();

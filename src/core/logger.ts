import pino, { type Logger, type TransportTargetOptions } from "pino";
import { appConfig } from "@/core/config/appConfig";

function createTransports(): TransportTargetOptions[] {
	const targets: TransportTargetOptions[] = [
		{
			target: "pino/file",
			options: { destination: 1 },
			level: appConfig.LOG_LEVEL,
		},
	];

	if (appConfig.LOKI_ENABLED) {
		targets.push({
			target: "pino-loki",
			options: {
				batching: true,
				interval: 5,
				host: appConfig.LOKI_URL,
				labels: {
					service: "content-agent",
					environment: appConfig.ENVIRONMENT,
				},
			},
			level: appConfig.LOG_LEVEL,
		});
	}

	return targets;
}

const transport = pino.transport({
	targets: createTransports(),
});

export const logger = pino(
	{
		level: appConfig.LOG_LEVEL,
		base: {
			service: "content-agent",
		},
		timestamp: pino.stdTimeFunctions.isoTime,
	},
	transport,
);

export function createRequestLogger(requestId: string): Logger {
	return logger.child({ requestId });
}

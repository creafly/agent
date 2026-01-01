import pino, { type Logger } from "pino";
import { appConfig } from "@/core/config/appConfig";

export const logger = pino({
  level: appConfig.LOG_LEVEL,
  base: {
    service: "content-agent",
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});

export function createRequestLogger(requestId: string): Logger {
  return logger.child({ requestId });
}

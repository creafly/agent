import { NodeSDK } from "@opentelemetry/sdk-node";
import { getNodeAutoInstrumentations } from "@opentelemetry/auto-instrumentations-node";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-grpc";
import { Resource } from "@opentelemetry/resources";
import {
  ATTR_SERVICE_NAME,
  ATTR_SERVICE_VERSION,
} from "@opentelemetry/semantic-conventions";
import { SEMRESATTRS_DEPLOYMENT_ENVIRONMENT } from "@opentelemetry/semantic-conventions";
import { appConfig } from "@/core/config/appConfig";
import { logger } from "@/core/logger";

let sdk: NodeSDK | null = null;

export function initTracing(): void {
  if (!appConfig.TRACING_ENABLED) {
    logger.info("Tracing is disabled");
    return;
  }

  const exporter = new OTLPTraceExporter({
    url: `http://${appConfig.OTLP_ENDPOINT}`,
  });

  const resource = new Resource({
    [ATTR_SERVICE_NAME]: appConfig.APPLICATION_NAME,
    [ATTR_SERVICE_VERSION]: appConfig.SERVICE_VERSION,
    [SEMRESATTRS_DEPLOYMENT_ENVIRONMENT]: appConfig.ENVIRONMENT,
  });

  sdk = new NodeSDK({
    resource,
    traceExporter: exporter,
    instrumentations: [
      getNodeAutoInstrumentations({
        "@opentelemetry/instrumentation-fs": { enabled: false },
        "@opentelemetry/instrumentation-http": { enabled: true },
        "@opentelemetry/instrumentation-fastify": { enabled: true },
        "@opentelemetry/instrumentation-pg": { enabled: true },
      }),
    ],
  });

  sdk.start();
  logger.info(
    { endpoint: appConfig.OTLP_ENDPOINT },
    "OpenTelemetry tracing initialized"
  );
}

export async function shutdownTracing(): Promise<void> {
  if (sdk) {
    try {
      await sdk.shutdown();
      logger.info("OpenTelemetry tracing shut down");
    } catch (error) {
      logger.error({ error }, "Error shutting down tracing");
    }
  }
}

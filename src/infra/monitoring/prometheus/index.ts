import { logger } from "@/core/logger";
import * as promClient from "prom-client";

promClient.collectDefaultMetrics({
  prefix: "content_agent_",
});

const agentRequestsTotal = new promClient.Counter({
  name: "content_agent_requests_total",
  help: "Total number of agent requests",
  labelNames: ["status", "template"],
});

const agentRequestDuration = new promClient.Histogram({
  name: "content_agent_request_duration_ms",
  help: "Agent request duration in milliseconds",
  labelNames: ["template"],
  buckets: [100, 500, 1000, 2000, 5000, 10000, 30000, 60000],
});

const agentErrorsTotal = new promClient.Counter({
  name: "content_agent_errors_total",
  help: "Total number of agent errors",
  labelNames: ["error_type"],
});

const rateLimitExceeded = new promClient.Counter({
  name: "content_agent_rate_limit_exceeded_total",
  help: "Number of rate limit exceeded events",
  labelNames: ["user_id"],
});

const cacheHitsTotal = new promClient.Counter({
  name: "content_agent_cache_hits_total",
  help: "Total number of cache hits",
});

const cacheMissesTotal = new promClient.Counter({
  name: "content_agent_cache_misses_total",
  help: "Total number of cache misses",
});

const activeConnections = new promClient.Gauge({
  name: "content_agent_active_connections",
  help: "Number of active connections",
});

export type AlertSeverity = "info" | "warning" | "error" | "critical";

export interface Alert {
  id: string;
  name: string;
  severity: AlertSeverity;
  message: string;
  timestamp: number;
  resolved: boolean;
  resolvedAt?: number;
  metadata?: Record<string, unknown>;
}

export interface MonitoringStats {
  metrics: Record<string, unknown>;
  alerts: Alert[];
  uptime: number;
  startTime: number;
}

export interface AlertRule {
  name: string;
  metric: string;
  condition: (value: number) => boolean;
  severity: AlertSeverity;
  message: string;
  cooldownMs?: number;
}

const DEFAULT_ALERT_COOLDOWN_MS = 5 * 60 * 1000;

export class Monitoring {
  private alerts: Alert[] = [];
  private alertRules: AlertRule[] = [];
  private lastAlertTime: Map<string, number> = new Map();
  private startTime: number = Date.now();
  private alertHandlers: ((alert: Alert) => void)[] = [];
  private metricValues: Map<string, number> = new Map();

  increment(
    name: string,
    value: number = 1,
    labels?: Record<string, string>
  ): void {
    const currentValue = (this.metricValues.get(name) ?? 0) + value;
    this.metricValues.set(name, currentValue);

    switch (name) {
      case "agent.requests":
        agentRequestsTotal.inc({ status: "received", ...labels }, value);
        break;
      case "agent.success":
        agentRequestsTotal.inc({ status: "success", ...labels }, value);
        break;
      case "agent.errors":
        agentErrorsTotal.inc({ error_type: "general", ...labels }, value);
        break;
      case "agent.cache_hits":
        cacheHitsTotal.inc(value);
        break;
      case "agent.cache_misses":
        cacheMissesTotal.inc(value);
        break;
      case "rate_limit.exceeded":
        rateLimitExceeded.inc(labels ?? {}, value);
        break;
      default:
        logger.debug(
          { metric: name, value, labels },
          "Custom metric incremented"
        );
    }

    this.checkAlertRules(name, currentValue);
  }

  gauge(name: string, value: number, labels?: Record<string, string>): void {
    this.metricValues.set(name, value);

    switch (name) {
      case "active_connections":
        activeConnections.set(value);
        break;
      default:
        logger.debug({ metric: name, value, labels }, "Gauge set");
    }

    this.checkAlertRules(name, value);
  }

  histogram(
    name: string,
    value: number,
    labels?: Record<string, string>
  ): void {
    this.metricValues.set(name, value);

    switch (name) {
      case "agent.latency_ms":
        agentRequestDuration.observe(labels ?? {}, value);
        break;
      default:
        logger.debug({ metric: name, value, labels }, "Histogram recorded");
    }

    this.checkAlertRules(name, value);
  }

  async getPrometheusMetrics(): Promise<string> {
    return promClient.register.metrics();
  }

  getPrometheusContentType(): string {
    return promClient.register.contentType;
  }

  addAlertRule(rule: AlertRule): void {
    this.alertRules.push(rule);
    logger.info({ rule: rule.name }, "Alert rule added");
  }

  removeAlertRule(name: string): void {
    this.alertRules = this.alertRules.filter((r) => r.name !== name);
    logger.info({ rule: name }, "Alert rule removed");
  }

  private checkAlertRules(metricName: string, value: number): void {
    for (const rule of this.alertRules) {
      if (rule.metric !== metricName) continue;

      const cooldown = rule.cooldownMs ?? DEFAULT_ALERT_COOLDOWN_MS;
      const lastAlert = this.lastAlertTime.get(rule.name) ?? 0;

      if (Date.now() - lastAlert < cooldown) continue;

      if (rule.condition(value)) {
        this.triggerAlert(rule, value);
      }
    }
  }

  private triggerAlert(rule: AlertRule, metricValue: number): void {
    const alert: Alert = {
      id: `${rule.name}-${Date.now()}`,
      name: rule.name,
      severity: rule.severity,
      message: rule.message,
      timestamp: Date.now(),
      resolved: false,
      metadata: { metricValue },
    };

    this.alerts.push(alert);
    this.lastAlertTime.set(rule.name, Date.now());

    logger.warn({ alert }, "Alert triggered");

    for (const handler of this.alertHandlers) {
      try {
        handler(alert);
      } catch (error) {
        logger.error({ error }, "Alert handler failed");
      }
    }
  }

  resolveAlert(alertId: string): void {
    const alert = this.alerts.find((a) => a.id === alertId);
    if (alert && !alert.resolved) {
      alert.resolved = true;
      alert.resolvedAt = Date.now();
      logger.info({ alertId }, "Alert resolved");
    }
  }

  getActiveAlerts(): Alert[] {
    return this.alerts.filter((a) => !a.resolved);
  }

  getAllAlerts(): Alert[] {
    return [...this.alerts];
  }

  onAlert(handler: (alert: Alert) => void): void {
    this.alertHandlers.push(handler);
  }

  getStats(): MonitoringStats {
    const metricsObj: Record<string, unknown> = {};
    for (const [name, value] of this.metricValues.entries()) {
      metricsObj[name] = value;
    }

    return {
      metrics: metricsObj,
      alerts: this.alerts,
      uptime: Date.now() - this.startTime,
      startTime: this.startTime,
    };
  }

  clearMetrics(): void {
    this.metricValues.clear();
    logger.info("Custom metrics cleared");
  }

  clearAlerts(): void {
    this.alerts = [];
    this.lastAlertTime.clear();
    logger.info("Alerts cleared");
  }

  clear(): void {
    this.clearMetrics();
    this.clearAlerts();
  }

  resetPrometheusMetrics(): void {
    promClient.register.clear();
  }
}

export const monitoring = new Monitoring();

monitoring.addAlertRule({
  name: "high_error_rate",
  metric: "agent.errors",
  condition: (value) => value > 10,
  severity: "error",
  message: "High error rate detected in agent",
});

monitoring.addAlertRule({
  name: "high_latency",
  metric: "agent.latency_ms",
  condition: (value) => value > 30000,
  severity: "warning",
  message: "Agent latency exceeds 30 seconds",
});

monitoring.addAlertRule({
  name: "rate_limit_exceeded",
  metric: "rate_limit.exceeded",
  condition: (value) => value > 0,
  severity: "warning",
  message: "Rate limit exceeded",
});

export { promClient };

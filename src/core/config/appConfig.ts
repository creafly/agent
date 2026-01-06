import "dotenv/config";
import { BaseConfig } from "@/core/config/baseConfig";
import { createSecretLoader } from "@/infra/vault";

class AppConfig extends BaseConfig {
	public readonly APPLICATION_NAME: string;
	public readonly APPLICATION_DESCRIPTION: string;
	public readonly APPLICATION_VERSION: string;
	public readonly LOG_LEVEL: string;
	public readonly SERVER_PORT: number;
	public readonly SERVER_HOST: string;
	public readonly CORS_ALLOWED_ORIGINS: string;
	public readonly CORS_ALLOW_CREDENTIALS: boolean;
	public readonly NODE_ENV: string;
	public readonly DEFAULT_LOCALE: string;

	public readonly IDENTITY_SERVICE_URL: string;
	public readonly SUBSCRIPTIONS_SERVICE_URL: string;
	public readonly BRANDING_SERVICE_URL: string;
	public readonly SUPPORT_SERVICE_URL: string;
	public readonly INTERNAL_API_KEY: string;
	public readonly SUBSCRIPTIONS_INTERNAL_API_KEY: string;
	public readonly SUPPORT_INTERNAL_API_KEY: string;

	public readonly REDIS_URL: string | undefined;

	public readonly SUBSCRIPTION_DEGRADATION_POLICY: "allow" | "deny" | "limited";
	public readonly SUBSCRIPTION_DEGRADATION_LIMIT: number;

	public readonly API_PORT: number;
	public readonly API_HOST: string;
	public readonly CORS_ORIGIN: string;

	public readonly TRACING_ENABLED: boolean;
	public readonly OTLP_ENDPOINT: string;
	public readonly SERVICE_VERSION: string;
	public readonly ENVIRONMENT: string;

	public readonly LOKI_ENABLED: boolean;
	public readonly LOKI_URL: string;

	private initialized: boolean = false;

	constructor() {
		super();

		this.APPLICATION_NAME = this.getString("APPLICATION_NAME", "content-agent");
		this.APPLICATION_DESCRIPTION = this.getString("APPLICATION_DESCRIPTION", "");
		this.APPLICATION_VERSION = this.getString("APPLICATION_VERSION", "v1.0.0");
		this.LOG_LEVEL = this.getString("LOG_LEVEL", "info");
		this.NODE_ENV = this.getString("NODE_ENV", "development");
		this.DEFAULT_LOCALE = this.getString("DEFAULT_LOCALE", "en-US");

		this.SERVER_PORT = this.getNumber("SERVER_PORT", this.getNumber("API_PORT", 3000));
		this.SERVER_HOST = this.getString("SERVER_HOST", this.getString("API_HOST", "0.0.0.0"));

		this.CORS_ALLOWED_ORIGINS = this.getString(
			"CORS_ALLOWED_ORIGINS",
			this.getString("CORS_ORIGIN", "*"),
		);
		this.CORS_ALLOW_CREDENTIALS = this.getBoolean("CORS_ALLOW_CREDENTIALS", true);

		this.API_PORT = this.SERVER_PORT;
		this.API_HOST = this.SERVER_HOST;
		this.CORS_ORIGIN = this.CORS_ALLOWED_ORIGINS;

		this.IDENTITY_SERVICE_URL = this.getString("IDENTITY_SERVICE_URL", "http://localhost:8080");
		this.SUBSCRIPTIONS_SERVICE_URL = this.getString(
			"SUBSCRIPTIONS_SERVICE_URL",
			"http://localhost:8082",
		);
		this.BRANDING_SERVICE_URL = this.getString("BRANDING_SERVICE_URL", "http://localhost:8084");
		this.SUPPORT_SERVICE_URL = this.getString("SUPPORT_SERVICE_URL", "http://localhost:8086");
		this.INTERNAL_API_KEY = this.getOptionalString("INTERNAL_API_KEY") || "";
		this.SUBSCRIPTIONS_INTERNAL_API_KEY =
			this.getOptionalString("SUBSCRIPTIONS_INTERNAL_API_KEY") || "";
		this.SUPPORT_INTERNAL_API_KEY = this.getOptionalString("SUPPORT_INTERNAL_API_KEY") || "";

		this.REDIS_URL = this.getOptionalString("REDIS_URL");

		const defaultPolicy = this.NODE_ENV === "production" ? "deny" : "allow";
		const policy = this.getString("SUBSCRIPTION_DEGRADATION_POLICY", defaultPolicy);
		this.SUBSCRIPTION_DEGRADATION_POLICY =
			policy === "allow" || policy === "deny" || policy === "limited" ? policy : "deny";
		this.SUBSCRIPTION_DEGRADATION_LIMIT = this.getNumber("SUBSCRIPTION_DEGRADATION_LIMIT", 10);

		this.TRACING_ENABLED = this.getBoolean("TRACING_ENABLED", false);
		this.OTLP_ENDPOINT = this.getString("OTLP_ENDPOINT", "localhost:4317");
		this.SERVICE_VERSION = this.getString("SERVICE_VERSION", "1.0.0");
		this.ENVIRONMENT = this.getString("ENVIRONMENT", "development");

		this.LOKI_ENABLED = this.getBoolean("LOKI_ENABLED", false);
		this.LOKI_URL = this.getString("LOKI_URL", "http://localhost:3100");
	}

	public async initialize(): Promise<void> {
		if (this.initialized) {
			return;
		}

		const secretLoader = createSecretLoader("agent");
		await secretLoader.initialize();
		this.setSecretLoader(secretLoader);

		const vaultInternalApiKey = this.getSecretString("internal_api_key", "INTERNAL_API_KEY");
		const vaultSubscriptionsInternalApiKey = this.getSecretString(
			"subscriptions_internal_api_key",
			"SUBSCRIPTIONS_INTERNAL_API_KEY",
		);
		const vaultSupportInternalApiKey = this.getSecretString(
			"support_internal_api_key",
			"SUPPORT_INTERNAL_API_KEY",
		);

		if (vaultInternalApiKey) {
			(this as { INTERNAL_API_KEY: string }).INTERNAL_API_KEY = vaultInternalApiKey;
		}
		if (vaultSubscriptionsInternalApiKey) {
			(this as { SUBSCRIPTIONS_INTERNAL_API_KEY: string }).SUBSCRIPTIONS_INTERNAL_API_KEY =
				vaultSubscriptionsInternalApiKey;
		}
		if (vaultSupportInternalApiKey) {
			(this as { SUPPORT_INTERNAL_API_KEY: string }).SUPPORT_INTERNAL_API_KEY =
				vaultSupportInternalApiKey;
		}

		this.initialized = true;
	}

	public isInitialized(): boolean {
		return this.initialized;
	}
}

export const appConfig = new AppConfig();

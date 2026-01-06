import "dotenv/config";
import { BaseConfig } from "@/core/config/baseConfig";
import { createSecretLoader } from "@/infra/vault";

class ModerationConfig extends BaseConfig {
  public readonly LLM_MODERATION_ENABLED: boolean;
  public readonly LLM_MODERATION_MODEL_NAME: string;
  public readonly LLM_MODERATION_TEMPERATURE: number;
  public readonly LLM_MODERATION_MODEL_PROVIDER: string | undefined;
  public readonly LLM_MODERATION_BASE_URL: string | undefined;
  public readonly LLM_MODERATION_API_KEY: string | undefined;
  public readonly LLM_MODERATION_CONFIDENCE_THRESHOLD: number;
  public readonly SUPPORT_SERVICE_URL: string | undefined;
  public readonly SUPPORT_INTERNAL_API_KEY: string | undefined;

  private initialized: boolean = false;

  constructor() {
    super();

    this.LLM_MODERATION_ENABLED = this.getBoolean("LLM_MODERATION_ENABLED", true);
    this.LLM_MODERATION_MODEL_NAME = this.getString("LLM_MODERATION_MODEL_NAME", "gpt-4o-mini");
    this.LLM_MODERATION_TEMPERATURE = this.getNumber("LLM_MODERATION_TEMPERATURE", 0);
    this.LLM_MODERATION_MODEL_PROVIDER = this.getOptionalString("LLM_MODERATION_MODEL_PROVIDER");
    this.LLM_MODERATION_BASE_URL = this.getOptionalString("LLM_MODERATION_BASE_URL");
    this.LLM_MODERATION_API_KEY = this.getOptionalString("LLM_MODERATION_API_KEY");
    this.LLM_MODERATION_CONFIDENCE_THRESHOLD = this.getNumber(
      "LLM_MODERATION_CONFIDENCE_THRESHOLD",
      0.7
    );
    this.SUPPORT_SERVICE_URL = this.getOptionalString("SUPPORT_SERVICE_URL");
    this.SUPPORT_INTERNAL_API_KEY = this.getOptionalString("SUPPORT_INTERNAL_API_KEY");
  }

  public async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    const secretLoader = createSecretLoader("agent");
    await secretLoader.initialize();
    this.setSecretLoader(secretLoader);

    const vaultApiKey = this.getSecretString("llm_moderation_api_key", "LLM_MODERATION_API_KEY");
    const vaultBaseUrl = this.getSecretString("llm_moderation_base_url", "LLM_MODERATION_BASE_URL");
    const vaultSupportApiKey = this.getSecretString("support_internal_api_key", "SUPPORT_INTERNAL_API_KEY");

    if (vaultApiKey) {
      (this as { LLM_MODERATION_API_KEY: string | undefined }).LLM_MODERATION_API_KEY = vaultApiKey;
    }
    if (vaultBaseUrl) {
      (this as { LLM_MODERATION_BASE_URL: string | undefined }).LLM_MODERATION_BASE_URL = vaultBaseUrl;
    }
    if (vaultSupportApiKey) {
      (this as { SUPPORT_INTERNAL_API_KEY: string | undefined }).SUPPORT_INTERNAL_API_KEY = vaultSupportApiKey;
    }

    this.initialized = true;
  }

  public isInitialized(): boolean {
    return this.initialized;
  }
}

export const moderationConfig = new ModerationConfig();

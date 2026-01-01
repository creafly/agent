import "dotenv/config";
import { BaseConfig } from "@/core/config/baseConfig";

class ModerationConfig extends BaseConfig {
  public readonly MODERATION_ENABLED: boolean;
  public readonly MODERATION_MODEL: string;
  public readonly MODERATION_CONFIDENCE_THRESHOLD: number;
  public readonly SUPPORT_SERVICE_URL: string | undefined;
  public readonly SUPPORT_INTERNAL_API_KEY: string | undefined;

  constructor() {
    super();

    this.MODERATION_ENABLED = this.getBoolean("MODERATION_ENABLED", true);
    this.MODERATION_MODEL = this.getString("MODERATION_MODEL", "gpt-4o-mini");
    this.MODERATION_CONFIDENCE_THRESHOLD = this.getNumber(
      "MODERATION_CONFIDENCE_THRESHOLD",
      0.7
    );
    this.SUPPORT_SERVICE_URL = this.getOptionalString("SUPPORT_SERVICE_URL");
    this.SUPPORT_INTERNAL_API_KEY = this.getOptionalString("SUPPORT_INTERNAL_API_KEY");
  }
}

export const moderationConfig = new ModerationConfig();

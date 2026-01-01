import "dotenv/config";
import { BaseConfig } from "@/core/config/baseConfig";

class DatabaseConfig extends BaseConfig {
  public readonly DATABASE_URL: string;

  constructor() {
    super();
    this.DATABASE_URL = this.getString("DATABASE_URL");
  }

  get isTestMode(): boolean {
    return (
      process.env.NODE_ENV === "test" ||
      this.DATABASE_URL.includes("localhost") ||
      this.DATABASE_URL.includes("memory")
    );
  }
}

export const databaseConfig = new DatabaseConfig();

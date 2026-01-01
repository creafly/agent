import "dotenv/config";
import { BaseConfig } from "@/core/config/baseConfig";
import { createSecretLoader } from "@/infra/vault";

class DatabaseConfig extends BaseConfig {
	public DATABASE_URL: string;
	private initialized: boolean = false;

	constructor() {
		super();
		this.DATABASE_URL = "";
	}

	public async initialize(): Promise<void> {
		if (this.initialized) {
			return;
		}

		const secretLoader = createSecretLoader("agent");
		await secretLoader.initialize();
		this.setSecretLoader(secretLoader);

		this.DATABASE_URL = this.buildDatabaseURL();

		this.initialized = true;
	}

	private buildDatabaseURL(): string {
		const host = this.getOptionalString("DATABASE_HOST") || "localhost";
		const port = this.getOptionalString("DATABASE_PORT") || "5432";
		const name = this.getOptionalString("DATABASE_NAME") || "agent";
		const user = this.getOptionalString("DATABASE_USER") || "postgres";
		const sslMode = this.getOptionalString("DATABASE_SSL_MODE") || "disable";

		const password = this.getSecretString("database_password", "DATABASE_PASSWORD");
		if (!password) {
			throw new Error("DATABASE_PASSWORD is required (from Vault or environment)");
		}

		return `postgres://${user}:${encodeURIComponent(password)}@${host}:${port}/${name}?sslmode=${sslMode}`;
	}

	public isInitialized(): boolean {
		return this.initialized;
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

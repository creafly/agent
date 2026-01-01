import { vaultClient } from "./client";

interface SecretLoaderOptions {
	serviceName: string;
	environment?: string;
}

export class SecretLoader {
	private servicePath: string;
	private secretsLoaded: boolean = false;
	private secrets: Map<string, string> = new Map();

	constructor(options: SecretLoaderOptions) {
		const environment = options.environment || process.env.ENVIRONMENT || "production";
		this.servicePath = `creafly/${environment}/${options.serviceName}`;
	}

	public async initialize(): Promise<void> {
		if (this.secretsLoaded) {
			return;
		}

		if (!vaultClient.isEnabled()) {
			console.log("Vault is disabled, using environment variables for secrets");
			this.secretsLoaded = true;
			return;
		}

		try {
			const isHealthy = await vaultClient.health();
			if (!isHealthy) {
				console.warn("Vault health check failed, using environment variables");
				this.secretsLoaded = true;
				return;
			}

			const secretData = await vaultClient.getSecret(this.servicePath);
			if (secretData) {
				for (const [key, value] of Object.entries(secretData)) {
					this.secrets.set(key, value);
				}
				console.log(`Loaded secrets from Vault path: ${this.servicePath}`);
			}
		} catch (error) {
			console.warn(`Failed to load secrets from Vault: ${String(error)}`);
		}

		this.secretsLoaded = true;
	}

	public getSecret(vaultKey: string, envKey: string, defaultValue?: string): string | undefined {
		const vaultValue = this.secrets.get(vaultKey);
		if (vaultValue) {
			return vaultValue;
		}

		const envValue = process.env[envKey];
		if (envValue) {
			return envValue;
		}

		return defaultValue;
	}

	public getSecretRequired(vaultKey: string, envKey: string): string {
		const value = this.getSecret(vaultKey, envKey);
		if (!value) {
			throw new Error(`Required secret ${vaultKey} (env: ${envKey}) is not set`);
		}
		return value;
	}

	public isVaultEnabled(): boolean {
		return vaultClient.isEnabled() && this.secrets.size > 0;
	}
}

export function createSecretLoader(serviceName: string): SecretLoader {
	return new SecretLoader({ serviceName });
}

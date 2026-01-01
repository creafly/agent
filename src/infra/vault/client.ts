import Vault from "node-vault";

interface VaultConfig {
	enabled: boolean;
	address: string;
	token: string;
	mount: string;
}

interface SecretData {
	[key: string]: string;
}

class VaultClient {
	private client: ReturnType<typeof Vault> | null = null;
	private config: VaultConfig;
	private secretCache: Map<string, SecretData> = new Map();

	constructor() {
		this.config = {
			enabled: process.env.VAULT_ENABLED === "true",
			address: process.env.VAULT_ADDR || "http://vault:8200",
			token: process.env.VAULT_TOKEN || "",
			mount: process.env.VAULT_MOUNT || "secret",
		};

		if (this.config.enabled && this.config.token) {
			this.client = Vault({
				endpoint: this.config.address,
				token: this.config.token,
			});
		}
	}

	public isEnabled(): boolean {
		return this.config.enabled && this.client !== null;
	}

	public async getSecret(path: string): Promise<SecretData | null> {
		if (!this.client) {
			return null;
		}

		if (this.secretCache.has(path)) {
			return this.secretCache.get(path) || null;
		}

		try {
			const fullPath = `${this.config.mount}/data/${path}`;
			const result = await this.client.read(fullPath);

			if (result?.data?.data) {
				const data = result.data.data as SecretData;
				this.secretCache.set(path, data);
				return data;
			}

			return null;
		} catch (error) {
			console.warn(`Failed to read secret from Vault path ${path}:`, error);
			return null;
		}
	}

	public async getSecretValue(path: string, key: string): Promise<string | null> {
		const data = await this.getSecret(path);
		return data?.[key] || null;
	}

	public async health(): Promise<boolean> {
		if (!this.client) {
			return false;
		}

		try {
			const health = await this.client.health();
			return health.initialized && !health.sealed;
		} catch {
			return false;
		}
	}
}

export const vaultClient = new VaultClient();

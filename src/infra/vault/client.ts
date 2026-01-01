import Vault from "node-vault";

interface VaultConfig {
	enabled: boolean;
	address: string;
	token: string;
	mount: string;
	cacheTtlMs: number;
}

interface SecretData {
	[key: string]: string;
}

interface CachedSecret {
	data: SecretData;
	expiresAt: number;
}

const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000;

class VaultClient {
	private client: ReturnType<typeof Vault> | null = null;
	private config: VaultConfig;
	private secretCache: Map<string, CachedSecret> = new Map();

	constructor() {
		this.config = {
			enabled: process.env.VAULT_ENABLED === "true",
			address: process.env.VAULT_ADDR || "http://vault:8200",
			token: process.env.VAULT_TOKEN || "",
			mount: process.env.VAULT_MOUNT || "secret",
			cacheTtlMs: parseInt(process.env.VAULT_CACHE_TTL_MS || String(DEFAULT_CACHE_TTL_MS), 10),
		};

		if (this.config.enabled && this.config.token) {
			this.client = Vault({
				endpoint: this.config.address,
				token: this.config.token,
			});
		}

		if (this.config.enabled) {
			setInterval(() => this.cleanExpiredCache(), this.config.cacheTtlMs);
		}
	}

	public isEnabled(): boolean {
		return this.config.enabled && this.client !== null;
	}

	private cleanExpiredCache(): void {
		const now = Date.now();
		let cleaned = 0;

		for (const [path, cached] of this.secretCache.entries()) {
			if (now > cached.expiresAt) {
				this.secretCache.delete(path);
				cleaned++;
			}
		}

		if (cleaned > 0 && process.env.LOG_LEVEL === "debug") {
			console.debug(`[vault] Cleaned ${cleaned} expired secrets from cache`);
		}
	}

	public async getSecret(path: string): Promise<SecretData | null> {
		if (!this.client) {
			return null;
		}

		const cached = this.secretCache.get(path);
		if (cached && Date.now() < cached.expiresAt) {
			return cached.data;
		}

		if (cached) {
			this.secretCache.delete(path);
		}

		try {
			const fullPath = `${this.config.mount}/data/${path}`;
			const result = await this.client.read(fullPath);

			if (result?.data?.data) {
				const data = result.data.data as SecretData;
				this.secretCache.set(path, {
					data,
					expiresAt: Date.now() + this.config.cacheTtlMs,
				});
				return data;
			}

			return null;
		} catch (error) {
			if (process.env.LOG_LEVEL === "debug") {
				console.warn(
					`[vault] Failed to read secret from Vault: path=${path}, error=${error instanceof Error ? error.constructor.name : typeof error}`,
				);
			}
			return null;
		}
	}

	public async getSecretValue(path: string, key: string): Promise<string | null> {
		const data = await this.getSecret(path);
		return data?.[key] || null;
	}

	/**
	 * Invalidate a specific secret from cache
	 */
	public invalidateSecret(path: string): void {
		this.secretCache.delete(path);
		if (process.env.LOG_LEVEL === "debug") {
			console.debug(`[vault] Secret invalidated from cache: ${path}`);
		}
	}

	/**
	 * Clear all cached secrets
	 */
	public clearCache(): void {
		this.secretCache.clear();
		if (process.env.LOG_LEVEL === "debug") {
			console.info("[vault] All secrets cleared from cache");
		}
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

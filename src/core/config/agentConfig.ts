import "dotenv/config";
import { BaseConfig } from "@/core/config/baseConfig";
import { createSecretLoader } from "@/infra/vault";

class AgentConfig extends BaseConfig {
	public readonly LLM_API_KEY: string | undefined;
	public readonly LLM_BASE_URL: string | undefined;
	public readonly LLM_MODEL_NAME: string;
	public readonly LLM_TEMPERATURE: number;
	public readonly AGENT_MAX_RETRIES: number;

	public readonly LLM_SUMMARIZATION_MODEL_NAME: string;
	public readonly LLM_SUMMARIZATION_TRIGGER_TOKENS: number;
	public readonly LLM_SUMMARIZATION_KEEP_MESSAGES: number;

	public readonly LLM_TOOL_CALL_THREAD_LIMIT: number;
	public readonly LLM_TOOL_CALL_RUN_LIMIT: number;

	public readonly BRANDING_MODEL: string;

	public readonly MCP_URLS: string[];

	private initialized: boolean = false;

	constructor() {
		super();

		this.LLM_API_KEY = this.getOptionalString("LLM_API_KEY");
		this.LLM_BASE_URL = this.getOptionalString("LLM_BASE_URL");
		this.LLM_MODEL_NAME = this.getString("LLM_MODEL_NAME", "gpt-4.1");
		this.LLM_TEMPERATURE = this.getNumber("LLM_TEMPERATURE", 0);
		this.AGENT_MAX_RETRIES = this.getNumber("AGENT_MAX_RETRIES", 3);

		this.LLM_SUMMARIZATION_MODEL_NAME = this.getString(
			"LLM_SUMMARIZATION_MODEL_NAME",
			"gpt-5-nano",
		);
		this.LLM_SUMMARIZATION_TRIGGER_TOKENS = this.getNumber(
			"LLM_SUMMARIZATION_TRIGGER_TOKENS",
			4000,
		);
		this.LLM_SUMMARIZATION_KEEP_MESSAGES = this.getNumber("LLM_SUMMARIZATION_KEEP_MESSAGES", 5);

		this.LLM_TOOL_CALL_THREAD_LIMIT = this.getNumber("LLM_TOOL_CALL_THREAD_LIMIT", 20);
		this.LLM_TOOL_CALL_RUN_LIMIT = this.getNumber("LLM_TOOL_CALL_RUN_LIMIT", 10);

		this.BRANDING_MODEL = this.getString("BRANDING_MODEL", "gpt-4o-mini");

		const mcpUrlString = this.getOptionalString("MCP_URL");
		this.MCP_URLS = mcpUrlString
			? mcpUrlString
					.split(",")
					.map((url) => url.trim())
					.filter(Boolean)
			: [];
	}

	public async initialize(): Promise<void> {
		if (this.initialized) {
			return;
		}

		const secretLoader = createSecretLoader("agent");
		await secretLoader.initialize();
		this.setSecretLoader(secretLoader);

		const vaultApiKey = this.getSecretString("llm_api_key", "LLM_API_KEY");
		const vaultBaseUrl = this.getSecretString("llm_base_url", "LLM_BASE_URL");
		const vaultModelName = this.getSecretString("llm_model_name", "LLM_MODEL_NAME");

		if (vaultApiKey) {
			(this as { LLM_API_KEY: string | undefined }).LLM_API_KEY = vaultApiKey;
		}
		if (vaultBaseUrl) {
			(this as { LLM_BASE_URL: string | undefined }).LLM_BASE_URL = vaultBaseUrl;
		}
		if (vaultModelName) {
			(this as { LLM_MODEL_NAME: string }).LLM_MODEL_NAME = vaultModelName;
		}

		this.initialized = true;
	}

	public isInitialized(): boolean {
		return this.initialized;
	}
}

export const agentConfig = new AgentConfig();

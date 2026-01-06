import "dotenv/config";
import { BaseConfig } from "@/core/config/baseConfig";
import { createSecretLoader } from "@/infra/vault";

class AgentConfig extends BaseConfig {
	public readonly LLM_API_KEY: string | undefined;
	public readonly LLM_BASE_URL: string | undefined;
	public readonly LLM_MODEL_PROVIDER: string | undefined;
	public readonly LLM_MODEL_NAME: string;
	public readonly LLM_TEMPERATURE: number;
	public readonly AGENT_MAX_RETRIES: number;

	public readonly LLM_SUMMARIZATION_MODEL_NAME: string;
	public readonly LLM_SUMMARIZATION_TEMPERATURE: number;
	public readonly LLM_SUMMARIZATION_MODEL_PROVIDER: string | undefined;
	public readonly LLM_SUMMARIZATION_BASE_URL: string | undefined;
	public readonly LLM_SUMMARIZATION_API_KEY: string | undefined;
	public readonly LLM_SUMMARIZATION_TRIGGER_TOKENS: number;
	public readonly LLM_SUMMARIZATION_KEEP_MESSAGES: number;

	public readonly LLM_TOOL_CALL_THREAD_LIMIT: number;
	public readonly LLM_TOOL_CALL_RUN_LIMIT: number;

	public readonly LLM_BRANDING_PARSER_MODEL_NAME: string;
	public readonly LLM_BRANDING_TEMPERATURE: number;
	public readonly LLM_BRANDING_MODEL_PROVIDER: string | undefined;
	public readonly LLM_BRANDING_BASE_URL: string | undefined;
	public readonly LLM_BRANDING_API_KEY: string | undefined;

	public readonly LLM_IMAGE_ENABLED: boolean;
	public readonly LLM_IMAGE_PROMPT_MODEL_NAME: string;
	public readonly LLM_IMAGE_PROMPT_TEMPERATURE: number;
	public readonly LLM_IMAGE_PROMPT_MODEL_PROVIDER: string | undefined;
	public readonly LLM_IMAGE_PROMPT_BASE_URL: string | undefined;
	public readonly LLM_IMAGE_PROMPT_API_KEY: string | undefined;

	public readonly LLM_IMAGE_MODEL_NAME: string;
	public readonly LLM_IMAGE_SIZE: string;
	public readonly LLM_IMAGE_QUALITY: string;
	public readonly LLM_IMAGE_BASE_URL: string | undefined;
	public readonly LLM_IMAGE_API_KEY: string | undefined;

	public readonly LLM_EMAIL_ENABLED: boolean;
	public readonly LLM_EMAIL_MODEL_NAME: string;
	public readonly LLM_EMAIL_TEMPERATURE: number;
	public readonly LLM_EMAIL_MODEL_PROVIDER: string | undefined;
	public readonly LLM_EMAIL_BASE_URL: string | undefined;
	public readonly LLM_EMAIL_API_KEY: string | undefined;

	public readonly LLM_VIDEO_ENABLED: boolean;
	public readonly LLM_VIDEO_MODEL_NAME: string;
	public readonly LLM_VIDEO_ASPECT_RATIO: string;
	public readonly LLM_VIDEO_DURATION_SECONDS: number;
	public readonly GOOGLE_CLOUD_PROJECT_ID: string | undefined;
	public readonly GOOGLE_CLOUD_LOCATION: string;
	public readonly GOOGLE_APPLICATION_CREDENTIALS: string | undefined;

	public readonly LLM_VIDEO_PROMPT_MODEL_NAME: string;
	public readonly LLM_VIDEO_PROMPT_TEMPERATURE: number;
	public readonly LLM_VIDEO_PROMPT_MODEL_PROVIDER: string | undefined;
	public readonly LLM_VIDEO_PROMPT_BASE_URL: string | undefined;
	public readonly LLM_VIDEO_PROMPT_API_KEY: string | undefined;

	public readonly MCP_URLS: string[];

	private initialized: boolean = false;

	constructor() {
		super();

		this.LLM_API_KEY = this.getOptionalString("LLM_API_KEY");
		this.LLM_BASE_URL = this.getOptionalString("LLM_BASE_URL");
		this.LLM_MODEL_PROVIDER = this.getOptionalString("LLM_MODEL_PROVIDER");
		this.LLM_MODEL_NAME = this.getString("LLM_MODEL_NAME", "gpt-4.1");
		this.LLM_TEMPERATURE = this.getNumber("LLM_TEMPERATURE", 0);
		this.AGENT_MAX_RETRIES = this.getNumber("AGENT_MAX_RETRIES", 3);

		this.LLM_SUMMARIZATION_MODEL_NAME = this.getString(
			"LLM_SUMMARIZATION_MODEL_NAME",
			"gpt-5-nano",
		);
		this.LLM_SUMMARIZATION_TEMPERATURE = this.getNumber("LLM_SUMMARIZATION_TEMPERATURE", 0);
		this.LLM_SUMMARIZATION_MODEL_PROVIDER = this.getOptionalString(
			"LLM_SUMMARIZATION_MODEL_PROVIDER",
		);
		this.LLM_SUMMARIZATION_BASE_URL = this.getOptionalString("LLM_SUMMARIZATION_BASE_URL");
		this.LLM_SUMMARIZATION_API_KEY = this.getOptionalString("LLM_SUMMARIZATION_API_KEY");
		this.LLM_SUMMARIZATION_TRIGGER_TOKENS = this.getNumber(
			"LLM_SUMMARIZATION_TRIGGER_TOKENS",
			4000,
		);
		this.LLM_SUMMARIZATION_KEEP_MESSAGES = this.getNumber("LLM_SUMMARIZATION_KEEP_MESSAGES", 5);

		this.LLM_TOOL_CALL_THREAD_LIMIT = this.getNumber("LLM_TOOL_CALL_THREAD_LIMIT", 20);
		this.LLM_TOOL_CALL_RUN_LIMIT = this.getNumber("LLM_TOOL_CALL_RUN_LIMIT", 10);

		this.LLM_BRANDING_PARSER_MODEL_NAME = this.getString(
			"LLM_BRANDING_PARSER_MODEL_NAME",
			"gpt-4o-mini",
		);
		this.LLM_BRANDING_TEMPERATURE = this.getNumber("LLM_BRANDING_TEMPERATURE", 0.1);
		this.LLM_BRANDING_MODEL_PROVIDER = this.getOptionalString("LLM_BRANDING_MODEL_PROVIDER");
		this.LLM_BRANDING_BASE_URL = this.getOptionalString("LLM_BRANDING_BASE_URL");
		this.LLM_BRANDING_API_KEY = this.getOptionalString("LLM_BRANDING_API_KEY");

		this.LLM_IMAGE_ENABLED = this.getBoolean("LLM_IMAGE_ENABLED", true);
		this.LLM_IMAGE_PROMPT_MODEL_NAME = this.getString("LLM_IMAGE_PROMPT_MODEL_NAME", "gpt-4o");
		this.LLM_IMAGE_PROMPT_TEMPERATURE = this.getNumber("LLM_IMAGE_PROMPT_TEMPERATURE", 0.7);
		this.LLM_IMAGE_PROMPT_MODEL_PROVIDER = this.getOptionalString(
			"LLM_IMAGE_PROMPT_MODEL_PROVIDER",
		);
		this.LLM_IMAGE_PROMPT_BASE_URL = this.getOptionalString("LLM_IMAGE_PROMPT_BASE_URL");
		this.LLM_IMAGE_PROMPT_API_KEY = this.getOptionalString("LLM_IMAGE_PROMPT_API_KEY");

		this.LLM_IMAGE_MODEL_NAME = this.getString("LLM_IMAGE_MODEL_NAME", "gpt-image-1");
		this.LLM_IMAGE_SIZE = this.getString("LLM_IMAGE_SIZE", "1024x1024");
		this.LLM_IMAGE_QUALITY = this.getString("LLM_IMAGE_QUALITY", "auto");
		this.LLM_IMAGE_BASE_URL = this.getOptionalString("LLM_IMAGE_BASE_URL");
		this.LLM_IMAGE_API_KEY = this.getOptionalString("LLM_IMAGE_API_KEY");

		this.LLM_EMAIL_ENABLED = this.getBoolean("LLM_EMAIL_ENABLED", true);
		this.LLM_EMAIL_MODEL_NAME = this.getString("LLM_EMAIL_MODEL_NAME", this.LLM_MODEL_NAME);
		this.LLM_EMAIL_TEMPERATURE = this.getNumber("LLM_EMAIL_TEMPERATURE", this.LLM_TEMPERATURE);
		this.LLM_EMAIL_MODEL_PROVIDER = this.getOptionalString("LLM_EMAIL_MODEL_PROVIDER");
		this.LLM_EMAIL_BASE_URL = this.getOptionalString("LLM_EMAIL_BASE_URL");
		this.LLM_EMAIL_API_KEY = this.getOptionalString("LLM_EMAIL_API_KEY");

		this.LLM_VIDEO_ENABLED = this.getBoolean("LLM_VIDEO_ENABLED", true);
		this.LLM_VIDEO_MODEL_NAME = this.getString("LLM_VIDEO_MODEL_NAME", "veo-2.0-generate-001");
		this.LLM_VIDEO_ASPECT_RATIO = this.getString("LLM_VIDEO_ASPECT_RATIO", "16:9");
		this.LLM_VIDEO_DURATION_SECONDS = this.getNumber("LLM_VIDEO_DURATION_SECONDS", 8);
		this.GOOGLE_CLOUD_PROJECT_ID = this.getOptionalString("GOOGLE_CLOUD_PROJECT_ID");
		this.GOOGLE_CLOUD_LOCATION = this.getString("GOOGLE_CLOUD_LOCATION", "us-central1");
		this.GOOGLE_APPLICATION_CREDENTIALS = this.getOptionalString("GOOGLE_APPLICATION_CREDENTIALS");

		this.LLM_VIDEO_PROMPT_MODEL_NAME = this.getString("LLM_VIDEO_PROMPT_MODEL_NAME", "gpt-4o");
		this.LLM_VIDEO_PROMPT_TEMPERATURE = this.getNumber("LLM_VIDEO_PROMPT_TEMPERATURE", 0.7);
		this.LLM_VIDEO_PROMPT_MODEL_PROVIDER = this.getOptionalString(
			"LLM_VIDEO_PROMPT_MODEL_PROVIDER",
		);
		this.LLM_VIDEO_PROMPT_BASE_URL = this.getOptionalString("LLM_VIDEO_PROMPT_BASE_URL");
		this.LLM_VIDEO_PROMPT_API_KEY = this.getOptionalString("LLM_VIDEO_PROMPT_API_KEY");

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

		const vaultImageApiKey = this.getSecretString("llm_image_api_key", "LLM_IMAGE_API_KEY");
		const vaultImageBaseUrl = this.getSecretString("llm_image_base_url", "LLM_IMAGE_BASE_URL");
		if (vaultImageApiKey) {
			(this as { LLM_IMAGE_API_KEY: string | undefined }).LLM_IMAGE_API_KEY = vaultImageApiKey;
		}
		if (vaultImageBaseUrl) {
			(this as { LLM_IMAGE_BASE_URL: string | undefined }).LLM_IMAGE_BASE_URL = vaultImageBaseUrl;
		}

		const vaultImagePromptApiKey = this.getSecretString(
			"llm_image_prompt_api_key",
			"LLM_IMAGE_PROMPT_API_KEY",
		);
		const vaultImagePromptBaseUrl = this.getSecretString(
			"llm_image_prompt_base_url",
			"LLM_IMAGE_PROMPT_BASE_URL",
		);
		if (vaultImagePromptApiKey) {
			(this as { LLM_IMAGE_PROMPT_API_KEY: string | undefined }).LLM_IMAGE_PROMPT_API_KEY =
				vaultImagePromptApiKey;
		}
		if (vaultImagePromptBaseUrl) {
			(this as { LLM_IMAGE_PROMPT_BASE_URL: string | undefined }).LLM_IMAGE_PROMPT_BASE_URL =
				vaultImagePromptBaseUrl;
		}

		const vaultEmailApiKey = this.getSecretString("llm_email_api_key", "LLM_EMAIL_API_KEY");
		const vaultEmailBaseUrl = this.getSecretString("llm_email_base_url", "LLM_EMAIL_BASE_URL");
		if (vaultEmailApiKey) {
			(this as { LLM_EMAIL_API_KEY: string | undefined }).LLM_EMAIL_API_KEY = vaultEmailApiKey;
		}
		if (vaultEmailBaseUrl) {
			(this as { LLM_EMAIL_BASE_URL: string | undefined }).LLM_EMAIL_BASE_URL = vaultEmailBaseUrl;
		}

		const vaultBrandingApiKey = this.getSecretString(
			"llm_branding_api_key",
			"LLM_BRANDING_API_KEY",
		);
		const vaultBrandingBaseUrl = this.getSecretString(
			"llm_branding_base_url",
			"LLM_BRANDING_BASE_URL",
		);
		if (vaultBrandingApiKey) {
			(this as { LLM_BRANDING_API_KEY: string | undefined }).LLM_BRANDING_API_KEY =
				vaultBrandingApiKey;
		}
		if (vaultBrandingBaseUrl) {
			(this as { LLM_BRANDING_BASE_URL: string | undefined }).LLM_BRANDING_BASE_URL =
				vaultBrandingBaseUrl;
		}

		const vaultSummarizationApiKey = this.getSecretString(
			"llm_summarization_api_key",
			"LLM_SUMMARIZATION_API_KEY",
		);
		const vaultSummarizationBaseUrl = this.getSecretString(
			"llm_summarization_base_url",
			"LLM_SUMMARIZATION_BASE_URL",
		);
		if (vaultSummarizationApiKey) {
			(this as { LLM_SUMMARIZATION_API_KEY: string | undefined }).LLM_SUMMARIZATION_API_KEY =
				vaultSummarizationApiKey;
		}
		if (vaultSummarizationBaseUrl) {
			(this as { LLM_SUMMARIZATION_BASE_URL: string | undefined }).LLM_SUMMARIZATION_BASE_URL =
				vaultSummarizationBaseUrl;
		}

		const vaultVideoPromptApiKey = this.getSecretString(
			"llm_video_prompt_api_key",
			"LLM_VIDEO_PROMPT_API_KEY",
		);
		const vaultVideoPromptBaseUrl = this.getSecretString(
			"llm_video_prompt_base_url",
			"LLM_VIDEO_PROMPT_BASE_URL",
		);
		if (vaultVideoPromptApiKey) {
			(this as { LLM_VIDEO_PROMPT_API_KEY: string | undefined }).LLM_VIDEO_PROMPT_API_KEY =
				vaultVideoPromptApiKey;
		}
		if (vaultVideoPromptBaseUrl) {
			(this as { LLM_VIDEO_PROMPT_BASE_URL: string | undefined }).LLM_VIDEO_PROMPT_BASE_URL =
				vaultVideoPromptBaseUrl;
		}

		const vaultGoogleProjectId = this.getSecretString(
			"google_cloud_project_id",
			"GOOGLE_CLOUD_PROJECT_ID",
		);
		if (vaultGoogleProjectId) {
			(this as { GOOGLE_CLOUD_PROJECT_ID: string | undefined }).GOOGLE_CLOUD_PROJECT_ID =
				vaultGoogleProjectId;
		}

		this.initialized = true;
	}

	public isInitialized(): boolean {
		return this.initialized;
	}
}

export const agentConfig = new AgentConfig();

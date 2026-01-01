import "dotenv/config";
import { BaseConfig } from "@/core/config/baseConfig";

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

  public readonly MCP_URLS: string[];

  constructor() {
    super();
    this.LLM_API_KEY = this.getOptionalString("LLM_API_KEY");
    this.LLM_BASE_URL = this.getOptionalString("LLM_BASE_URL");
    this.LLM_MODEL_NAME = this.getString("LLM_MODEL_NAME", "gpt-4.1");
    this.LLM_TEMPERATURE = this.getNumber("LLM_TEMPERATURE", 0);
    this.AGENT_MAX_RETRIES = this.getNumber("AGENT_MAX_RETRIES", 3);

    this.LLM_SUMMARIZATION_MODEL_NAME = this.getString(
      "LLM_SUMMARIZATION_MODEL_NAME",
      "gpt-5-nano"
    );
    this.LLM_SUMMARIZATION_TRIGGER_TOKENS = this.getNumber(
      "LLM_SUMMARIZATION_TRIGGER_TOKENS",
      4000
    );
    this.LLM_SUMMARIZATION_KEEP_MESSAGES = this.getNumber(
      "LLM_SUMMARIZATION_KEEP_MESSAGES",
      5
    );

    this.LLM_TOOL_CALL_THREAD_LIMIT = this.getNumber(
      "LLM_TOOL_CALL_THREAD_LIMIT",
      20
    );
    this.LLM_TOOL_CALL_RUN_LIMIT = this.getNumber(
      "LLM_TOOL_CALL_RUN_LIMIT",
      10
    );

    const mcpUrlString = this.getOptionalString("MCP_URL");
    this.MCP_URLS = mcpUrlString
      ? mcpUrlString
          .split(",")
          .map((url) => url.trim())
          .filter(Boolean)
      : [];
  }
}

export const agentConfig = new AgentConfig();

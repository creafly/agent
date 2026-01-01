process.env.NODE_ENV = "test";
process.env.SERVER_HOST = "0.0.0.0";
process.env.SERVER_PORT = "3000";
process.env.LOG_LEVEL = "error";

process.env.APPLICATION_NAME = "content-agent-test";
process.env.APPLICATION_DESCRIPTION = "Test environment";
process.env.APPLICATION_VERSION = "v1.0.0-test";

process.env.DATABASE_HOST = "localhost";
process.env.DATABASE_PORT = "5432";
process.env.DATABASE_NAME = "test";
process.env.DATABASE_USER = "test";
process.env.DATABASE_PASSWORD = "test";
process.env.DATABASE_SSL_MODE = "disable";

process.env.IDENTITY_SERVICE_URL = "http://localhost:8080";
process.env.SUBSCRIPTIONS_SERVICE_URL = "http://localhost:8082";
process.env.BRANDING_SERVICE_URL = "http://localhost:8084";

process.env.LLM_API_KEY = "test-api-key";
process.env.LLM_BASE_URL = "https://api.openai.com/v1";
process.env.LLM_MODEL_NAME = "gpt-4";
process.env.LLM_TEMPERATURE = "0";
process.env.AGENT_MAX_RETRIES = "3";

process.env.LLM_SUMMARIZATION_MODEL_NAME = "gpt-4";
process.env.LLM_SUMMARIZATION_TRIGGER_TOKENS = "4000";
process.env.LLM_SUMMARIZATION_KEEP_MESSAGES = "5";

process.env.LLM_TOOL_CALL_THREAD_LIMIT = "20";
process.env.LLM_TOOL_CALL_RUN_LIMIT = "10";

process.env.KAFKA_ENABLED = "false";
process.env.KAFKA_BROKERS = "localhost:9092";

process.env.CORS_ALLOWED_ORIGINS = "";
process.env.CORS_ALLOW_CREDENTIALS = "true";

process.env.DEFAULT_LOCALE = "en-US";

process.env.TRACING_ENABLED = "false";
process.env.OTLP_ENDPOINT = "localhost:4317";
process.env.SERVICE_VERSION = "1.0.0-test";
process.env.ENVIRONMENT = "test";

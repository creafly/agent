import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import {
  Tool as MCPTool,
  CallToolResultSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { logger } from "@/core/logger";
import { z } from "zod";
import { appConfig } from "@/core/config/appConfig";
import { MCPServerConfig } from "@/infra/mcp/config";
import { MCPToolSchema, TransportType } from "@/infra/mcp/types";

export class MCPClient {
  private config: MCPServerConfig;
  private toolsCache: MCPToolSchema[] | null = null;
  private client: Client | null = null;

  constructor(config: MCPServerConfig) {
    this.config = config;
  }

  private get transportType(): TransportType {
    if (this.config.url) {
      return "streamable-http";
    }
    return "stdio";
  }

  private async createTransport(): Promise<
    StdioClientTransport | StreamableHTTPClientTransport
  > {
    if (this.transportType === "streamable-http" && this.config.url) {
      logger.debug(
        { url: this.config.url },
        "Creating StreamableHTTP transport"
      );
      return new StreamableHTTPClientTransport(new URL(this.config.url));
    }

    if (!this.config.command) {
      throw new Error("MCP command is required for stdio transport");
    }

    logger.debug(
      { command: this.config.command, args: this.config.args },
      "Creating stdio transport"
    );
    return new StdioClientTransport({
      command: this.config.command,
      args: this.config.args,
      env: this.config.env,
    });
  }

  async connect(): Promise<void> {
    if (this.client) {
      return;
    }

    const transport = await this.createTransport();

    this.client = new Client({
      name: appConfig.APPLICATION_NAME,
      version: appConfig.APPLICATION_VERSION,
    });

    await this.client.connect(transport);
    logger.info({ server: this.config.name }, "Connected to MCP server");
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.close();
      this.client = null;
      this.toolsCache = null;
      logger.info({ server: this.config.name }, "Disconnected from MCP server");
    }
  }

  async listTools(forceRefresh = false): Promise<MCPToolSchema[]> {
    if (this.toolsCache && !forceRefresh) {
      return this.toolsCache;
    }

    await this.connect();

    if (!this.client) {
      throw new Error("MCP client not connected");
    }

    const result = await this.client.listTools();

    this.toolsCache = result.tools.map((tool: MCPTool) => ({
      name: tool.name,
      description: tool.description || "",
      inputSchema: tool.inputSchema as Record<string, unknown>,
    }));

    logger.info(
      { count: this.toolsCache.length, server: this.config.name },
      "Discovered MCP tools"
    );
    return this.toolsCache;
  }

  async callTool(
    name: string,
    args: Record<string, unknown>
  ): Promise<unknown> {
    await this.connect();

    if (!this.client) {
      throw new Error("MCP client not connected");
    }

    logger.debug({ tool: name, args }, "Calling MCP tool");

    const result = await this.client.callTool(
      { name, arguments: args },
      CallToolResultSchema
    );
    return this.parseResult(result);
  }

  private parseResult(result: unknown): unknown {
    if (!result || typeof result !== "object") {
      return result;
    }

    const resultObj = result as {
      content?: Array<{ type: string; text?: string }>;
    };

    if (!resultObj.content || !Array.isArray(resultObj.content)) {
      return result;
    }

    const contents = resultObj.content;

    if (contents.length === 0) {
      return null;
    }

    if (contents.length === 1) {
      const content = contents[0];
      if (content.text) {
        try {
          return JSON.parse(content.text);
        } catch {
          return content.text;
        }
      }
      return String(content);
    }

    return contents.map((content) => {
      if (content.text) {
        try {
          return JSON.parse(content.text);
        } catch {
          return content.text;
        }
      }
      return String(content);
    });
  }

  private jsonSchemaToZod(schema: Record<string, unknown>): z.ZodType<unknown> {
    const properties = (schema.properties || {}) as Record<
      string,
      Record<string, unknown>
    >;
    const required = new Set((schema.required || []) as string[]);

    const shape: Record<string, z.ZodType<unknown>> = {};

    for (const [fieldName, fieldSchema] of Object.entries(properties)) {
      let fieldType = this.jsonTypeToZod(fieldSchema);

      if (!required.has(fieldName)) {
        fieldType = fieldType.optional();
      }

      const description = fieldSchema.description as string | undefined;
      if (description) {
        fieldType = fieldType.describe(description);
      }

      shape[fieldName] = fieldType;
    }

    return z.object(shape);
  }

  private jsonTypeToZod(
    fieldSchema: Record<string, unknown>
  ): z.ZodType<unknown> {
    const jsonType = (fieldSchema.type || "string") as string;

    switch (jsonType) {
      case "string":
        return z.string();
      case "integer":
        return z.number().int();
      case "number":
        return z.number();
      case "boolean":
        return z.boolean();
      case "array":
        const items = fieldSchema.items as Record<string, unknown> | undefined;
        if (items) {
          return z.array(this.jsonTypeToZod(items));
        }
        return z.array(z.unknown());
      case "object":
        const nestedProps = fieldSchema.properties as
          | Record<string, unknown>
          | undefined;
        if (nestedProps) {
          return this.jsonSchemaToZod(fieldSchema);
        }
        return z.record(z.string(), z.unknown());
      default:
        return z.unknown();
    }
  }

  createLangChainTool(toolSchema: MCPToolSchema): {
    name: string;
    description: string;
    schema: z.ZodType<unknown>;
    func: (args: Record<string, unknown>) => Promise<unknown>;
  } {
    const name = toolSchema.name;
    const description = toolSchema.description || `MCP tool: ${name}`;
    const schema = this.jsonSchemaToZod(toolSchema.inputSchema);

    return {
      name,
      description,
      schema,
      func: async (args: Record<string, unknown>) => {
        return await this.callTool(name, args);
      },
    };
  }

  async getLangChainTools(): Promise<
    Array<{
      name: string;
      description: string;
      schema: z.ZodType<unknown>;
      func: (args: Record<string, unknown>) => Promise<unknown>;
    }>
  > {
    const toolSchemas = await this.listTools();
    const tools: Array<{
      name: string;
      description: string;
      schema: z.ZodType<unknown>;
      func: (args: Record<string, unknown>) => Promise<unknown>;
    }> = [];

    for (const schema of toolSchemas) {
      try {
        const tool = this.createLangChainTool(schema);
        tools.push(tool);
        logger.debug({ tool: schema.name }, "Created LangChain tool");
      } catch (error) {
        logger.error(
          { tool: schema.name, error },
          "Failed to create LangChain tool"
        );
      }
    }

    return tools;
  }
}

export async function getMCPTools(config: MCPServerConfig): Promise<
  Array<{
    name: string;
    description: string;
    schema: z.ZodType<unknown>;
    func: (args: Record<string, unknown>) => Promise<unknown>;
  }>
> {
  const client = new MCPClient(config);
  return await client.getLangChainTools();
}

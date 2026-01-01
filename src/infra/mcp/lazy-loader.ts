import { DynamicStructuredTool } from "@langchain/core/tools";
import { z } from "zod";
import { MCPClient } from "@/infra/mcp/index";
import { MCPServerConfig } from "@/infra/mcp/config";
import { MCPToolSchema } from "@/infra/mcp/types";
import { agentConfig } from "@/core/config/agentConfig";
import { logger } from "@/core/logger";

interface LazyMCPToolInfo {
  name: string;
  description: string;
  serverUrl: string;
}

class MCPToolManager {
  private clients: Map<string, MCPClient> = new Map();
  private toolRegistry: Map<string, LazyMCPToolInfo> = new Map();
  private initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    const urls = agentConfig.MCP_URLS;
    if (urls.length === 0) {
      logger.info("No MCP_URL configured, skipping MCP tool discovery");
      this.initialized = true;
      return;
    }

    logger.info({ count: urls.length }, "Discovering MCP tools from servers");

    for (const url of urls) {
      try {
        await this.discoverToolsFromServer(url);
      } catch (error) {
        logger.error(
          { url, error },
          "Failed to discover tools from MCP server"
        );
      }
    }

    this.initialized = true;
    logger.info(
      { totalTools: this.toolRegistry.size },
      "MCP tool discovery complete"
    );
  }

  private async discoverToolsFromServer(url: string): Promise<void> {
    const config: MCPServerConfig = {
      name: `mcp-${url}`,
      url,
    };

    const client = new MCPClient(config);

    try {
      const tools = await client.listTools();

      for (const tool of tools) {
        this.toolRegistry.set(tool.name, {
          name: tool.name,
          description: tool.description,
          serverUrl: url,
        });
        logger.debug({ tool: tool.name, server: url }, "Registered MCP tool");
      }

      this.clients.set(url, client);
    } catch (error) {
      logger.error({ url, error }, "Failed to list tools from MCP server");
      throw error;
    }
  }

  getToolSummaries(): Array<{ name: string; description: string }> {
    return Array.from(this.toolRegistry.values()).map(
      ({ name, description }) => ({
        name,
        description,
      })
    );
  }

  private async createLazyTool(
    toolName: string
  ): Promise<DynamicStructuredTool | null> {
    const toolInfo = this.toolRegistry.get(toolName);
    if (!toolInfo) {
      return null;
    }

    const client = this.clients.get(toolInfo.serverUrl);
    if (!client) {
      logger.error({ tool: toolName }, "No client found for MCP tool");
      return null;
    }

    const tools = await client.listTools();
    const toolSchema = tools.find((t: MCPToolSchema) => t.name === toolName);
    if (!toolSchema) {
      return null;
    }

    const langchainTool = client.createLangChainTool(toolSchema);

    return new DynamicStructuredTool({
      name: langchainTool.name,
      description: langchainTool.description,
      schema: langchainTool.schema as z.ZodObject<z.ZodRawShape>,
      func: async (args) => {
        logger.info({ tool: toolName, args }, "Executing MCP tool");
        return await langchainTool.func(args);
      },
    });
  }

  async getAllTools(): Promise<DynamicStructuredTool[]> {
    await this.initialize();

    const tools: DynamicStructuredTool[] = [];

    for (const [toolName] of this.toolRegistry) {
      const tool = await this.createLazyTool(toolName);
      if (tool) {
        tools.push(tool);
      }
    }

    return tools;
  }

  async shutdown(): Promise<void> {
    for (const [url, client] of this.clients) {
      try {
        await client.disconnect();
      } catch (error) {
        logger.error({ url, error }, "Error disconnecting MCP client");
      }
    }
    this.clients.clear();
    this.toolRegistry.clear();
    this.initialized = false;
  }
}

export const mcpToolManager = new MCPToolManager();

export async function getMCPToolsFromEnv(): Promise<DynamicStructuredTool[]> {
  return await mcpToolManager.getAllTools();
}

export async function getMCPToolSummaries(): Promise<
  Array<{ name: string; description: string }>
> {
  await mcpToolManager.initialize();
  return mcpToolManager.getToolSummaries();
}

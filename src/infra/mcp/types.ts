export interface MCPToolSchema {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export type TransportType = "stdio" | "streamable-http";

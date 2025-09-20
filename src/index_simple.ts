#!/usr/bin/env node

import dotenv from "dotenv";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

// Load environment variables
dotenv.config();

// Server information
const server = new Server({
  name: "practical-mcp-server",
  version: "1.0.0",
  capabilities: {
    tools: {},
  },
});

// Simple test tools
server.setRequestHandler({
  method: "tools/list"
}, async () => {
  return {
    tools: [
      {
        name: "test_connection",
        description: "Test if the MCP server is working",
        inputSchema: {
          type: "object",
          properties: {
            message: {
              type: "string",
              description: "Test message",
              default: "Hello MCP!"
            }
          }
        }
      }
    ]
  };
});

server.setRequestHandler({
  method: "tools/call"
}, async (request: any) => {
  const { name, arguments: args } = request.params;
  
  if (name === "test_connection") {
    const message = args?.message || "Hello MCP!";
    return {
      content: [
        {
          type: "text",
          text: `MCP Server is working! Message: ${message}`
        }
      ]
    };
  }
  
  throw new Error(`Unknown tool: ${name}`);
});

// Error handling
server.onerror = (error) => {
  console.error("[MCP Error]", error);
};

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  
  console.error("Simple MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Server failed to start:", error);
  process.exit(1);
});

#!/usr/bin/env node

import dotenv from "dotenv";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { fileTools } from "./tools/fileTools.js";
import { weatherTools } from "./tools/weatherTools.js";
import { systemTools } from "./tools/systemTools.js";
import { taskTools } from "./tools/taskTools.js";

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

// Error handling
server.onerror = (error) => {
  console.error("[MCP Error]", error);
};

process.on("SIGINT", async () => {
  await server.close();
  process.exit(0);
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
  process.exit(1);
});

process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
  process.exit(1);
});

// Initialize tools
async function initializeServer() {
  try {
    // Initialize all tool categories
    await fileTools.initialize(server);
    await weatherTools.initialize(server);
    await systemTools.initialize(server);
    await taskTools.initialize(server);

    console.error("MCP server initialized successfully with all tools");
  } catch (error) {
    console.error("Failed to initialize MCP server:", error);
    process.exit(1);
  }
}

// Start the server
async function main() {
  await initializeServer();
  
  const transport = new StdioServerTransport();
  await server.connect(transport);
  
  console.error("Practical MCP Server running on stdio");
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.error('Received SIGINT, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.error('Received SIGTERM, shutting down gracefully...');
  process.exit(0);
});

main().catch((error) => {
  console.error("Server failed to start:", error);
  process.exit(1);
});

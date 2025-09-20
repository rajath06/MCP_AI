#!/usr/bin/env node

import dotenv from "dotenv";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { 
  CallToolRequestSchema,
  ListToolsRequestSchema
} from "@modelcontextprotocol/sdk/types.js";

// Load environment variables silently
try {
  dotenv.config({ debug: false });
} catch (error) {
  // Silent fail for environment loading
}

// Server information
const server = new Server(
  {
    name: "practical-mcp-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Register tools/list handler
server.setRequestHandler(ListToolsRequestSchema, async () => {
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
      },
      {
        name: "get_current_weather",
        description: "Get current weather for a location",
        inputSchema: {
          type: "object",
          properties: {
            location: {
              type: "string",
              description: "City name for weather"
            }
          },
          required: ["location"]
        }
      }
    ]
  };
});

// Register tools/call handler
server.setRequestHandler(CallToolRequestSchema, async (request: any) => {
  const { name, arguments: args } = request.params;
  
  switch (name) {
    case "test_connection": {
      const message = args?.message || "Hello MCP!";
      return {
        content: [
          {
            type: "text",
            text: `🎉 MCP Server is working perfectly! Message: ${message}`
          }
        ]
      };
    }
    
    case "get_current_weather": {
      const location = args?.location || "Unknown";
      const hasApiKey = process.env.WEATHER_API_KEY && process.env.WEATHER_API_KEY !== "your_api_key_here";
      
      if (!hasApiKey) {
        return {
          content: [
            {
              type: "text",
              text: `Weather API not configured. To get real weather data for ${location}, please add your OpenWeatherMap API key to the .env file.`
            }
          ]
        };
      }
      
      return {
        content: [
          {
            type: "text",
            text: `🌤️ Weather for ${location}: API key configured! Real weather data would be fetched here.`
          }
        ]
      };
    }
    
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
});

// Error handling
server.onerror = (error) => {
  // Silent error handling for MCP protocol
};

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  
  // No logging to avoid interfering with MCP protocol
}

main().catch((error) => {
  // Silent error handling
  process.exit(1);
  process.exit(1);
});

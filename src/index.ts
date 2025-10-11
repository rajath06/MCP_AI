#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { config } from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Get the directory of the current module for proper path resolution
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables with explicit path resolution
const envPath = path.resolve(__dirname, '../.env');
config({ path: envPath });

// Also try loading from project root as fallback
if (!process.env.WEATHER_API_KEY && !process.env.OPENWEATHER_API_KEY) {
  config({ path: path.resolve(process.cwd(), '.env') });
}

// Weather API configuration - Support both naming conventions
const WEATHER_API_KEY = process.env.WEATHER_API_KEY || process.env.OPENWEATHER_API_KEY || "";
const WEATHER_API_BASE = "https://api.openweathermap.org/data/2.5";

// Comprehensive logging following MCP project guidelines
console.error(`[MCP Server] Starting server initialization`);
console.error(`[ENV] Current working directory: ${process.cwd()}`);
console.error(`[ENV] Script directory: ${__dirname}`);
console.error(`[ENV] Environment file path: ${envPath}`);
console.error(`[ENV] API Key configured: ${WEATHER_API_KEY ? 'Yes (length: ' + WEATHER_API_KEY.length + ')' : 'No'}`);
console.error(`[ENV] Available weather env vars: ${Object.keys(process.env).filter(k => k.includes('WEATHER')).join(', ') || 'None'}`);

// Initialize MCP Server with proper capabilities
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

/**
 * Weather data fetching with comprehensive error handling
 * Following MCP project guidelines for proper error handling and logging
 */
async function fetchWeatherData(location: string): Promise<string> {
  console.error(`[Weather] Processing request for location: ${location}`);
  console.error(`[Weather] API Key status: ${WEATHER_API_KEY ? 'Available' : 'Missing'}`);
  
  // Validate API key configuration
  if (!WEATHER_API_KEY) {
    console.error(`[Weather] API key validation failed`);
    return `❌ Weather API key not configured. Please set WEATHER_API_KEY in your .env file.

**Debug Information:**
• Current directory: ${process.cwd()}
• Environment file: ${envPath}
• Environment variables loaded: ${Object.keys(process.env).length}
• Weather-related env vars: ${Object.keys(process.env).filter(k => k.includes('WEATHER')).join(', ') || 'None'}

**Setup Instructions:**
1. Verify .env file exists in project root
2. Add: WEATHER_API_KEY=your_api_key_here
3. Rebuild project: npm run build
4. Restart server: npm run inspector

**Get API Key:** https://openweathermap.org/api`;
  }

  try {
    // Construct API URL with proper encoding
    const url = `${WEATHER_API_BASE}/weather?q=${encodeURIComponent(location)}&appid=${WEATHER_API_KEY}&units=metric`;
    console.error(`[Weather] Making API request to OpenWeatherMap`);
    console.error(`[Weather] Request URL: ${url.replace(WEATHER_API_KEY, 'HIDDEN_API_KEY')}`);
    
    const response = await fetch(url);
    console.error(`[Weather] API Response status: ${response.status}`);
    
    // Handle API response errors with specific error messages
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[Weather] API Error response: ${errorText}`);
      
      switch (response.status) {
        case 401:
          return `❌ Invalid API key. Please verify your OpenWeatherMap API key.
          
**Current Configuration:**
• Key length: ${WEATHER_API_KEY.length} characters
• Key preview: ${WEATHER_API_KEY.substring(0, 8)}...
• Verify your key at: https://openweathermap.org/api-keys

**Common Issues:**
• Ensure API key is active (may take 10 minutes after creation)
• Check for extra spaces or characters in .env file
• Verify you're using the correct API key`;

        case 404:
          return `❌ Location "${location}" not found.
          
**Suggestions:**
• Try "City, Country" format (e.g., "New York, US")
• Check spelling of city name
• Use major city names for better results
• Try coordinates format: "lat,lon"`;

        case 429:
          return `❌ API rate limit exceeded. Please wait and try again.
          
**Rate Limits:**
• Free tier: 60 calls/minute, 1000 calls/day
• Consider upgrading your OpenWeatherMap plan for higher limits`;

        default:
          return `❌ Weather API error: ${response.status} ${response.statusText}
          
**Error Details:** ${errorText}
**Location:** ${location}`;
      }
    }

    // Parse successful response
    const data = await response.json();
    console.error(`[Weather] Successfully retrieved weather data for: ${data.name}, ${data.sys.country}`);
    
    // Extract weather information with proper error handling
    const {
      name,
      sys: { country },
      main: { temp, feels_like, humidity, pressure },
      weather: [{ main: weatherMain, description }],
      wind: { speed: windSpeed = 0 } = {},
      visibility = 0,
      clouds: { all: cloudiness = 0 } = {}
    } = data;

    // Generate umbrella recommendation with comprehensive logic
    const needsUmbrella = weatherMain.toLowerCase().includes('rain') || 
                         weatherMain.toLowerCase().includes('drizzle') || 
                         weatherMain.toLowerCase().includes('thunderstorm') ||
                         weatherMain.toLowerCase().includes('snow');
    
    const umbrellaAdvice = needsUmbrella ? "☔ Yes, bring an umbrella!" : "☀️ No umbrella needed!";

    // Generate activity suggestions based on conditions
    const getActivitySuggestions = (temp: number, weather: string, wind: number): string => {
      const suggestions: string[] = [];
      const condition = weather.toLowerCase();
      
      if (temp >= 20 && !condition.includes('rain') && !condition.includes('snow')) {
        suggestions.push('Perfect for outdoor activities like walking, cycling, or picnics');
      } else if (temp >= 15 && temp < 20) {
        suggestions.push('Great for outdoor activities with light jacket');
      } else if (temp < 10) {
        suggestions.push('Ideal for indoor activities, museums, or cozy cafes');
      } else if (condition.includes('rain') || condition.includes('snow')) {
        suggestions.push('Perfect for indoor shopping, movie theaters, or reading');
      }
      
      if (wind > 10) {
        suggestions.push('Windy conditions - secure loose items and consider wind-resistant activities');
      }
      
      if (cloudiness > 80) {
        suggestions.push('Overcast skies - great for photography with soft lighting');
      }
      
      return suggestions.length > 0 ? suggestions.join('\n• ') : 'Check local recommendations for current activities';
    };

    // Format comprehensive weather report
    const weatherReport = `🌤️ **Weather Report for ${name}, ${country}**

**Current Conditions:**
• 🌡️ Temperature: ${Math.round(temp)}°C (feels like ${Math.round(feels_like)}°C)
• ☁️ Conditions: ${description.charAt(0).toUpperCase() + description.slice(1)}
• 💧 Humidity: ${humidity}%
• 🌪️ Wind Speed: ${windSpeed} m/s
• 👁️ Visibility: ${visibility ? (visibility / 1000).toFixed(1) + ' km' : 'N/A'}
• 📊 Pressure: ${pressure} hPa
• ☁️ Cloud Cover: ${cloudiness}%

**🌂 Umbrella Recommendation:** ${umbrellaAdvice}

**🎯 Activity Suggestions:**
• ${getActivitySuggestions(temp, weatherMain, windSpeed)}

**📍 Location Details:**
• Coordinates: ${data.coord.lat}°N, ${data.coord.lon}°E
• Timezone: UTC${data.timezone >= 0 ? '+' : ''}${data.timezone / 3600}

*Weather data provided by OpenWeatherMap API*
*Last updated: ${new Date(data.dt * 1000).toLocaleString()}*
*API Status: ✅ Successfully Connected*`;

    console.error(`[Weather] Generated comprehensive weather report for ${name}`);
    return weatherReport;

  } catch (error) {
    console.error(`[Weather] Error fetching weather data:`, error);
    
    if (error instanceof TypeError && error.message.includes('fetch')) {
      return `❌ Network error: Unable to connect to weather service.
      
**Possible Causes:**
• Internet connection issues
• Firewall blocking requests
• Weather service temporarily unavailable

**Troubleshooting:**
• Check your internet connection
• Try again in a few moments
• Verify firewall settings allow outbound HTTPS requests`;
    }
    
    return `❌ Unexpected error fetching weather data for "${location}".
    
**Error Details:** ${error instanceof Error ? error.message : 'Unknown error'}
**Location:** ${location}
**API Key Status:** ${WEATHER_API_KEY ? 'Configured' : 'Missing'}

Please try again or contact support if the issue persists.`;
  }
}

// MCP Protocol: List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  console.error("[MCP] Tools list requested - returning available tools");
  return {
    tools: [
      {
        name: "test_connection",
        description: "Test if the MCP server is working correctly",
        inputSchema: {
          type: "object",
          properties: {
            message: {
              type: "string",
              description: "A test message to echo back for verification",
            },
          },
        },
      },
      {
        name: "get_current_weather",
        description: "Get comprehensive current weather information for any location with umbrella recommendation and activity suggestions",
        inputSchema: {
          type: "object",
          properties: {
            location: {
              type: "string",
              description: "The location to get weather for (city, state, country format recommended)",
            },
          },
          required: ["location"],
        },
      },
    ],
  };
});

// MCP Protocol: Handle tool execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  console.error(`[MCP] Tool execution requested: ${name}`);
  console.error(`[MCP] Tool arguments: ${JSON.stringify(args)}`);

  try {
    switch (name) {
      case "test_connection": {
        const message = args?.message || "No message provided";
        console.error(`[MCP] Test connection executed with message: ${message}`);
        
        return {
          content: [
            {
              type: "text",
              text: `✅ **MCP Server Connection Test Successful!**
              
**Server Status:**
• MCP Protocol: ✅ Active
• TypeScript Compilation: ✅ Success
• Error Handling: ✅ Implemented
• Logging System: ✅ Comprehensive

**Environment Status:**
• API Key Configured: ${WEATHER_API_KEY ? '✅ Yes' : '❌ No'}
• Environment Variables: ${Object.keys(process.env).length} loaded
• Project Directory: ${process.cwd()}

**Echo Test:** ${message}

**Ready for LinkedIn Showcase!** 🚀`,
            },
          ],
        };
      }

      case "get_current_weather": {
        const location = args?.location;
        
        // Validate required parameters
        if (!location || typeof location !== 'string' || location.trim().length === 0) {
          throw new Error("Location parameter is required and must be a non-empty string");
        }

        console.error(`[MCP] Weather request initiated for location: ${location}`);
        const weatherData = await fetchWeatherData(location.trim());
        console.error(`[MCP] Weather request completed for location: ${location}`);
        
        return {
          content: [
            {
              type: "text",
              text: weatherData,
            },
          ],
        };
      }

      default:
        console.error(`[MCP] Unknown tool requested: ${name}`);
        throw new Error(`Unknown tool: ${name}. Available tools: test_connection, get_current_weather`);
    }
  } catch (error) {
    console.error(`[MCP] Error executing tool ${name}:`, error);
    
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred during tool execution';
    
    return {
      content: [
        {
          type: "text",
          text: `❌ **Tool Execution Error**

**Tool:** ${name}
**Error:** ${errorMessage}
**Arguments:** ${JSON.stringify(args)}

**Troubleshooting:**
• Verify tool parameters are correct
• Check server logs for detailed error information
• Ensure all required dependencies are installed

**Available Tools:** test_connection, get_current_weather`,
        },
      ],
      isError: true,
    };
  }
});

// Server initialization with comprehensive error handling
async function main(): Promise<void> {
  try {
    console.error(`[MCP Server] Initializing MCP server connection`);
    
    const transport = new StdioServerTransport();
    await server.connect(transport);
    
    console.error("✅ MCP Server started successfully");
    console.error("🌤️ Weather capabilities: Ready");
    console.error("🔧 Test tools: Available");
    console.error("📊 Comprehensive logging: Enabled");
    console.error(`🔑 API Key Status: ${WEATHER_API_KEY ? 'Configured ✅' : 'Missing ❌'}`);
    console.error("🚀 Ready for LinkedIn demonstration!");
    
  } catch (error) {
    console.error("❌ Critical error: Server failed to start");
    console.error("Error details:", error);
    console.error("Stack trace:", error instanceof Error ? error.stack : 'No stack trace available');
    process.exit(1);
  }
}

// Start the server with proper error handling
main().catch((error) => {
  console.error("❌ Fatal error in main execution:");
  console.error(error);
  process.exit(1);
});

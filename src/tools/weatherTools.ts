import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { z } from "zod";
import axios from "axios";

// Weather API configuration - Fixed variable name to match .env
const WEATHER_API_KEY = process.env.OPENWEATHER_API_KEY || "";
const WEATHER_API_BASE = "https://api.openweathermap.org/data/2.5";

// Input schemas
const CurrentWeatherSchema = z.object({
  location: z.string().describe("City name or coordinates (lat,lon)")
});

const WeatherForecastSchema = z.object({
  location: z.string().describe("City name or coordinates (lat,lon)"),
  days: z.number().optional().default(5).describe("Number of days for forecast (1-5)")
});

const WeatherAlertsSchema = z.object({
  location: z.string().describe("City name or coordinates (lat,lon)")
});

// Helper functions
async function getCoordinates(location: string): Promise<{ lat: number; lon: number; name: string }> {
  console.error(`[Weather] Getting coordinates for: ${location}`);
  
  // Check if location is already coordinates
  const coordMatch = location.match(/^(-?\d+\.?\d*),\s*(-?\d+\.?\d*)$/);
  if (coordMatch) {
    return {
      lat: parseFloat(coordMatch[1]),
      lon: parseFloat(coordMatch[2]),
      name: `${coordMatch[1]}, ${coordMatch[2]}`
    };
  }

  // Use geocoding API to get coordinates
  const response = await axios.get(`${WEATHER_API_BASE}/weather`, {
    params: {
      q: location,
      appid: WEATHER_API_KEY,
      units: 'metric'
    }
  });

  return {
    lat: response.data.coord.lat,
    lon: response.data.coord.lon,
    name: `${response.data.name}, ${response.data.sys.country}`
  };
}

function formatTemperature(temp: number): string {
  return `${Math.round(temp)}°C (${Math.round(temp * 9/5 + 32)}°F)`;
}

function formatWeatherDescription(weather: any): string {
  return weather.map((w: any) => w.description.charAt(0).toUpperCase() + w.description.slice(1)).join(', ');
}

function getUmbrellaRecommendation(weather: any): string {
  const condition = weather[0].main.toLowerCase();
  if (condition.includes('rain') || condition.includes('drizzle') || condition.includes('thunderstorm')) {
    return "☔ Yes, bring an umbrella!";
  }
  return "☀️ No umbrella needed!";
}

function getActivitySuggestions(temp: number, weather: any, windSpeed: number): string {
  const suggestions = [];
  const condition = weather[0].main.toLowerCase();
  
  if (temp >= 20 && !condition.includes('rain')) {
    suggestions.push('Perfect for outdoor activities like walking or picnics');
  } else if (temp < 10) {
    suggestions.push('Great weather for indoor activities, museums, or cozy cafes');
  } else if (condition.includes('rain')) {
    suggestions.push('Ideal for indoor shopping, movie theaters, or reading');
  }
  
  if (windSpeed > 10) {
    suggestions.push('Windy conditions - secure loose items if going outside');
  }
  
  return suggestions.length > 0 ? suggestions.join('\n• ') : 'Check local recommendations for activities';
}

export const weatherTools = {
  async initialize(server: Server) {
    server.setRequestHandler("tools/call", async (request: any) => {
      const { name, arguments: args } = request.params;

      // Check if API key is available
      if (!WEATHER_API_KEY) {
        console.error("[Weather] API key not configured");
        return {
          content: [
            {
              type: "text",
              text: "❌ Weather API key not configured. Please set OPENWEATHER_API_KEY environment variable with your OpenWeatherMap API key."
            }
          ],
          isError: true
        };
      }

      switch (name) {
        case "get_current_weather": {
          console.error(`[Weather] Processing get_current_weather request for: ${args?.location}`);
          
          try {
            const { location } = CurrentWeatherSchema.parse(args);
            const coords = await getCoordinates(location);
            
            console.error(`[Weather] Fetching weather data for coordinates: ${coords.lat}, ${coords.lon}`);
            
            const response = await axios.get(`${WEATHER_API_BASE}/weather`, {
              params: {
                lat: coords.lat,
                lon: coords.lon,
                appid: WEATHER_API_KEY,
                units: 'metric'
              }
            });

            const data = response.data;
            const umbrellaAdvice = getUmbrellaRecommendation(data.weather);
            const activitySuggestions = getActivitySuggestions(data.main.temp, data.weather, data.wind?.speed || 0);

            const weatherReport = `🌤️ **Weather for ${coords.name}**

**Current Conditions:**
• Temperature: ${formatTemperature(data.main.temp)} (feels like ${formatTemperature(data.main.feels_like)})
• Conditions: ${formatWeatherDescription(data.weather)}
• Humidity: ${data.main.humidity}%
• Wind: ${data.wind?.speed || 0} m/s from ${data.wind?.deg ? data.wind.deg + '°' : 'N/A'}
• Visibility: ${data.visibility ? (data.visibility / 1000).toFixed(1) + ' km' : 'N/A'}
• Pressure: ${data.main.pressure} hPa
• Cloudiness: ${data.clouds.all}%

**Umbrella Recommendation:** ${umbrellaAdvice}

**Activity Suggestions:**
• ${activitySuggestions}

🌅 Sunrise: ${new Date(data.sys.sunrise * 1000).toLocaleTimeString()}
🌇 Sunset: ${new Date(data.sys.sunset * 1000).toLocaleTimeString()}

*Last updated: ${new Date(data.dt * 1000).toLocaleString()}*`;

            console.error(`[Weather] Successfully retrieved weather for: ${coords.name}`);
            
            return {
              content: [
                {
                  type: "text",
                  text: weatherReport
                }
              ]
            };
          } catch (error: any) {
            console.error(`[Weather] Error in get_current_weather:`, error.message);
            
            let errorMessage = "Unable to fetch weather data";
            
            if (error.response?.status === 401) {
              errorMessage = "Invalid API key. Please check your OpenWeatherMap API key.";
            } else if (error.response?.status === 404) {
              errorMessage = `Location "${args?.location}" not found. Please check the spelling.`;
            } else if (error.response?.data?.message) {
              errorMessage = error.response.data.message;
            }
            
            return {
              content: [
                {
                  type: "text",
                  text: `❌ Weather Error: ${errorMessage}`
                }
              ],
              isError: true
            };
          }
        }

        case "get_weather_forecast": {
          const { location, days } = WeatherForecastSchema.parse(args);
          
          try {
            const coords = await getCoordinates(location);
            
            const response = await axios.get(`${WEATHER_API_BASE}/forecast`, {
              params: {
                lat: coords.lat,
                lon: coords.lon,
                appid: WEATHER_API_KEY,
                units: 'metric',
                cnt: days * 8 // 8 forecasts per day (every 3 hours)
              }
            });

            const data = response.data;
            const forecasts: any[] = [];
            
            // Group forecasts by day
            const forecastsByDay: { [key: string]: any[] } = {};
            
            data.list.forEach((forecast: any) => {
              const date = new Date(forecast.dt * 1000).toDateString();
              if (!forecastsByDay[date]) {
                forecastsByDay[date] = [];
              }
              forecastsByDay[date].push(forecast);
            });

            // Create daily summaries
            Object.entries(forecastsByDay).slice(0, days).forEach(([date, dayForecasts]) => {
              const temps = dayForecasts.map(f => f.main.temp);
              const minTemp = Math.min(...temps);
              const maxTemp = Math.max(...temps);
              
              // Get the most common weather condition
              const conditions = dayForecasts.map(f => f.weather[0].description);
              const mostCommon = conditions.reduce((a, b, i, arr) =>
                arr.filter(v => v === a).length >= arr.filter(v => v === b).length ? a : b
              );

              const avgHumidity = Math.round(dayForecasts.reduce((sum, f) => sum + f.main.humidity, 0) / dayForecasts.length);
              const avgWind = Math.round(dayForecasts.reduce((sum, f) => sum + (f.wind?.speed || 0), 0) / dayForecasts.length * 10) / 10;

              forecasts.push({
                date: date,
                minTemp: formatTemperature(minTemp),
                maxTemp: formatTemperature(maxTemp),
                condition: mostCommon,
                humidity: `${avgHumidity}%`,
                windSpeed: `${avgWind} m/s`,
                precipitation: dayForecasts.some(f => f.rain || f.snow) ? 'Yes' : 'No'
              });
            });

            const forecastText = forecasts.map(f => 
              `📅 ${f.date}
🌡️ ${f.minTemp} - ${f.maxTemp}
🌤️ ${f.condition}
💧 Humidity: ${f.humidity}
🌪️ Wind: ${f.windSpeed}
🌧️ Precipitation: ${f.precipitation}`
            ).join('\n\n');

            return {
              content: [
                {
                  type: "text",
                  text: `${days}-Day Weather Forecast for ${coords.name}:

${forecastText}`
                }
              ]
            };
          } catch (error: any) {
            return {
              content: [
                {
                  type: "text",
                  text: `❌ Error getting weather forecast: ${error.response?.data?.message || error.message}`
                }
              ],
              isError: true
            };
          }
        }

        case "get_weather_alerts": {
          const { location } = WeatherAlertsSchema.parse(args);
          
          try {
            const coords = await getCoordinates(location);
            
            // OpenWeatherMap One Call API for alerts (requires different endpoint)
            const response = await axios.get(`https://api.openweathermap.org/data/3.0/onecall`, {
              params: {
                lat: coords.lat,
                lon: coords.lon,
                appid: WEATHER_API_KEY,
                exclude: 'minutely,hourly,daily'
              }
            });

            const alerts = response.data.alerts || [];
            
            if (alerts.length === 0) {
              return {
                content: [
                  {
                    type: "text",
                    text: `✅ No active weather alerts for ${coords.name}`
                  }
                ]
              };
            }

            const alertsText = alerts.map((alert: any, index: number) => 
              `⚠️ Alert ${index + 1}: ${alert.event}
📋 Source: ${alert.sender_name}
⏰ Start: ${new Date(alert.start * 1000).toLocaleString()}
⏰ End: ${new Date(alert.end * 1000).toLocaleString()}
📝 Description: ${alert.description}`
            ).join('\n\n');

            return {
              content: [
                {
                  type: "text",
                  text: `⚠️ Weather Alerts for ${coords.name}:

${alertsText}`
                }
              ]
            };
          } catch (error: any) {
            // If One Call API fails, try to get basic weather data
            if (error.response?.status === 401) {
              return {
                content: [
                  {
                    type: "text",
                    text: `Weather alerts require OpenWeatherMap One Call API subscription. Current API key only supports basic weather data.`
                  }
                ],
                isError: true
              };
            }
            
            return {
              content: [
                {
                  type: "text",
                  text: `❌ Error getting weather alerts: ${error.response?.data?.message || error.message}`
                }
              ],
              isError: true
            };
          }
        }

        case "analyze_weather_trends": {
          const { location } = CurrentWeatherSchema.parse(args);
          
          try {
            // Get current weather and 5-day forecast
            const coords = await getCoordinates(location);
            
            const [currentResponse, forecastResponse] = await Promise.all([
              axios.get(`${WEATHER_API_BASE}/weather`, {
                params: { lat: coords.lat, lon: coords.lon, appid: WEATHER_API_KEY, units: 'metric' }
              }),
              axios.get(`${WEATHER_API_BASE}/forecast`, {
                params: { lat: coords.lat, lon: coords.lon, appid: WEATHER_API_KEY, units: 'metric' }
              })
            ]);

            const current = currentResponse.data;
            const forecast = forecastResponse.data;

            // Analyze temperature trends
            const temps = forecast.list.slice(0, 16).map((f: any) => f.main.temp); // Next 48 hours
            const avgTemp = temps.reduce((sum: number, temp: number) => sum + temp, 0) / temps.length;
            const tempTrend = temps[temps.length - 1] > temps[0] ? 'rising' : 'falling';

            // Analyze precipitation probability
            const precipForecasts = forecast.list.slice(0, 8).filter((f: any) => f.rain || f.snow);
            const precipChance = (precipForecasts.length / 8) * 100;

            // Wind analysis
            const winds = forecast.list.slice(0, 8).map((f: any) => f.wind?.speed || 0);
            const avgWind = winds.reduce((sum, wind) => sum + wind, 0) / winds.length;

            const analysis = `📊 Weather Trend Analysis for ${coords.name}:

**Current Conditions:**
• Temperature: ${formatTemperature(current.main.temp)}
• Conditions: ${formatWeatherDescription(current.weather)}
• Wind: ${current.wind?.speed || 0} m/s

**24-48 Hour Trends:**
• Temperature trend: ${tempTrend} (avg: ${formatTemperature(avgTemp)})
• Precipitation probability: ${Math.round(precipChance)}%
• Average wind speed: ${Math.round(avgWind * 10) / 10} m/s

**Recommendations:**
${precipChance > 50 ? '• Expect rain/snow - plan indoor activities' : '• Weather looks clear for outdoor activities'}
${avgWind > 5 ? '• Windy conditions expected - secure loose items' : '• Calm wind conditions'}
${tempTrend === 'rising' ? '• Temperatures warming up' : '• Temperatures cooling down'}`;

            return {
              content: [
                {
                  type: "text",
                  text: analysis
                }
              ]
            };
          } catch (error: any) {
            return {
              content: [
                {
                  type: "text",
                  text: `❌ Error analyzing weather trends: ${error.response?.data?.message || error.message}`
                }
              ],
              isError: true
            };
          }
        }
      }
    });

    // Register weather tools in the tools list
    server.setRequestHandler("tools/list", async () => {
      return {
        tools: [
          {
            name: "get_current_weather",
            description: "Get current weather conditions for a location with umbrella recommendation",
            inputSchema: CurrentWeatherSchema.schema
          },
          {
            name: "get_weather_forecast",
            description: "Get weather forecast for a location (1-5 days)",
            inputSchema: WeatherForecastSchema.schema
          },
          {
            name: "get_weather_alerts",
            description: "Get active weather alerts for a location",
            inputSchema: WeatherAlertsSchema.schema
          },
          {
            name: "analyze_weather_trends",
            description: "Analyze weather trends and provide recommendations",
            inputSchema: CurrentWeatherSchema.schema
          }
        ]
      };
    });
  }
};

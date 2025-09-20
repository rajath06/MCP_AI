# 🌤️ Weather Forecast Setup Guide

## Quick Setup (5 minutes)

### Step 1: Get Your Free API Key

1. **Visit:** https://openweathermap.org/api
2. **Click:** "Sign Up" (completely free!)
3. **Create account** with your email
4. **Verify email** (check spam folder)
5. **Go to "API Keys"** in your dashboard
6. **Copy** your default API key

### Step 2: Add API Key to Your Project

1. **Open the `.env` file** in your project folder
2. **Replace** `your_api_key_here` with your actual API key:

```env
WEATHER_API_KEY=abcd1234567890abcd1234567890abcd
```

### Step 3: Restart Your MCP Server

```powershell
# Stop the current inspector (Ctrl+C)
# Then restart it:
$env:PATH += ";C:\Program Files\nodejs"; npm run inspector
```

## 🧪 Test Your Weather Tools

Once your server is running, test these in the MCP Inspector:

### **Current Weather:**
- Tool: `get_current_weather`
- Location: `New York` or `London` or `Tokyo`

### **5-Day Forecast:**
- Tool: `get_weather_forecast`  
- Location: `San Francisco`
- Days: `5`

### **Weather Alerts:**
- Tool: `get_weather_alerts`
- Location: `Miami` (or any coastal city)

### **Weather Trends:**
- Tool: `get_weather_trends`
- Location: `Seattle`

## 🌍 Location Formats Supported

You can use any of these formats:

- **City names:** `New York`, `London`, `Tokyo`
- **City, Country:** `Paris, FR`, `Sydney, AU`
- **Coordinates:** `40.7128,-74.0060` (NYC)
- **ZIP codes (US):** `10001,US`

## 📊 What You'll Get

### **Current Weather Response:**
```json
{
  "location": "New York",
  "temperature": 22,
  "feels_like": 24,
  "humidity": 65,
  "description": "Clear sky",
  "wind_speed": 3.2,
  "recommendations": [
    "Perfect weather for outdoor activities!",
    "Light jacket recommended for evening"
  ]
}
```

### **5-Day Forecast Response:**
```json
{
  "location": "London",
  "forecast": [
    {
      "date": "2025-09-21",
      "high": 18,
      "low": 12,
      "description": "Light rain",
      "precipitation": 65
    }
    // ... 4 more days
  ],
  "recommendations": [
    "Umbrella recommended for the week",
    "Indoor activities suggested for Tuesday"
  ]
}
```

## 🚨 Troubleshooting

### **"Invalid API key" Error:**
- Check your API key is correct in `.env`
- Make sure there are no extra spaces
- API keys can take up to 2 hours to activate

### **"Location not found" Error:**
- Try a different city name format
- Use `City, Country` format (e.g., `Paris, FR`)
- Check spelling of city name

### **"No API key" Error:**
- Make sure `.env` file exists
- Check the file has `WEATHER_API_KEY=your_key`
- Restart your MCP server after adding the key

## 🎯 Perfect for LinkedIn Demo!

Great demo commands to show off:

1. **"What's the weather in my city?"**
2. **"Give me a 5-day forecast for London with travel advice"**
3. **"Check for weather alerts in Miami"**
4. **"Analyze weather trends for Seattle this week"**

Each tool provides intelligent recommendations beyond just raw weather data!

## 🔮 Advanced Usage

### **Multiple Locations:**
You can check weather for multiple cities by calling the tools multiple times.

### **Coordinate Precision:**
Use exact coordinates for precise weather data:
```
40.7589,-73.9851  (Times Square, NYC)
```

### **Weather Planning:**
The tools provide activity recommendations based on conditions:
- ☀️ Outdoor activity suggestions
- 🌧️ Indoor alternatives  
- 🧥 Clothing recommendations
- 🚗 Travel advisories

Your weather forecasts are now ready! 🌤️

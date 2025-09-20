# 🤖 Claude Desktop Integration Guide

## Setup Claude Desktop with Your MCP Server

### Step 1: Install Claude Desktop

1. **Download Claude Desktop:**
   - Go to: https://claude.ai/download
   - Download for Windows
   - Install the application

2. **Launch Claude Desktop:**
   - Open the application
   - Sign in with your Anthropic account
   - You're ready for the next step!

### Step 2: Configure MCP Server

1. **Open Claude Desktop Settings:**
   - Click the gear icon (⚙️) in the bottom left
   - Go to the **"Developer"** tab
   - You'll see an MCP configuration section

2. **Edit Configuration:**
   - Click **"Edit Config"** button
   - This opens your MCP configuration file

3. **Add Your Server Configuration:**

Replace the entire content with this configuration:

```json
{
  "mcpServers": {
    "practical-mcp-server": {
      "command": "node",
      "args": [
        "C:/Users/rajakg/OneDrive - Cisco/Desktop/Azure_MCP/build/index.js"
      ],
      "env": {
        "NODE_PATH": "C:/Program Files/nodejs",
        "PATH": "C:/Program Files/nodejs;%PATH%"
      }
    }
  }
}
```

### Step 3: Restart Claude Desktop

1. **Close Claude Desktop completely**
2. **Reopen Claude Desktop**
3. **Check for your tools in the sidebar**

You should see your MCP server tools available!

---

## 🧪 Testing Your Integration

### Test Commands to Try:

#### **File Operations:**
```
"Show me all files in my Documents folder"
"Create a new file called 'test.txt' with the content 'Hello MCP!'"
"Search for all .pdf files on my Desktop"
"Tell me the details about my most recent document"
```

#### **System Information:**
```
"What's my current CPU and memory usage?"
"Show me which processes are using the most resources"
"Check my disk space and system performance"
"Give me a complete system health report"
```

#### **Task Management:**
```
"Create a high-priority task to review my LinkedIn post by tomorrow"
"Show me all my pending tasks organized by priority"
"Create a task called 'Demo MCP server to team' and mark it as completed"
"Search for tasks related to 'LinkedIn' or 'social media'"
```

#### **Weather Features (if API key configured):**
```
"What's the current weather in New York with activity recommendations?"
"Give me a 5-day forecast for London with travel advice"
"Check for any weather alerts in San Francisco"
"Analyze weather trends for Seattle and suggest the best days for outdoor activities"
```

---

## 🚨 Troubleshooting

### Issue: "MCP server not found"
**Solution:**
1. Make sure your MCP server is built: `npm run build`
2. Check the file path in config is correct
3. Ensure Node.js path is correct: `C:/Program Files/nodejs`

### Issue: "Tools not appearing"
**Solution:**
1. Restart Claude Desktop completely
2. Check the Developer tab for error messages
3. Verify your config JSON syntax is valid

### Issue: "Permission denied"
**Solution:**
1. Run Claude Desktop as Administrator
2. Make sure the file paths are accessible
3. Check Windows permissions on the project folder

### Issue: "Server keeps disconnecting"
**Solution:**
1. Make sure your project directory doesn't have spaces in the path
2. Use forward slashes (/) in the config file paths
3. Check that build/index.js exists and is executable

---

## 🎯 Perfect Demo Script

Once working, here's a great demo sequence for screenshots/video:

### **Demo 1: File Management**
```
User: "Show me all the files in my Desktop folder and their sizes"
Claude: [Lists files with details using your file tools]
User: "Create a new file called 'mcp-demo.txt' with a summary of this project"
Claude: [Creates file using your file tools]
```

### **Demo 2: System Monitoring**
```
User: "Give me a complete system performance report"
Claude: [Shows CPU, memory, disk usage using your system tools]
User: "Which applications are using the most memory right now?"
Claude: [Lists top processes using your system tools]
```

### **Demo 3: Task Management**
```
User: "Create a task to share my MCP project on LinkedIn with high priority"
Claude: [Creates task using your task tools]
User: "Show me all my tasks for this week"
Claude: [Lists tasks using your task tools]
```

### **Demo 4: Weather Integration**
```
User: "What's the weather like in my city and should I go for a walk?"
Claude: [Gets weather and provides recommendations using your weather tools]
```

---

## 📸 Screenshot Opportunities

### **Configuration Screenshots:**
1. Claude Desktop settings page
2. MCP configuration file with your server
3. Tools appearing in Claude's interface

### **Usage Screenshots:**
1. Claude using your file tools to list directories
2. System information being displayed through Claude
3. Task creation and management via Claude
4. Weather information with recommendations

### **Before/After Screenshots:**
1. Claude without MCP tools (basic functionality)
2. Claude with your MCP tools (enhanced capabilities)

---

## 🚀 Advanced Configuration

### **Optional: Environment Variables**

If you want to add weather functionality, create a `.env` file:

```env
WEATHER_API_KEY=your_openweathermap_api_key
```

Then update your Claude config:

```json
{
  "mcpServers": {
    "practical-mcp-server": {
      "command": "node",
      "args": [
        "C:/Users/rajakg/OneDrive - Cisco/Desktop/Azure_MCP/build/index.js"
      ],
      "env": {
        "NODE_PATH": "C:/Program Files/nodejs",
        "PATH": "C:/Program Files/nodejs;%PATH%",
        "WEATHER_API_KEY": "your_openweathermap_api_key"
      }
    }
  }
}
```

### **Multiple Server Configuration:**

You can also run multiple MCP servers:

```json
{
  "mcpServers": {
    "practical-mcp-server": {
      "command": "node",
      "args": ["C:/Users/rajakg/OneDrive - Cisco/Desktop/Azure_MCP/build/index.js"]
    },
    "another-server": {
      "command": "python",
      "args": ["path/to/another/server.py"]
    }
  }
}
```

---

## 🎉 Success Indicators

You'll know it's working when:

1. ✅ **Tools appear** in Claude's interface
2. ✅ **File operations** work seamlessly
3. ✅ **System info** displays correctly  
4. ✅ **Tasks** can be created and managed
5. ✅ **Real-time** interaction with your system

This integration transforms Claude from a text assistant into a powerful system administration and automation tool!

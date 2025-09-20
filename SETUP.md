# Quick Setup Guide 🚀

## 🔧 Fix "npm not recognized" Error

You're seeing this error because Node.js isn't installed yet. Let's fix this!

### 1. Install Node.js (Required)

**🎯 Quickest Method:**
1. **Go to:** [nodejs.org](https://nodejs.org/)
2. **Download:** The green **LTS** button (Currently Node.js 20.x)
3. **Install:** Run the `.msi` file
   - ✅ Accept all defaults
   - ✅ Make sure "Add to PATH" is checked
   - ✅ Complete installation
4. **Restart:** Close and reopen PowerShell

**Alternative Methods:**
```powershell
# Using Chocolatey (if installed)
choco install nodejs

# Using winget (Windows 10/11)
winget install OpenJS.NodeJS
```

### 2. Verify Node.js Installation

**After installing Node.js:**
1. **Close PowerShell completely** (this is important!)
2. **Reopen PowerShell**
3. **Test the installation:**

```powershell
node --version
npm --version
```

✅ **Success:** You should see version numbers like:
```
v20.9.0
10.1.0
```

❌ **Still getting "npm not recognized"?**
- Restart your computer
- Make sure you downloaded from nodejs.org (not just npm alone)
- Try running PowerShell as Administrator

### 3. Install Your MCP Server

### 3. Install Your MCP Server

Once Node.js is working, run these commands **one by one**:

```powershell
# Make sure you're in the right directory
cd "C:\Users\rajakg\OneDrive - Cisco\Desktop\Azure_MCP"

# Install all dependencies (this will take a minute)
npm install

# Build the TypeScript code
npm run build

# Test the server with MCP Inspector
npm run inspector
```

🎉 **Success:** You should see:
- `npm install` downloads packages
- `npm run build` compiles TypeScript
- `npm run inspector` opens a web interface at http://localhost:3000

### 4. Optional: Get Weather API Key

For weather features to work:
1. Go to [OpenWeatherMap](https://openweathermap.org/api)
2. Sign up for a free account
3. Get your API key
4. Copy `.env.example` to `.env` and add your key

### 5. Test the Server

```bash
# Option 1: Use the MCP Inspector (recommended for testing)
npm run inspector

# Option 2: Direct test
npm run test
```

## Quick Demo Commands

Once the server is running in MCP Inspector, try these:

### File Operations
```json
{
  "name": "list_directory",
  "arguments": {
    "directoryPath": ".",
    "recursive": false
  }
}
```

### System Information
```json
{
  "name": "get_system_info",
  "arguments": {
    "category": "all"
  }
}
```

### Task Management
```json
{
  "name": "create_task",
  "arguments": {
    "title": "Learn MCP",
    "description": "Explore Model Context Protocol capabilities",
    "priority": "high"
  }
}
```

### Weather (if API key is configured)
```json
{
  "name": "get_current_weather",
  "arguments": {
    "location": "New York"
  }
}
```

## LinkedIn Showcase Strategy

### What Makes This Project Impressive:

1. **Real-World Application**: Not just a "Hello World" - this is a production-ready MCP server
2. **Multiple Integrations**: Files, Weather, System Info, Tasks - shows versatility
3. **Proper Architecture**: TypeScript, error handling, validation with Zod
4. **Documentation**: Professional README with examples
5. **Extensible Design**: Easy to add new tools

### Key Points for Your Post:

- **"Built a comprehensive MCP server demonstrating AI-tool integration"**
- **"4 major tool categories with 20+ practical functions"**
- **"Production-ready TypeScript with proper error handling"**
- **"Shows how AI can interact with real system data"**
- **"Open source and extensible for custom use cases"**

### Demo Flow for Screenshots:

1. Show the project structure
2. Demonstrate MCP Inspector with a few tool calls
3. Show the results in a clean format
4. Highlight the code quality (TypeScript, validation)

## Troubleshooting

### Common Issues:

**"npm not recognized"**
- Restart terminal after Node.js installation
- Check PATH environment variable includes Node.js

**Build errors**
- Ensure all dependencies are installed: `npm install`
- Check Node.js version is 18+: `node --version`

**Weather API not working**
- Verify API key in `.env` file
- Check API key is valid on OpenWeatherMap

**Permission errors**
- Run terminal as administrator if needed
- Check file permissions for the project directory

## Next Steps

1. **Install Node.js** (most important step)
2. **Run `npm install` and `npm run build`**
3. **Test with `npm run inspector`**
4. **Take screenshots for LinkedIn**
5. **Customize the tools for your specific use cases**
6. **Share your experience on LinkedIn!**

---

This project demonstrates the power of MCP and positions you as someone who understands cutting-edge AI integration technologies. Perfect for your LinkedIn showcase! 🌟

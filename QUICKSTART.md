# Quick Start Guide

Get up and running with Copilot Autonomous Orchestrator in 5 minutes!

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Configure AI Evaluation (Optional but Recommended)

### Get OpenAI API Key

1. Go to [platform.openai.com](https://platform.openai.com/)
2. Sign in or create an account
3. Navigate to API Keys
4. Create new secret key
5. Copy the key

### Add API Key

Choose one method:

**Option A: VS Code Settings** (Recommended)
1. Open Settings (`Ctrl+,`)
2. Search for "autonomousCopilot"
3. Paste your API key in "Openai Api Key"

**Option B: Environment Variable**
```bash
# Windows (PowerShell)
$env:OPENAI_API_KEY = "sk-your-key-here"

# macOS/Linux
export OPENAI_API_KEY="sk-your-key-here"
```

## Step 3: Compile and Run

```bash
# Compile
npm run compile

# Run in development mode
# Press F5 in VS Code
```

## Step 4: Use the Extension

1. In the Extension Development Host window, open a project
2. Press `Ctrl+Shift+P` (or `Cmd+Shift+P` on macOS)
3. Type "Start Autonomous Copilot Task"
4. Enter your task, for example:
   ```
   Add a new function to calculate the factorial of a number
   ```
5. Click "Start Task"
6. Watch the autonomous iterations!

## Configuration Quick Reference

### Minimal Configuration (Rule-Based)
```json
{
  "autonomousCopilot.maxLoops": 5,
  "autonomousCopilot.evaluationThreshold": 70
}
```

### Recommended Configuration (AI-Based)
```json
{
  "autonomousCopilot.useAIEvaluation": true,
  "autonomousCopilot.openaiApiKey": "sk-your-key-here",
  "autonomousCopilot.openaiModel": "gpt-4o-mini",
  "autonomousCopilot.maxLoops": 5,
  "autonomousCopilot.evaluationThreshold": 70
}
```

### OpenAI-Compatible API (e.g., Groq, LocalAI)
```json
{
  "autonomousCopilot.useAIEvaluation": true,
  "autonomousCopilot.openaiApiKey": "your-key-here",
  "autonomousCopilot.openaiBaseUrl": "https://api.groq.com/openai/v1",
  "autonomousCopilot.openaiModel": "llama-3.1-70b-versatile",
  "autonomousCopilot.maxLoops": 5,
  "autonomousCopilot.evaluationThreshold": 70
}
```

## Example Tasks

Try these tasks to see the extension in action:

### Simple Tasks
```
Add error handling to the getUserById function
Create a utility function to format dates as YYYY-MM-DD
Add input validation to the login form
```

### Medium Complexity
```
Refactor the UserService class to use dependency injection
Add pagination support to the getUsers API endpoint
Implement a caching layer for database queries
```

### Complex Tasks
```
Add authentication middleware to all API routes
Refactor the payment processing module to handle multiple payment providers
Implement a retry mechanism with exponential backoff for failed API calls
```

## Troubleshooting

### "No Copilot model available"
- Ensure GitHub Copilot extension is installed
- Check you're signed in to GitHub Copilot
- Restart VS Code

### "OpenAI API key not configured"
- Add API key to settings or environment variable
- Verify the key is correct (starts with `sk-`)
- Restart VS Code after setting environment variable

### Low Scores / Failed Tasks
- Increase `maxLoops` (try 7-10)
- Lower `evaluationThreshold` (try 60-65)
- Be more specific in task description
- Try AI evaluation if using rule-based

### High OpenAI Costs
- Use `gpt-4o-mini` instead of `gpt-4o`
- Reduce `maxLoops` to 3-5
- Switch to rule-based evaluation
- Set higher threshold for faster passing

## Next Steps

- Read the full [README](./README.md)
- Explore [AI Evaluation Guide](./AI_EVALUATION_GUIDE.md) for custom prompts
- Check out example custom prompts for different needs
- Customize the evaluation criteria for your projects

## Tips for Best Results

✅ **Be Specific**: "Add error handling to validateUser function" > "Add error handling"  
✅ **Provide Context**: Mention file names, function names, or patterns  
✅ **Start Simple**: Try simple tasks first to understand the flow  
✅ **Monitor Iterations**: Watch the progress to understand evaluation logic  
✅ **Customize Prompts**: Tailor evaluation to your code quality standards

## Support

- 📖 [Full Documentation](./README.md)
- 🤖 [AI Evaluation Guide](./AI_EVALUATION_GUIDE.md)
- 🐛 Report issues on GitHub
- 💡 Feature requests welcome!

---

Happy autonomous coding! 🚀

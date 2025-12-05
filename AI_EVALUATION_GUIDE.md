# AI-Based Evaluation Setup Guide

## Overview

The extension now supports **AI-based evaluation** using OpenAI's API. This provides more intelligent and context-aware evaluation of code patches compared to the rule-based approach.

## Features

✨ **Intelligent Evaluation**: Uses GPT models to assess code quality, completeness, and correctness  
📝 **Custom Prompts**: Configure your own evaluation criteria  
🔄 **Automatic Fallback**: Falls back to rule-based evaluation if AI fails  
💰 **Cost Control**: Choose between different OpenAI models based on your budget

## Setup

### 1. Get OpenAI API Key

**Option A: Official OpenAI API**

1. Visit [OpenAI Platform](https://platform.openai.com/)
2. Sign up or log in to your account
3. Navigate to API Keys section
4. Create a new API key
5. Copy the key (you won't be able to see it again!)

**Option B: OpenAI-Compatible API** (e.g., Groq, LocalAI, LM Studio, Ollama)

If using an OpenAI-compatible API provider:
1. Get your API key from the provider
2. Note the base URL (e.g., `https://api.groq.com/openai/v1`, `http://localhost:1234/v1`)
3. Check which models are available

### 2. Configure the Extension

Open VS Code settings (`Ctrl+,` or `Cmd+,`) and search for "Autonomous Copilot":

#### Option A: Official OpenAI API

```json
{
  "autonomousCopilot.openaiApiKey": "sk-your-api-key-here"
}
```

#### Option B: OpenAI-Compatible API

```json
{
  "autonomousCopilot.openaiApiKey": "your-api-key-here",
  "autonomousCopilot.openaiBaseUrl": "https://api.groq.com/openai/v1"
}
```

**Popular OpenAI-Compatible APIs:**
- **Groq**: `https://api.groq.com/openai/v1`
- **LocalAI**: `http://localhost:8080/v1`
- **LM Studio**: `http://localhost:1234/v1`
- **Ollama** (with OpenAI compatibility): `http://localhost:11434/v1`
- **Together.ai**: `https://api.together.xyz/v1`
- **Anyscale**: `https://api.endpoints.anyscale.com/v1`

#### Option C: Use Environment Variabless

Set the `OPENAI_API_KEY` and optionally `OPENAI_BASE_URL` environment variables:

**Windows (PowerShell):**
```powershell
$env:OPENAI_API_KEY = "sk-your-api-key-here"
$env:OPENAI_BASE_URL = "https://api.groq.com/openai/v1"  # Optional for custom endpoints
```

**macOS/Linux:**
```bash
export OPENAI_API_KEY="sk-your-api-key-here"
export OPENAI_BASE_URL="https://api.groq.com/openai/v1"  # Optional for custom endpoints
```

### 3. Choose Evaluation Mode

```json
{
  "autonomousCopilot.useAIEvaluation": true  // or false for rule-based
}
```

### 4. Select OpenAI Model

```json
{
  "autonomousCopilot.openaiModel": "gpt-4o-mini"
}
```

**Available Models:**
- `gpt-4o-mini` (Default) - Fast, cost-effective, good quality
- `gpt-4o` - Most capable, higher cost
- `gpt-4-turbo` - Good balance of speed and capability
- `gpt-3.5-turbo` - Fastest, cheapest, lower quality

**Cost Comparison (as of Dec 2025):**
| Model | Input | Output | Best For |
|-------|--------|---------|----------|
| gpt-4o-mini | $0.15/1M | $0.60/1M | Most evaluations |
| gpt-4o | $2.50/1M | $10.00/1M | Complex projects |
| gpt-4-turbo | $10.00/1M | $30.00/1M | High accuracy needs |
| gpt-3.5-turbo | $0.50/1M | $1.50/1M | Simple tasks |

## Custom Evaluation Prompt

### Default Prompt

The extension uses this default evaluation criteria:

```
You are an expert code reviewer. Evaluate if the provided patch fully and correctly implements the given task.

Scoring criteria:
- Completeness: Does it fully implement the task? (0-30 points)
- Correctness: Is the code syntactically and logically correct? (0-40 points)
- Best practices: Does it follow coding best practices? (0-20 points)
- Safety: Are there any dangerous or destructive operations? (0-10 points)

Provide your response in this exact format:
Score: <number 0-100>
Reasoning: <brief explanation>
Errors: <comma-separated list or 'none'>
Warnings: <comma-separated list or 'none'>
```

### Customizing the Prompt

You can customize the evaluation criteria in settings:

```json
{
  "autonomousCopilot.evaluationPrompt": "Your custom prompt here..."
}
```

**Important:** Your custom prompt MUST instruct the AI to respond in this format:
```
Score: <0-100>
Reasoning: <explanation>
Errors: <list or 'none'>
Warnings: <list or 'none'>
```

### Example Custom Prompts

#### Security-Focused:
```
You are a security-focused code reviewer. Evaluate the patch for security vulnerabilities and safe coding practices.

Criteria:
- Security: No SQL injection, XSS, or other vulnerabilities (0-40 points)
- Input validation: Proper validation and sanitization (0-30 points)
- Authentication/Authorization: Correct security checks (0-20 points)
- Error handling: No information leakage (0-10 points)

Format:
Score: <0-100>
Reasoning: <explanation>
Errors: <list or 'none'>
Warnings: <list or 'none'>
```

#### Performance-Focused:
```
You are a performance optimization expert. Evaluate the patch for efficiency and scalability.

Criteria:
- Algorithm efficiency: Optimal time/space complexity (0-40 points)
- Resource usage: Minimal memory/CPU usage (0-30 points)
- Scalability: Works well with large datasets (0-20 points)
- Best practices: Proper indexing, caching, etc. (0-10 points)

Format:
Score: <0-100>
Reasoning: <explanation>
Errors: <list or 'none'>
Warnings: <list or 'none'>
```

#### Code Style-Focused:
```
You are a code style and maintainability expert. Evaluate the patch for clean code principles.

Criteria:
- Readability: Clear variable names, proper comments (0-30 points)
- Maintainability: Modular, testable code (0-30 points)
- Consistency: Follows project conventions (0-20 points)
- Documentation: Adequate inline and API docs (0-20 points)

Format:
Score: <0-100>
Reasoning: <explanation>
Errors: <list or 'none'>
Warnings: <list or 'none'>
```

## Complete Configuration Example

### Official OpenAI API
```json
{
  // API Configuration
  "autonomousCopilot.openaiApiKey": "sk-your-key-here",
  "autonomousCopilot.openaiModel": "gpt-4o-mini",
  "autonomousCopilot.useAIEvaluation": true,
  
  // Evaluation Settings
  "autonomousCopilot.evaluationThreshold": 70,
  "autonomousCopilot.maxLoops": 5,
  "autonomousCopilot.temperature": 0.4,
  
  // Custom Prompt (optional)
  "autonomousCopilot.evaluationPrompt": "Your custom evaluation prompt..."
}
```

### OpenAI-Compatible API (e.g., Groq, LocalAI)
```json
{
  // API Configuration
  "autonomousCopilot.openaiApiKey": "your-api-key-here",
  "autonomousCopilot.openaiBaseUrl": "https://api.groq.com/openai/v1",
  "autonomousCopilot.openaiModel": "llama-3.1-70b-versatile",  // Use provider's model name
  "autonomousCopilot.useAIEvaluation": true,
  
  // Evaluation Settings
  "autonomousCopilot.evaluationThreshold": 70,
  "autonomousCopilot.maxLoops": 5,
  "autonomousCopilot.temperature": 0.4
}
```

## How It Works

1. **Code Generation**: Copilot generates a patch
2. **AI Evaluation**: OpenAI analyzes the patch against your criteria
3. **Parsing**: Extension extracts score, reasoning, errors, and warnings
4. **Decision**: If score ≥ threshold, patch is accepted; otherwise, retry with feedback
5. **Fallback**: If AI evaluation fails, automatically uses rule-based evaluation

## Benefits of AI Evaluation

✅ **Context-Aware**: Understands the task semantically, not just syntactically  
✅ **Flexible**: Can evaluate any aspect of code quality  
✅ **Detailed Feedback**: Provides reasoning for scores  
✅ **Custom Criteria**: Tailor evaluation to your needs  
✅ **Language Agnostic**: Works with any programming language

## Troubleshooting

### "OpenAI API key not configured"
- Add API key to settings or environment variable
- Restart VS Code after setting environment variable

### "AI evaluation failed"
- Check your API key is valid
- Verify you have API credits remaining (for OpenAI)
- Check internet connection
- For custom APIs: Verify the base URL is correct and accessible
- Extension will automatically fall back to rule-based evaluation

### Connection Errors with Custom APIs
- Ensure the base URL is correct (include `/v1` if required)
- Check if the API endpoint is accessible (try `curl` or browser)
- Verify firewall/network settings for local APIs
- For local APIs (LocalAI, LM Studio, Ollama), ensure the service is running

### Unexpected Scores
- Review your custom prompt format
- Ensure it follows the required output format
- Try the default prompt first
- Check model selection (try gpt-4o for better quality)
- For custom APIs: Verify the model name is correct for that provider

### High Costs
- Use `gpt-4o-mini` instead of `gpt-4o`
- Reduce `maxLoops` setting
- Set higher `evaluationThreshold` to pass faster
- Switch to rule-based evaluation for simple tasks

## Cost Estimation

For a typical evaluation:
- Prompt: ~300 tokens (task + patch)
- Response: ~200 tokens
- **Total per evaluation**: ~500 tokens

**Example costs with `gpt-4o-mini`:**
- 1 evaluation: ~$0.0004
- 10 evaluations: ~$0.004
- 100 evaluations: ~$0.04
- 1,000 evaluations: ~$0.40

With 5 max loops, each task costs approximately **$0.002** on average.

## Best Practices

1. **Start with defaults**: Use default prompt and `gpt-4o-mini`
2. **Iterate on prompts**: Customize based on your needs
3. **Monitor costs**: Check OpenAI usage dashboard regularly
4. **Use selectively**: AI evaluation for complex tasks, rules for simple ones
5. **Test prompts**: Verify custom prompts work before production use
6. **Set limits**: Keep `maxLoops` reasonable (3-7 is usually enough)

## Security Notes

- **Never commit API keys** to version control
- Use environment variables for shared projects
- Rotate API keys periodically
- Set usage limits in OpenAI dashboard
- Review OpenAI's data usage policy

---

**Note**: AI evaluation requires an active internet connection and valid OpenAI API key. Evaluation quality depends on the model selected and prompt design.

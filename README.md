# Copilot Autonomous Orchestrator

A VS Code extension that acts like a mini autonomous AI engineer, using GitHub Copilot to iteratively improve code through autonomous evaluation loops.

## Features

- 🤖 **Autonomous Task Execution**: Give high-level tasks and let the extension handle the implementation
- 🔄 **Iterative Improvement**: Automatically evaluates and refines Copilot's output through multiple loops
- 🧠 **AI-Powered Evaluation**: Uses OpenAI GPT models for intelligent code review (optional, configurable)
- 📊 **Smart Evaluation**: Choose between AI-based or rule-based scoring systems
- 🎯 **Patch Management**: Safely applies unified diff patches to your workspace
- 📈 **Progress Tracking**: Real-time feedback on each iteration with scoring
- ✏️ **Custom Evaluation Prompts**: Define your own code quality criteria

## How It Works

1. **User Input**: You provide a high-level task description (e.g., "Add login API", "Refactor UserService")
2. **Initial Request**: Extension sends structured prompts to GitHub Copilot API
3. **Evaluation**: Choose between two evaluation modes:
   - **AI Evaluation** (Default): Uses OpenAI GPT models for intelligent, context-aware code review
     - Understands task semantics and intent
     - Provides detailed reasoning for scores
     - Customizable evaluation criteria
   - **Rule-Based Evaluation**: Fast, deterministic scoring using:
     - Valid unified diff format (30 points)
     - Syntax validity (40 points)
     - Task relevance (20 points)
     - Safety checks (10 points)
4. **Iteration**: If score is below threshold, generates follow-up prompts with feedback
5. **Application**: Once passing threshold is met, offers to apply changes to your workspace

### AI Evaluation Details

When enabled, AI evaluation uses OpenAI's models to assess:
- **Completeness**: Does it fully implement the task? (0-30 points)
- **Correctness**: Is the code syntactically and logically correct? (0-40 points)
- **Best Practices**: Does it follow coding standards? (0-20 points)
- **Safety**: Are there any dangerous operations? (0-10 points)

See [AI Evaluation Guide](./AI_EVALUATION_GUIDE.md) for detailed setup instructions.

## Requirements

- VS Code 1.85.0 or higher
- GitHub Copilot extension installed and authenticated
- (Optional) OpenAI API key for AI-based evaluation

## Installation

1. Clone this repository
2. Run `npm install`
3. Press `F5` to run the extension in development mode

## Usage

### Starting a Task

1. Open Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`)
2. Run command: **"Start Autonomous Copilot Task"**
3. In the webview panel:
   - Enter your task description
   - Set max iterations (1-10)
   - Optionally specify target folder
   - Click **"Start Task"**

### Example Tasks

```
Add a login API endpoint with username and password validation

Refactor the UserService class to use dependency injection

Fix the bug in the date parser that causes incorrect timezone handling

Add comprehensive error handling to all API calls in the PaymentService

Create a new component for displaying user profiles with avatar support
```

### Configuration

Configure the extension via VS Code settings:

```json
{
  // Core Settings
  "autonomousCopilot.maxLoops": 5,
  "autonomousCopilot.temperature": 0.4,
  "autonomousCopilot.evaluationThreshold": 70,
  
  // AI Evaluation Settings
  "autonomousCopilot.useAIEvaluation": true,
  "autonomousCopilot.openaiApiKey": "sk-your-api-key-here",
  "autonomousCopilot.openaiBaseUrl": "",  // Optional: for OpenAI-compatible APIs
  "autonomousCopilot.openaiModel": "gpt-4o-mini",
  "autonomousCopilot.evaluationPrompt": "Custom evaluation prompt (optional)"
}
```

**Settings Explanation:**

- **maxLoops**: Maximum number of improvement iterations (1-10)
- **temperature**: Copilot API temperature (0-1, lower = more focused)
- **evaluationThreshold**: Score threshold (0-100) for accepting output
- **useAIEvaluation**: Enable AI-based evaluation (requires OpenAI API key)
- **openaiApiKey**: Your OpenAI API key (or use `OPENAI_API_KEY` env variable)
- **openaiBaseUrl**: Base URL for OpenAI-compatible APIs (optional, or use `OPENAI_BASE_URL` env variable)
- **openaiModel**: OpenAI model to use (`gpt-4o-mini`, `gpt-4o`, `gpt-4-turbo`, `gpt-3.5-turbo`)
- **evaluationPrompt**: Custom evaluation criteria (see [AI Evaluation Guide](./AI_EVALUATION_GUIDE.md))

### Setting Up AI Evaluation

For detailed instructions on configuring AI evaluation, custom prompts, and cost optimization, see the [AI Evaluation Guide](./AI_EVALUATION_GUIDE.md).

#### Using OpenAI-Compatible APIs

The extension supports any OpenAI-compatible API, including:

- **Groq** - Ultra-fast inference with Llama models
- **LocalAI** - Run models locally on your machine
- **LM Studio** - Local model management and inference
- **Ollama** - Easy local model deployment
- **Together.ai** - Cloud-hosted open models
- **Anyscale** - Scalable model serving

Simply configure the `openaiBaseUrl` setting with your provider's endpoint.

### Setting Up AI Evaluation

For detailed instructions on configuring AI evaluation, custom prompts, and cost optimization, see the [AI Evaluation Guide](./AI_EVALUATION_GUIDE.md).

## Commands

- `autonomousCopilot.start` - Start a new autonomous task
- `autonomousCopilot.stop` - Stop the current task
- `autonomousCopilot.applyPatch` - Manually apply a unified diff patch

## Architecture

### Core Components

- **extension.ts**: Main extension entry point and command handlers
- **copilotClient.ts**: GitHub Copilot API integration
- **autoLoop.ts**: Autonomous loop engine with iteration logic
- **evaluator.ts**: Response evaluation and scoring system
- **patch.ts**: Unified diff parser and patch application
- **webview/**: User interface panel

### Evaluation System

The evaluator scores responses on a 0-100 scale:

| Criteria | Points | Description |
|----------|--------|-------------|
| Diff Format | 30 | Valid unified diff structure |
| Syntax Validity | 40 | Proper patch syntax and file paths |
| Task Relevance | 20 | Keywords and context matching |
| Safety | 10 | No destructive operations |

### Prompt Engineering

The extension uses carefully structured prompts:

**System Prompt**: Instructs Copilot to return only unified diff patches without explanations

**Initial Prompt**: Provides task description and workspace context

**Follow-up Prompt**: Includes previous response, evaluation feedback, and specific improvement requests

## Development

### Building

```bash
npm install
npm run compile
```

### Testing

```bash
npm run test
```

### Debugging

1. Open the project in VS Code
2. Press `F5` to launch Extension Development Host
3. Set breakpoints in TypeScript files
4. Test the extension in the new window

## Limitations

- Requires GitHub Copilot subscription
- Works best with well-structured codebases
- Evaluation is heuristic-based (not perfect)
- Limited to unified diff patch format
- Maximum 10 iterations per task

## Future Enhancements

- [ ] Multi-file refactoring support
- [ ] Git integration with auto-commits
- [ ] Test generation and validation
- [ ] Support for other LLMs (OpenAI, Claude)
- [ ] Repository-wide context embedding
- [ ] Custom evaluation criteria
- [ ] Task history and replay
- [ ] Collaborative task sharing

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes with tests
4. Submit a pull request

## License

MIT License - see LICENSE file for details

## Acknowledgments

Built based on the autonomous AI engineering concepts and designed to leverage GitHub Copilot's capabilities for iterative code improvement.

## Support

For issues, feature requests, or questions:
- Open an issue on GitHub
- Check existing issues for solutions
- Review the documentation

---

**Note**: This extension is in active development. Features and APIs may change.

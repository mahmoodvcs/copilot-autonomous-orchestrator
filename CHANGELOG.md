# Copilot Autonomous Orchestrator - Change Log

## [0.0.1] - Initial Release

### Added
- Core autonomous loop engine for iterative code improvement
- GitHub Copilot API integration
- **AI-powered evaluation system using OpenAI GPT models**
- **Customizable evaluation prompts for tailored code review**
- Rule-based evaluation system (fallback or alternative to AI)
- Response evaluation with multi-criteria scoring
- Unified diff patch parser and applier
- Interactive webview UI panel
- Task progress tracking and status updates
- Configurable max loops and evaluation threshold
- Safety checks for destructive operations
- Workspace context gathering
- Three main commands: start, stop, and applyPatch
- **Support for multiple OpenAI models (gpt-4o, gpt-4o-mini, gpt-4-turbo, gpt-3.5-turbo)**

### Features
- Autonomous iteration with up to 10 loops
- **AI-based evaluation with detailed reasoning and feedback**
- **Automatic fallback to rule-based evaluation if AI fails**
- Smart evaluation (0-100 scoring)
- Real-time progress feedback with AI reasoning display
- Patch preview and confirmation
- Error handling and recovery
- Follow-up prompt generation based on evaluation feedback
- **Custom evaluation criteria via configurable prompts**
- Environment variable support for API keys

### Documentation
- Comprehensive README with setup instructions
- **AI Evaluation Guide with detailed configuration and examples**
- Example configuration file
- Custom prompt examples for different focus areas (security, performance, style)

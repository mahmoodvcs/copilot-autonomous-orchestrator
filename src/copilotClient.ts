import * as vscode from 'vscode';

export interface CopilotMessage {
    role: 'system' | 'user' | 'assistant';
    content: string;
}

export interface CopilotResponse {
    content: string;
    choices?: Array<{
        message: {
            content: string;
        };
    }>;
}

export class CopilotClient {
    private conversationHistory: CopilotMessage[] = [];
    private temperature: number;

    constructor() {
        const config = vscode.workspace.getConfiguration('autonomousCopilot');
        this.temperature = config.get<number>('temperature', 0.4);
    }

    /**
     * Send a chat completion request to GitHub Copilot
     */
    async sendChatPrompt(messages: CopilotMessage[]): Promise<string> {
        try {
            // Use VS Code's GitHub Copilot API
            // Note: This uses the copilot chat participant API
            const response = await this.callCopilotAPI(messages);
            return response;
        } catch (error: any) {
            console.error('Copilot API error:', error);
            throw new Error(`Copilot API failed: ${error.message}`);
        }
    }

    /**
     * Send a file-aware prompt with code context
     */
    async sendFileAwarePrompt(codeContext: string, task: string): Promise<string> {
        const messages: CopilotMessage[] = [
            {
                role: 'system',
                content: this.getSystemPrompt()
            },
            {
                role: 'user',
                content: `Code Context:\n\`\`\`\n${codeContext}\n\`\`\`\n\nTask: ${task}\n\nProvide a unified diff patch to implement this task.`
            }
        ];

        return this.sendChatPrompt(messages);
    }

    /**
     * Build initial prompt for a task
     */
    buildInitialPrompt(task: string, workspaceContext?: string): CopilotMessage[] {
        const messages: CopilotMessage[] = [
            {
                role: 'system',
                content: this.getSystemPrompt()
            }
        ];

        let userContent = `The user wants to perform this task: ${task}\n\n`;
        
        if (workspaceContext) {
            userContent += `Workspace context:\n${workspaceContext}\n\n`;
        }

        userContent += 'Provide a unified diff patch that updates the repository to implement this task.';

        messages.push({
            role: 'user',
            content: userContent
        });

        return messages;
    }

    /**
     * Build follow-up prompt after evaluation failure
     */
    buildFollowupPrompt(
        previousResponse: string,
        evaluationResult: any,
        originalTask: string
    ): CopilotMessage[] {
        const messages: CopilotMessage[] = [
            {
                role: 'system',
                content: this.getSystemPrompt()
            },
            {
                role: 'user',
                content: `Original task: ${originalTask}`
            },
            {
                role: 'assistant',
                content: previousResponse
            },
            {
                role: 'user',
                content: this.buildEvaluationFeedback(evaluationResult)
            }
        ];

        return messages;
    }

    /**
     * Build evaluation feedback message
     */
    private buildEvaluationFeedback(evaluationResult: any): string {
        let feedback = 'Your previous output had the following issues:\n\n';

        if (evaluationResult.errors && evaluationResult.errors.length > 0) {
            feedback += 'Errors:\n';
            evaluationResult.errors.forEach((error: string) => {
                feedback += `- ${error}\n`;
            });
            feedback += '\n';
        }

        if (evaluationResult.warnings && evaluationResult.warnings.length > 0) {
            feedback += 'Warnings:\n';
            evaluationResult.warnings.forEach((warning: string) => {
                feedback += `- ${warning}\n`;
            });
            feedback += '\n';
        }

        feedback += `Score: ${evaluationResult.score}/100\n\n`;
        feedback += 'Please fix these issues and regenerate the patch. Focus on:\n';
        feedback += '- Providing valid unified diff format\n';
        feedback += '- Ensuring all file paths are correct\n';
        feedback += '- Making sure the changes fully implement the task\n';

        return feedback;
    }

    /**
     * Get the system prompt for Copilot
     */
    private getSystemPrompt(): string {
        return `You are an AI software engineer integrated with VS Code.
Your task is to generate code changes in unified diff patch format.

CRITICAL RULES:
1. ALWAYS return output in unified diff format:
   --- a/path/to/file.ext
   +++ b/path/to/file.ext
   @@ -line,count +line,count @@
    context line
   -removed line
   +added line

2. Do NOT include explanations before or after the patch
3. Do NOT write comments explaining the changes
4. Use relative paths from the workspace root
5. Include enough context lines (at least 3) for accurate patching
6. If creating a new file, use /dev/null as the source
7. Format must be parseable by standard patch utilities

Example:
--- a/src/example.ts
+++ b/src/example.ts
@@ -10,6 +10,9 @@
 function example() {
     const x = 1;
+    const y = 2;
+    const z = x + y;
+    console.log(z);
     return x;
 }
`;
    }

    /**
     * Call Copilot API using VS Code's language model API
     */
    private async callCopilotAPI(messages: CopilotMessage[]): Promise<string> {
        try {
            // Try to use VS Code's language model API (available in newer versions)
            const models = await vscode.lm.selectChatModels({
                vendor: 'copilot',
                family: 'gpt-4'
            });

            if (models.length === 0) {
                throw new Error('No Copilot model available. Please ensure GitHub Copilot is installed and authenticated.');
            }

            const model = models[0];
            
            // Convert messages to VS Code format
            const chatMessages = messages.map(msg => 
                new vscode.LanguageModelChatMessage(
                    msg.role === 'user' ? vscode.LanguageModelChatMessageRole.User : vscode.LanguageModelChatMessageRole.Assistant,
                    msg.content
                )
            );

            const chatRequest = await model.sendRequest(chatMessages, {}, new vscode.CancellationTokenSource().token);
            
            let response = '';
            for await (const fragment of chatRequest.text) {
                response += fragment;
            }

            return response;

        } catch (error: any) {
            // Fallback error message
            console.error('Error calling Copilot API:', error);
            throw new Error(`Failed to communicate with Copilot: ${error.message}`);
        }
    }

    /**
     * Reset conversation history
     */
    reset(): void {
        this.conversationHistory = [];
    }
}

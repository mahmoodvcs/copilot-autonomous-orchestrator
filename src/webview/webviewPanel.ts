import * as vscode from 'vscode';

export class WebviewPanel {
    private panel: vscode.WebviewPanel;
    private disposables: vscode.Disposable[] = [];
    private messageHandler?: (message: any) => void;

    constructor(private context: vscode.ExtensionContext) {
        this.panel = vscode.window.createWebviewPanel(
            'autonomousCopilot',
            'Autonomous Copilot',
            vscode.ViewColumn.Two,
            {
                enableScripts: true,
                retainContextWhenHidden: true
            }
        );

        this.panel.webview.html = this.getHtmlContent();

        this.panel.webview.onDidReceiveMessage(
            message => {
                if (this.messageHandler) {
                    this.messageHandler(message);
                }
            },
            null,
            this.disposables
        );

        this.panel.onDidDispose(() => this.dispose(), null, this.disposables);
    }

    /**
     * Register message handler
     */
    onDidReceiveMessage(handler: (message: any) => void): void {
        this.messageHandler = handler;
    }

    /**
     * Post message to webview
     */
    postMessage(message: any): void {
        this.panel.webview.postMessage(message);
    }

    /**
     * Reveal the panel
     */
    reveal(): void {
        this.panel.reveal();
    }

    /**
     * Register dispose callback
     */
    onDidDispose(callback: () => void): void {
        this.panel.onDidDispose(callback, null, this.disposables);
    }

    /**
     * Dispose the panel
     */
    dispose(): void {
        this.panel.dispose();
        while (this.disposables.length) {
            const disposable = this.disposables.pop();
            if (disposable) {
                disposable.dispose();
            }
        }
    }

    /**
     * Generate HTML content for the webview
     */
    private getHtmlContent(): string {
        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Autonomous Copilot</title>
    <style>
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }

        body {
            font-family: var(--vscode-font-family);
            color: var(--vscode-foreground);
            background-color: var(--vscode-editor-background);
            padding: 20px;
            line-height: 1.6;
        }

        h1 {
            font-size: 24px;
            margin-bottom: 20px;
            color: var(--vscode-foreground);
        }

        .container {
            max-width: 900px;
            margin: 0 auto;
        }

        .input-section {
            background: var(--vscode-input-background);
            padding: 20px;
            border-radius: 6px;
            margin-bottom: 20px;
            border: 1px solid var(--vscode-input-border);
        }

        label {
            display: block;
            margin-bottom: 8px;
            font-weight: 600;
            color: var(--vscode-foreground);
        }

        textarea {
            width: 100%;
            padding: 10px;
            background: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border: 1px solid var(--vscode-input-border);
            border-radius: 4px;
            font-family: var(--vscode-font-family);
            font-size: 14px;
            resize: vertical;
            min-height: 100px;
        }

        textarea:focus {
            outline: 1px solid var(--vscode-focusBorder);
        }

        .options {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 15px;
            margin-top: 15px;
        }

        .option-group {
            display: flex;
            flex-direction: column;
        }

        input[type="number"],
        input[type="text"] {
            padding: 8px;
            background: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border: 1px solid var(--vscode-input-border);
            border-radius: 4px;
            font-family: var(--vscode-font-family);
            font-size: 14px;
        }

        input:focus {
            outline: 1px solid var(--vscode-focusBorder);
        }

        .button-group {
            display: flex;
            gap: 10px;
            margin-top: 15px;
        }

        button {
            padding: 10px 20px;
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 14px;
            font-weight: 600;
        }

        button:hover {
            background: var(--vscode-button-hoverBackground);
        }

        button:disabled {
            opacity: 0.5;
            cursor: not-allowed;
        }

        button.secondary {
            background: var(--vscode-button-secondaryBackground);
            color: var(--vscode-button-secondaryForeground);
        }

        button.secondary:hover {
            background: var(--vscode-button-secondaryHoverBackground);
        }

        .output-section {
            background: var(--vscode-editor-background);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 6px;
            padding: 20px;
            margin-top: 20px;
        }

        .progress {
            margin-bottom: 15px;
        }

        .progress-bar {
            width: 100%;
            height: 4px;
            background: var(--vscode-progressBar-background);
            border-radius: 2px;
            margin-top: 10px;
            overflow: hidden;
        }

        .progress-fill {
            height: 100%;
            background: var(--vscode-progressBar-background);
            transition: width 0.3s ease;
        }

        .status {
            font-size: 14px;
            margin: 10px 0;
            padding: 10px;
            border-radius: 4px;
            background: var(--vscode-textBlockQuote-background);
            border-left: 4px solid var(--vscode-textLink-foreground);
        }

        .message {
            margin: 10px 0;
            padding: 15px;
            border-radius: 4px;
            font-size: 14px;
        }

        .message.info {
            background: var(--vscode-inputValidation-infoBackground);
            border: 1px solid var(--vscode-inputValidation-infoBorder);
        }

        .message.success {
            background: #1a3d1a;
            border: 1px solid #2ea043;
            color: #7ee787;
        }

        .message.error {
            background: var(--vscode-inputValidation-errorBackground);
            border: 1px solid var(--vscode-inputValidation-errorBorder);
        }

        .response-box {
            background: var(--vscode-textCodeBlock-background);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 4px;
            padding: 15px;
            margin: 10px 0;
            font-family: var(--vscode-editor-font-family);
            font-size: 13px;
            overflow-x: auto;
            white-space: pre-wrap;
            word-wrap: break-word;
        }

        .iteration-header {
            font-weight: 600;
            color: var(--vscode-textLink-foreground);
            margin-top: 15px;
            margin-bottom: 10px;
        }

        .score {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 12px;
            font-weight: 600;
            font-size: 13px;
        }

        .score.high {
            background: #1a3d1a;
            color: #7ee787;
        }

        .score.medium {
            background: #3d2a1a;
            color: #f0c674;
        }

        .score.low {
            background: #3d1a1a;
            color: #f97583;
        }

        .hidden {
            display: none;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🤖 Autonomous Copilot Task</h1>
        
        <div class="input-section">
            <label for="taskInput">Task Description</label>
            <textarea id="taskInput" placeholder="Describe what you want Copilot to implement...

Examples:
- Add a login API endpoint
- Refactor the UserService to use dependency injection
- Fix the bug in the date parser
- Add error handling to all API calls"></textarea>
            
            <div class="options">
                <div class="option-group">
                    <label for="maxLoops">Max Iterations</label>
                    <input type="number" id="maxLoops" min="1" max="10" value="5">
                </div>
                <div class="option-group">
                    <label for="targetFolder">Target Folder (optional)</label>
                    <input type="text" id="targetFolder" placeholder="e.g., src/components">
                </div>
            </div>
            
            <div class="button-group">
                <button id="startBtn">Start Task</button>
                <button id="stopBtn" class="secondary" disabled>Stop</button>
            </div>
        </div>
        
        <div id="outputSection" class="output-section hidden">
            <h2>Task Progress</h2>
            <div id="output"></div>
        </div>
    </div>

    <script>
        const vscode = acquireVsCodeApi();
        
        const taskInput = document.getElementById('taskInput');
        const maxLoopsInput = document.getElementById('maxLoops');
        const targetFolderInput = document.getElementById('targetFolder');
        const startBtn = document.getElementById('startBtn');
        const stopBtn = document.getElementById('stopBtn');
        const outputSection = document.getElementById('outputSection');
        const output = document.getElementById('output');
        
        let isRunning = false;
        
        startBtn.addEventListener('click', () => {
            const task = taskInput.value.trim();
            if (!task) {
                alert('Please enter a task description');
                return;
            }
            
            vscode.postMessage({
                command: 'startTask',
                task: task,
                maxLoops: parseInt(maxLoopsInput.value),
                targetFolder: targetFolderInput.value.trim() || undefined
            });
            
            isRunning = true;
            startBtn.disabled = true;
            stopBtn.disabled = false;
            outputSection.classList.remove('hidden');
            output.innerHTML = '';
        });
        
        stopBtn.addEventListener('click', () => {
            vscode.postMessage({ command: 'stopTask' });
            isRunning = false;
            startBtn.disabled = false;
            stopBtn.disabled = true;
        });
        
        window.addEventListener('message', event => {
            const message = event.data;
            
            switch (message.type) {
                case 'status':
                    addStatus(message.message);
                    break;
                    
                case 'progress':
                    handleProgress(message.data);
                    break;
                    
                case 'complete':
                    handleComplete(message.data);
                    break;
                    
                case 'error':
                    handleError(message.message);
                    break;
            }
        });
        
        function addStatus(text) {
            const div = document.createElement('div');
            div.className = 'status';
            div.textContent = text;
            output.appendChild(div);
            scrollToBottom();
        }
        
        function handleProgress(data) {
            const scoreClass = data.currentScore >= 70 ? 'high' : 
                              data.currentScore >= 50 ? 'medium' : 'low';
            
            const div = document.createElement('div');
            div.innerHTML = \`
                <div class="iteration-header">
                    Iteration \${data.iteration}/\${data.maxIterations}
                </div>
                <div class="status">
                    \${data.status}
                    \${data.currentScore > 0 ? \`<span class="score \${scoreClass}">\${data.currentScore}/100</span>\` : ''}
                </div>
            \`;
            
            if (data.evaluation) {
                const evalDiv = document.createElement('div');
                evalDiv.innerHTML = \`
                    <div style="margin: 10px 0; font-size: 13px;">
                        <strong>Evaluation:</strong><br>
                        \${data.evaluation.reasoning ? \`<div style="margin: 5px 0; color: var(--vscode-descriptionForeground);">\${data.evaluation.reasoning}</div>\` : ''}
                        \${data.evaluation.errors.length > 0 ? 
                            \`<span style="color: #f97583;">❌ Errors: \${data.evaluation.errors.join(', ')}</span><br>\` : ''}
                        \${data.evaluation.warnings.length > 0 ? 
                            \`<span style="color: #f0c674;">⚠️ Warnings: \${data.evaluation.warnings.join(', ')}</span>\` : ''}
                    </div>
                \`;
                div.appendChild(evalDiv);
            }
            
            output.appendChild(div);
            scrollToBottom();
        }
        
        function handleComplete(data) {
            isRunning = false;
            startBtn.disabled = false;
            stopBtn.disabled = true;
            
            const div = document.createElement('div');
            div.className = data.success ? 'message success' : 'message error';
            
            if (data.success) {
                div.innerHTML = \`
                    <strong>✅ Task Completed Successfully!</strong><br>
                    Final Score: <span class="score high">\${data.finalScore}/100</span><br>
                    Iterations: \${data.iterations}<br>
                    Patch Applied: \${data.appliedPatch ? 'Yes' : 'No'}
                \`;
            } else {
                div.innerHTML = \`
                    <strong>❌ Task Failed</strong><br>
                    \${data.error || 'Unknown error'}<br>
                    Best Score: \${data.finalScore}/100<br>
                    Iterations: \${data.iterations}
                \`;
            }
            
            output.appendChild(div);
            scrollToBottom();
        }
        
        function handleError(message) {
            isRunning = false;
            startBtn.disabled = false;
            stopBtn.disabled = true;
            
            const div = document.createElement('div');
            div.className = 'message error';
            div.innerHTML = \`<strong>Error:</strong> \${message}\`;
            output.appendChild(div);
            scrollToBottom();
        }
        
        function scrollToBottom() {
            output.scrollTop = output.scrollHeight;
        }
    </script>
</body>
</html>`;
    }
}

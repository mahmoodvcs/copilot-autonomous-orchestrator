import * as vscode from 'vscode';
import { WebviewPanel } from './webview/webviewPanel';
import { AutoLoopEngine } from './autoLoop';
import { CopilotClient } from './copilotClient';

let currentPanel: WebviewPanel | undefined;
let autoLoopEngine: AutoLoopEngine | undefined;

export function activate(context: vscode.ExtensionContext) {
    console.log('Autonomous Copilot extension is now active!');

    // Initialize Copilot client
    const copilotClient = new CopilotClient();

    // Register start command
    const startCommand = vscode.commands.registerCommand('autonomousCopilot.start', async () => {
        if (currentPanel) {
            currentPanel.reveal();
            return;
        }

        // Create webview panel
        currentPanel = new WebviewPanel(context);
        
        currentPanel.onDidDispose(() => {
            currentPanel = undefined;
            if (autoLoopEngine) {
                autoLoopEngine.stop();
                autoLoopEngine = undefined;
            }
        });

        // Handle messages from webview
        currentPanel.onDidReceiveMessage(async (message) => {
            switch (message.command) {
                case 'startTask':
                    await handleStartTask(message, copilotClient, context);
                    break;
                case 'stopTask':
                    if (autoLoopEngine) {
                        autoLoopEngine.stop();
                        currentPanel?.postMessage({
                            type: 'status',
                            message: 'Task stopped by user'
                        });
                    }
                    break;
            }
        });
    });

    // Register stop command
    const stopCommand = vscode.commands.registerCommand('autonomousCopilot.stop', () => {
        if (autoLoopEngine) {
            autoLoopEngine.stop();
            vscode.window.showInformationMessage('Autonomous Copilot stopped');
        }
    });

    // Register apply patch command
    const applyPatchCommand = vscode.commands.registerCommand('autonomousCopilot.applyPatch', async () => {
        const patchText = await vscode.window.showInputBox({
            prompt: 'Paste unified diff patch',
            placeHolder: '--- a/file.ts\n+++ b/file.ts\n...',
            ignoreFocusOut: true
        });

        if (patchText) {
            const { applyPatch } = await import('./patch');
            try {
                await applyPatch(patchText);
                vscode.window.showInformationMessage('Patch applied successfully');
            } catch (error) {
                vscode.window.showErrorMessage(`Failed to apply patch: ${error}`);
            }
        }
    });

    context.subscriptions.push(startCommand, stopCommand, applyPatchCommand);
}

async function handleStartTask(
    message: any,
    copilotClient: CopilotClient,
    context: vscode.ExtensionContext
) {
    const { task, maxLoops, targetFolder } = message;

    if (!task) {
        vscode.window.showErrorMessage('Task description is required');
        return;
    }

    // Get configuration
    const config = vscode.workspace.getConfiguration('autonomousCopilot');
    const threshold = config.get<number>('evaluationThreshold', 70);
    const loops = maxLoops || config.get<number>('maxLoops', 5);

    // Create auto loop engine
    autoLoopEngine = new AutoLoopEngine(copilotClient, {
        maxLoops: loops,
        evaluationThreshold: threshold,
        targetFolder: targetFolder
    });

    // Set up progress callbacks
    autoLoopEngine.onProgress((progress) => {
        currentPanel?.postMessage({
            type: 'progress',
            data: progress
        });
    });

    autoLoopEngine.onComplete((result) => {
        currentPanel?.postMessage({
            type: 'complete',
            data: result
        });
    });

    autoLoopEngine.onError((error) => {
        currentPanel?.postMessage({
            type: 'error',
            message: error.message
        });
    });

    // Start the autonomous loop
    try {
        currentPanel?.postMessage({
            type: 'status',
            message: 'Starting autonomous task...'
        });

        await autoLoopEngine.start(task);
    } catch (error: any) {
        vscode.window.showErrorMessage(`Task failed: ${error.message}`);
    }
}

export function deactivate() {
    if (autoLoopEngine) {
        autoLoopEngine.stop();
    }
}

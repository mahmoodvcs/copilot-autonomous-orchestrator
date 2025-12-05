import * as vscode from 'vscode';
import { CopilotClient, CopilotMessage } from './copilotClient';
import { Evaluator, EvaluationResult } from './evaluator';
import { applyPatch, validatePatch } from './patch';

export interface AutoLoopOptions {
    maxLoops: number;
    evaluationThreshold: number;
    targetFolder?: string;
}

export interface LoopProgress {
    iteration: number;
    maxIterations: number;
    currentScore: number;
    status: string;
    response?: string;
    evaluation?: EvaluationResult;
}

export interface LoopResult {
    success: boolean;
    finalScore: number;
    iterations: number;
    finalResponse: string;
    appliedPatch: boolean;
    error?: string;
}

type ProgressCallback = (progress: LoopProgress) => void;
type CompleteCallback = (result: LoopResult) => void;
type ErrorCallback = (error: Error) => void;

export class AutoLoopEngine {
    private copilotClient: CopilotClient;
    private evaluator: Evaluator;
    private options: AutoLoopOptions;
    private stopped: boolean = false;
    
    private progressCallback?: ProgressCallback;
    private completeCallback?: CompleteCallback;
    private errorCallback?: ErrorCallback;

    constructor(copilotClient: CopilotClient, options: AutoLoopOptions) {
        this.copilotClient = copilotClient;
        this.evaluator = new Evaluator(options.evaluationThreshold);
        this.options = options;
    }

    /**
     * Register progress callback
     */
    onProgress(callback: ProgressCallback): void {
        this.progressCallback = callback;
    }

    /**
     * Register completion callback
     */
    onComplete(callback: CompleteCallback): void {
        this.completeCallback = callback;
    }

    /**
     * Register error callback
     */
    onError(callback: ErrorCallback): void {
        this.errorCallback = callback;
    }

    /**
     * Stop the autonomous loop
     */
    stop(): void {
        this.stopped = true;
    }

    /**
     * Start autonomous loop for a task
     */
    async start(task: string): Promise<LoopResult> {
        this.stopped = false;
        
        let currentPrompt: CopilotMessage[];
        let response = '';
        let evaluation: EvaluationResult | undefined;
        let bestScore = 0;
        let bestResponse = '';
        
        try {
            // Get workspace context
            const workspaceContext = await this.getWorkspaceContext();
            
            // Build initial prompt
            currentPrompt = this.copilotClient.buildInitialPrompt(task, workspaceContext);
            
            // Main autonomous loop
            for (let i = 0; i < this.options.maxLoops; i++) {
                if (this.stopped) {
                    throw new Error('Task stopped by user');
                }
                
                // Send prompt to Copilot
                this.emitProgress({
                    iteration: i + 1,
                    maxIterations: this.options.maxLoops,
                    currentScore: bestScore,
                    status: `Iteration ${i + 1}: Requesting code from Copilot...`
                });
                
                response = await this.copilotClient.sendChatPrompt(currentPrompt);
                
                // Evaluate response
                this.emitProgress({
                    iteration: i + 1,
                    maxIterations: this.options.maxLoops,
                    currentScore: bestScore,
                    status: `Iteration ${i + 1}: Evaluating response...`,
                    response
                });
                
                evaluation = await this.evaluator.evaluate(response, task);
                
                // Update best result
                if (evaluation.score > bestScore) {
                    bestScore = evaluation.score;
                    bestResponse = response;
                }
                
                this.emitProgress({
                    iteration: i + 1,
                    maxIterations: this.options.maxLoops,
                    currentScore: evaluation.score,
                    status: `Iteration ${i + 1}: Score ${evaluation.score}/100`,
                    response,
                    evaluation
                });
                
                // Check if passed
                if (evaluation.passed) {
                    this.emitProgress({
                        iteration: i + 1,
                        maxIterations: this.options.maxLoops,
                        currentScore: evaluation.score,
                        status: `✓ Task completed successfully! Score: ${evaluation.score}/100`
                    });
                    
                    // Apply patch
                    const applied = await this.tryApplyPatch(response);
                    
                    const result: LoopResult = {
                        success: true,
                        finalScore: evaluation.score,
                        iterations: i + 1,
                        finalResponse: response,
                        appliedPatch: applied
                    };
                    
                    this.emitComplete(result);
                    return result;
                }
                
                // Build follow-up prompt
                if (i < this.options.maxLoops - 1) {
                    this.emitProgress({
                        iteration: i + 1,
                        maxIterations: this.options.maxLoops,
                        currentScore: evaluation.score,
                        status: `Iteration ${i + 1}: Building follow-up prompt...`
                    });
                    
                    currentPrompt = this.copilotClient.buildFollowupPrompt(
                        response,
                        evaluation,
                        task
                    );
                }
            }
            
            // Max loops reached without passing
            const result: LoopResult = {
                success: false,
                finalScore: bestScore,
                iterations: this.options.maxLoops,
                finalResponse: bestResponse,
                appliedPatch: false,
                error: `Failed to achieve passing score after ${this.options.maxLoops} iterations. Best score: ${bestScore}/${this.options.evaluationThreshold}`
            };
            
            this.emitComplete(result);
            return result;
            
        } catch (error: any) {
            const result: LoopResult = {
                success: false,
                finalScore: bestScore,
                iterations: 0,
                finalResponse: bestResponse,
                appliedPatch: false,
                error: error.message
            };
            
            this.emitError(error);
            this.emitComplete(result);
            
            return result;
        }
    }

    /**
     * Get workspace context for the task
     */
    private async getWorkspaceContext(): Promise<string> {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            return 'No workspace folder open';
        }
        
        const rootPath = workspaceFolders[0].uri.fsPath;
        let context = `Workspace: ${rootPath}\n\n`;
        
        // Get open files
        const openEditors = vscode.window.visibleTextEditors;
        if (openEditors.length > 0) {
            context += 'Currently open files:\n';
            for (const editor of openEditors) {
                const relativePath = vscode.workspace.asRelativePath(editor.document.uri);
                context += `- ${relativePath}\n`;
            }
            context += '\n';
        }
        
        // Get workspace structure (limited)
        try {
            const files = await vscode.workspace.findFiles(
                '**/*.{ts,js,tsx,jsx,py,java,go,rs,cs}',
                '**/node_modules/**',
                50 // Limit to 50 files
            );
            
            if (files.length > 0) {
                context += 'Project files (sample):\n';
                for (const file of files.slice(0, 20)) {
                    const relativePath = vscode.workspace.asRelativePath(file);
                    context += `- ${relativePath}\n`;
                }
                if (files.length > 20) {
                    context += `... and ${files.length - 20} more files\n`;
                }
            }
        } catch (error) {
            console.error('Error getting workspace files:', error);
        }
        
        return context;
    }

    /**
     * Try to apply a patch
     */
    private async tryApplyPatch(patchText: string): Promise<boolean> {
        try {
            // Validate patch first
            const validation = validatePatch(patchText);
            
            if (!validation.valid) {
                vscode.window.showWarningMessage(
                    `Patch validation warnings: ${validation.errors.join(', ')}`
                );
            }
            
            // Ask user for confirmation
            const choice = await vscode.window.showInformationMessage(
                'Apply the generated patch to your workspace?',
                { modal: true },
                'Apply',
                'Review',
                'Skip'
            );
            
            if (choice === 'Apply') {
                await applyPatch(patchText);
                return true;
            } else if (choice === 'Review') {
                // Open patch in a new document for review
                const doc = await vscode.workspace.openTextDocument({
                    content: patchText,
                    language: 'diff'
                });
                await vscode.window.showTextDocument(doc);
                return false;
            }
            
            return false;
            
        } catch (error: any) {
            vscode.window.showErrorMessage(`Failed to apply patch: ${error.message}`);
            return false;
        }
    }

    /**
     * Emit progress update
     */
    private emitProgress(progress: LoopProgress): void {
        if (this.progressCallback) {
            this.progressCallback(progress);
        }
    }

    /**
     * Emit completion
     */
    private emitComplete(result: LoopResult): void {
        if (this.completeCallback) {
            this.completeCallback(result);
        }
    }

    /**
     * Emit error
     */
    private emitError(error: Error): void {
        if (this.errorCallback) {
            this.errorCallback(error);
        }
    }
}

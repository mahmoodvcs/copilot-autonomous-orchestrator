/**
 * Evaluator module - validates Copilot output
 */

import OpenAI from 'openai';
import * as vscode from 'vscode';

export interface EvaluationResult {
    score: number;  // 0-100
    passed: boolean;
    errors: string[];
    warnings: string[];
    details: {
        hasDiffFormat: boolean;
        syntaxValid: boolean;
        hasValidPaths: boolean;
        noDestructiveChanges: boolean;
        taskRelevance: number;  // 0-20
    };
    reasoning?: string;
}

export class Evaluator {
    private threshold: number;
    private useAI: boolean;
    private openaiClient?: OpenAI;
    private openaiModel: string;
    private evaluationPrompt: string;

    constructor(threshold: number = 70) {
        this.threshold = threshold;
        
        // Get configuration
        const config = vscode.workspace.getConfiguration('autonomousCopilot');
        this.useAI = config.get<boolean>('useAIEvaluation', true);
        this.openaiModel = config.get<string>('openaiModel', 'gpt-4o-mini');
        this.evaluationPrompt = config.get<string>('evaluationPrompt', this.getDefaultPrompt());
        
        // Initialize OpenAI client if using AI evaluation
        if (this.useAI) {
            const apiKey = config.get<string>('openaiApiKey') || process.env.OPENAI_API_KEY;
            const baseURL = config.get<string>('openaiBaseUrl') || process.env.OPENAI_BASE_URL;
            if (apiKey) {
                this.openaiClient = new OpenAI({ 
                    apiKey,
                    baseURL: baseURL || undefined
                });
            } else {
                vscode.window.showWarningMessage(
                    'OpenAI API key not configured. Add it to settings or OPENAI_API_KEY environment variable. Falling back to rule-based evaluation.'
                );
                this.useAI = false;
            }
        }
    }

    /**
     * Evaluate Copilot's response (can use AI or rules)
     */
    async evaluate(response: string, task: string): Promise<EvaluationResult> {
        if (this.useAI && this.openaiClient) {
            return await this.evaluateWithAI(response, task);
        } else {
            return this.evaluateWithRules(response, task);
        }
    }

    /**
     * AI-based evaluation using OpenAI
     */
    private async evaluateWithAI(response: string, task: string): Promise<EvaluationResult> {
        const result: EvaluationResult = {
            score: 0,
            passed: false,
            errors: [],
            warnings: [],
            details: {
                hasDiffFormat: false,
                syntaxValid: false,
                hasValidPaths: false,
                noDestructiveChanges: false,
                taskRelevance: 0
            }
        };

        try {
            const completion = await this.openaiClient!.chat.completions.create({
                model: this.openaiModel,
                messages: [
                    {
                        role: 'system',
                        content: this.evaluationPrompt
                    },
                    {
                        role: 'user',
                        content: `Task: ${task}\n\nGenerated Patch:\n\`\`\`diff\n${response}\n\`\`\``
                    }
                ],
                temperature: 0.3,
                max_tokens: 1000
            });

            const aiResponse = completion.choices[0]?.message?.content || '';
            
            // Parse AI response
            const scoreMatch = aiResponse.match(/Score:\s*(\d+)/i);
            const reasoningMatch = aiResponse.match(/Reasoning:\s*(.+?)(?=\n(?:Errors|Warnings|$))/is);
            const errorsMatch = aiResponse.match(/Errors:\s*(.+?)(?=\n(?:Warnings|$))/is);
            const warningsMatch = aiResponse.match(/Warnings:\s*(.+?)$/is);

            if (scoreMatch) {
                result.score = Math.min(100, Math.max(0, parseInt(scoreMatch[1], 10)));
            } else {
                // Fallback if parsing fails
                result.score = 50;
                result.warnings.push('Failed to parse AI evaluation score');
            }

            if (reasoningMatch) {
                result.reasoning = reasoningMatch[1].trim();
            }

            if (errorsMatch) {
                const errorsText = errorsMatch[1].trim();
                if (errorsText.toLowerCase() !== 'none') {
                    result.errors = errorsText.split(',').map(e => e.trim()).filter(e => e);
                }
            }

            if (warningsMatch) {
                const warningsText = warningsMatch[1].trim();
                if (warningsText.toLowerCase() !== 'none') {
                    result.warnings.push(...warningsText.split(',').map(w => w.trim()).filter(w => w));
                }
            }

            // Still do basic format checks
            this.checkDiffFormat(response, result);
            
            result.passed = result.score >= this.threshold;

        } catch (error: any) {
            console.error('AI evaluation failed:', error);
            vscode.window.showErrorMessage(`AI evaluation failed: ${error.message}. Falling back to rule-based evaluation.`);
            return this.evaluateWithRules(response, task);
        }

        return result;
    }

    /**
     * Rule-based evaluation (fallback or when AI is disabled)
     */
    private evaluateWithRules(response: string, task: string): EvaluationResult {
        const result: EvaluationResult = {
            score: 0,
            passed: false,
            errors: [],
            warnings: [],
            details: {
                hasDiffFormat: false,
                syntaxValid: false,
                hasValidPaths: false,
                noDestructiveChanges: false,
                taskRelevance: 0
            }
        };

        // Check 1: Valid diff format (30 points)
        const diffFormatScore = this.checkDiffFormat(response, result);
        result.score += diffFormatScore;

        // Check 2: Syntax validation (40 points)
        const syntaxScore = this.checkSyntax(response, result);
        result.score += syntaxScore;

        // Check 3: Task relevance (20 points)
        const relevanceScore = this.checkTaskRelevance(response, task, result);
        result.score += relevanceScore;

        // Check 4: No critical errors (10 points)
        const safetyScore = this.checkSafety(response, result);
        result.score += safetyScore;

        // Determine if passed
        result.passed = result.score >= this.threshold;

        return result;
    }

    /**
     * Rule-based evaluation (fallback or when AI is disabled)
     */
    private evaluateWithRules(response: string, task: string): EvaluationResult {
        const result: EvaluationResult = {
            score: 0,
            passed: false,
            errors: [],
            warnings: [],
            details: {
                hasDiffFormat: false,
                syntaxValid: false,
                hasValidPaths: false,
                noDestructiveChanges: false,
                taskRelevance: 0
            }
        };

        // Check 1: Valid diff format (30 points)
        const diffFormatScore = this.checkDiffFormat(response, result);
        result.score += diffFormatScore;

        // Check 2: Syntax validation (40 points)
        const syntaxScore = this.checkSyntax(response, result);
        result.score += syntaxScore;

        // Check 3: Task relevance (20 points)
        const relevanceScore = this.checkTaskRelevance(response, task, result);
        result.score += relevanceScore;

        // Check 4: No critical errors (10 points)
        const safetyScore = this.checkSafety(response, result);
        result.score += safetyScore;

        // Determine if passed
        result.passed = result.score >= this.threshold;

        return result;
    }

    /**
     * Get default evaluation prompt
     */
    private getDefaultPrompt(): string {
        return `You are an expert code reviewer. Evaluate if the provided patch fully and correctly implements the given task.

Scoring criteria:
- Completeness: Does it fully implement the task? (0-30 points)
- Correctness: Is the code syntactically and logically correct? (0-40 points)
- Best practices: Does it follow coding best practices? (0-20 points)
- Safety: Are there any dangerous or destructive operations? (0-10 points)

Provide your response in this exact format:
Score: <number 0-100>
Reasoning: <brief explanation>
Errors: <comma-separated list or 'none'>
Warnings: <comma-separated list or 'none'>`;
    }

    /**
     * Check if response has valid unified diff format
     */
    private checkDiffFormat(response: string, result: EvaluationResult): number {
        const diffPatterns = [
            /^---\s+a\//m,  // Start of file marker
            /^\+\+\+\s+b\//m,  // End of file marker
            /^@@\s+-\d+,\d+\s+\+\d+,\d+\s+@@/m  // Hunk header
        ];

        const hasAllPatterns = diffPatterns.every(pattern => pattern.test(response));

        if (hasAllPatterns) {
            result.details.hasDiffFormat = true;
            return 30;
        } else {
            result.errors.push('Response is not in valid unified diff format');
            return 0;
        }
    }

    /**
     * Check syntax validity of the patch
     */
    private checkSyntax(response: string, result: EvaluationResult): number {
        let score = 0;
        const errors: string[] = [];

        // Extract file paths from diff
        const filePathRegex = /^---\s+a\/(.+)$|^\+\+\+\s+b\/(.+)$/gm;
        const matches = response.matchAll(filePathRegex);
        const filePaths = new Set<string>();

        for (const match of matches) {
            const path = match[1] || match[2];
            if (path && path !== '/dev/null') {
                filePaths.add(path);
            }
        }

        // Check if we found any file paths
        if (filePaths.size === 0) {
            errors.push('No valid file paths found in diff');
            result.errors.push(...errors);
            return 0;
        }

        result.details.hasValidPaths = true;
        score += 10;

        // Check for balanced hunks
        const hunkHeaders = response.match(/^@@\s+-\d+,\d+\s+\+\d+,\d+\s+@@/gm);
        if (hunkHeaders && hunkHeaders.length > 0) {
            score += 10;
        } else {
            errors.push('No valid hunk headers found');
        }

        // Check for valid diff lines
        const diffLines = response.split('\n').filter(line => 
            line.startsWith('+') || line.startsWith('-') || line.startsWith(' ')
        );

        if (diffLines.length > 0) {
            score += 10;
        }

        // Basic syntax check for common issues
        if (!response.includes('+++--') && !response.includes('---++')) {
            score += 10;
        } else {
            errors.push('Malformed diff markers detected');
        }

        result.details.syntaxValid = score >= 20;
        if (errors.length > 0) {
            result.warnings.push(...errors);
        }

        return score;
    }

    /**
     * Check task relevance using heuristics
     */
    private checkTaskRelevance(response: string, task: string, result: EvaluationResult): number {
        let score = 0;

        // Extract keywords from task
        const taskKeywords = this.extractKeywords(task);
        
        // Count how many keywords appear in the diff
        let matchCount = 0;
        for (const keyword of taskKeywords) {
            if (response.toLowerCase().includes(keyword.toLowerCase())) {
                matchCount++;
            }
        }

        // Score based on keyword matches
        if (taskKeywords.length > 0) {
            const matchRatio = matchCount / taskKeywords.length;
            score = Math.round(matchRatio * 20);
        } else {
            score = 10; // Default partial score if no clear keywords
        }

        result.details.taskRelevance = score;
        return score;
    }

    /**
     * Check for destructive or unsafe changes
     */
    private checkSafety(response: string, result: EvaluationResult): number {
        let score = 10;
        const lines = response.split('\n');
        
        // Count deletions vs additions
        const deletions = lines.filter(l => l.startsWith('-') && !l.startsWith('---')).length;
        const additions = lines.filter(l => l.startsWith('+') && !l.startsWith('+++')).length;
        const total = deletions + additions;

        // Flag if more than 50% deletions (potentially destructive)
        if (total > 0 && (deletions / total) > 0.5) {
            result.warnings.push(`High deletion ratio: ${deletions}/${total} lines`);
            score -= 5;
        }

        // Check for file deletions (deletion of entire files)
        const fileDeletionPattern = /^---\s+a\/(.+)\n\+\+\+\s+b\/dev\/null/gm;
        const fileDeletions = response.match(fileDeletionPattern);
        
        if (fileDeletions && fileDeletions.length > 0) {
            result.warnings.push(`${fileDeletions.length} file(s) being deleted`);
            score -= 3;
        }

        // Check for suspicious patterns
        const suspiciousPatterns = [
            { pattern: /rm\s+-rf/gi, message: 'Contains rm -rf command' },
            { pattern: /DROP\s+TABLE/gi, message: 'Contains SQL DROP TABLE' },
            { pattern: /DELETE\s+FROM/gi, message: 'Contains SQL DELETE' }
        ];

        for (const { pattern, message } of suspiciousPatterns) {
            if (pattern.test(response)) {
                result.warnings.push(message);
                score -= 2;
            }
        }

        result.details.noDestructiveChanges = score >= 5;
        return Math.max(0, score);
    }

    /**
     * Extract keywords from task description
     */
    private extractKeywords(task: string): string[] {
        // Remove common words
        const stopWords = new Set([
            'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
            'of', 'with', 'by', 'from', 'up', 'about', 'into', 'through', 'during',
            'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
            'do', 'does', 'did', 'will', 'would', 'should', 'could', 'may', 'might',
            'must', 'can', 'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she',
            'it', 'we', 'they', 'them', 'their', 'what', 'which', 'who', 'when', 'where',
            'why', 'how', 'all', 'each', 'every', 'both', 'few', 'more', 'most', 'other',
            'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than',
            'too', 'very', 's', 't', 'just', 'please', 'add', 'create', 'make', 'implement',
            'fix', 'update', 'modify', 'change', 'remove', 'delete'
        ]);

        const words = task
            .toLowerCase()
            .replace(/[^\w\s]/g, ' ')
            .split(/\s+/)
            .filter(word => word.length > 2 && !stopWords.has(word));

        return [...new Set(words)]; // Remove duplicates
    }

    /**
     * Self-evaluation using LLM (optional - more expensive)
     */
    async selfEvaluate(response: string, task: string, copilotClient: any): Promise<number> {
        const evaluationPrompt = `Evaluate if the following patch fully implements this task: "${task}"

Patch:
\`\`\`
${response}
\`\`\`

Respond with a score from 0-100 and brief reasoning. Format: "Score: X\nReasoning: Y"`;

        try {
            const evaluation = await copilotClient.sendChatPrompt([{
                role: 'user',
                content: evaluationPrompt
            }]);

            const scoreMatch = evaluation.match(/Score:\s*(\d+)/i);
            if (scoreMatch) {
                return parseInt(scoreMatch[1], 10);
            }
        } catch (error) {
            console.error('Self-evaluation failed:', error);
        }

        return 50; // Default middle score if evaluation fails
    }
}

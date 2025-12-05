import * as vscode from 'vscode';
import * as path from 'path';

export interface PatchFile {
    oldPath: string;
    newPath: string;
    hunks: Hunk[];
    isNew: boolean;
    isDeleted: boolean;
}

export interface Hunk {
    oldStart: number;
    oldLines: number;
    newStart: number;
    newLines: number;
    lines: string[];
}

/**
 * Parse unified diff patch
 */
export function parsePatch(patchText: string): PatchFile[] {
    const files: PatchFile[] = [];
    const lines = patchText.split('\n');
    
    let currentFile: PatchFile | null = null;
    let currentHunk: Hunk | null = null;
    
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        
        // File header: --- a/path
        if (line.startsWith('--- ')) {
            if (currentFile && currentHunk) {
                currentFile.hunks.push(currentHunk);
            }
            
            currentFile = {
                oldPath: '',
                newPath: '',
                hunks: [],
                isNew: false,
                isDeleted: false
            };
            
            const oldMatch = line.match(/^---\s+(?:a\/)?(.+)$/);
            if (oldMatch) {
                currentFile.oldPath = oldMatch[1];
                currentFile.isNew = oldMatch[1] === '/dev/null';
            }
            currentHunk = null;
        }
        // File header: +++ b/path
        else if (line.startsWith('+++ ')) {
            if (currentFile) {
                const newMatch = line.match(/^\+\+\+\s+(?:b\/)?(.+)$/);
                if (newMatch) {
                    currentFile.newPath = newMatch[1];
                    currentFile.isDeleted = newMatch[1] === '/dev/null';
                }
            }
        }
        // Hunk header: @@ -1,2 +3,4 @@
        else if (line.startsWith('@@')) {
            if (currentFile && currentHunk) {
                currentFile.hunks.push(currentHunk);
            }
            
            const hunkMatch = line.match(/^@@\s+-(\d+)(?:,(\d+))?\s+\+(\d+)(?:,(\d+))?\s+@@/);
            if (hunkMatch) {
                currentHunk = {
                    oldStart: parseInt(hunkMatch[1], 10),
                    oldLines: parseInt(hunkMatch[2] || '1', 10),
                    newStart: parseInt(hunkMatch[3], 10),
                    newLines: parseInt(hunkMatch[4] || '1', 10),
                    lines: []
                };
            }
        }
        // Diff content lines
        else if (currentHunk && (line.startsWith('+') || line.startsWith('-') || line.startsWith(' '))) {
            currentHunk.lines.push(line);
        }
    }
    
    // Add last hunk and file
    if (currentFile) {
        if (currentHunk) {
            currentFile.hunks.push(currentHunk);
        }
        if (currentFile.newPath) {
            files.push(currentFile);
        }
    }
    
    return files;
}

/**
 * Apply patch to workspace files
 */
export async function applyPatch(patchText: string): Promise<void> {
    const patches = parsePatch(patchText);
    
    if (patches.length === 0) {
        throw new Error('No valid patches found in input');
    }
    
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders || workspaceFolders.length === 0) {
        throw new Error('No workspace folder open');
    }
    
    const workspaceRoot = workspaceFolders[0].uri.fsPath;
    const edit = new vscode.WorkspaceEdit();
    
    for (const patch of patches) {
        try {
            await applyFilePatch(patch, workspaceRoot, edit);
        } catch (error: any) {
            vscode.window.showErrorMessage(`Failed to apply patch to ${patch.newPath}: ${error.message}`);
        }
    }
    
    const success = await vscode.workspace.applyEdit(edit);
    
    if (!success) {
        throw new Error('Failed to apply workspace edits');
    }
    
    vscode.window.showInformationMessage(`Successfully applied ${patches.length} file patch(es)`);
}

/**
 * Apply a single file patch
 */
async function applyFilePatch(
    patch: PatchFile,
    workspaceRoot: string,
    edit: vscode.WorkspaceEdit
): Promise<void> {
    const filePath = patch.isNew ? patch.newPath : patch.oldPath;
    const uri = vscode.Uri.file(path.join(workspaceRoot, filePath));
    
    // Handle file deletion
    if (patch.isDeleted) {
        edit.deleteFile(uri, { ignoreIfNotExists: true });
        return;
    }
    
    // Handle new file creation
    if (patch.isNew) {
        const content = generateContentFromPatch(patch);
        edit.createFile(uri, { ignoreIfExists: false, overwrite: false });
        edit.insert(uri, new vscode.Position(0, 0), content);
        return;
    }
    
    // Handle file modification
    try {
        const document = await vscode.workspace.openTextDocument(uri);
        applyHunksToDocument(document, patch.hunks, edit);
    } catch (error) {
        // File doesn't exist - treat as new file
        const content = generateContentFromPatch(patch);
        edit.createFile(uri, { ignoreIfExists: false, overwrite: false });
        edit.insert(uri, new vscode.Position(0, 0), content);
    }
}

/**
 * Apply hunks to an existing document
 */
function applyHunksToDocument(
    document: vscode.TextDocument,
    hunks: Hunk[],
    edit: vscode.WorkspaceEdit
): void {
    // Sort hunks by line number (descending) to avoid offset issues
    const sortedHunks = [...hunks].sort((a, b) => b.oldStart - a.oldStart);
    
    for (const hunk of sortedHunks) {
        applyHunk(document, hunk, edit);
    }
}

/**
 * Apply a single hunk to a document
 */
function applyHunk(
    document: vscode.TextDocument,
    hunk: Hunk,
    edit: vscode.WorkspaceEdit
): void {
    const lines = hunk.lines;
    let currentLine = hunk.oldStart - 1; // Convert to 0-based
    
    let newContent: string[] = [];
    let startLine = currentLine;
    let endLine = currentLine;
    
    for (const line of lines) {
        if (line.startsWith('+')) {
            // Addition
            newContent.push(line.substring(1));
        } else if (line.startsWith('-')) {
            // Deletion
            endLine++;
        } else if (line.startsWith(' ')) {
            // Context line
            newContent.push(line.substring(1));
            endLine++;
        }
    }
    
    // Calculate range to replace
    const range = new vscode.Range(
        new vscode.Position(startLine, 0),
        new vscode.Position(endLine, 0)
    );
    
    const replacement = newContent.join('\n');
    if (newContent.length > 0 && !replacement.endsWith('\n')) {
        edit.replace(document.uri, range, replacement + '\n');
    } else {
        edit.replace(document.uri, range, replacement);
    }
}

/**
 * Generate file content from patch (for new files)
 */
function generateContentFromPatch(patch: PatchFile): string {
    const lines: string[] = [];
    
    for (const hunk of patch.hunks) {
        for (const line of hunk.lines) {
            if (line.startsWith('+')) {
                lines.push(line.substring(1));
            } else if (line.startsWith(' ')) {
                lines.push(line.substring(1));
            }
            // Skip deletion lines for new files
        }
    }
    
    return lines.join('\n');
}

/**
 * Validate patch before applying
 */
export function validatePatch(patchText: string): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    try {
        const patches = parsePatch(patchText);
        
        if (patches.length === 0) {
            errors.push('No valid patches found');
            return { valid: false, errors };
        }
        
        for (const patch of patches) {
            // Check file paths
            if (!patch.newPath && !patch.isDeleted) {
                errors.push(`Missing target path for patch`);
            }
            
            // Check hunks
            if (patch.hunks.length === 0 && !patch.isNew && !patch.isDeleted) {
                errors.push(`No hunks found for ${patch.newPath}`);
            }
            
            // Validate hunk structure
            for (const hunk of patch.hunks) {
                if (hunk.lines.length === 0) {
                    errors.push(`Empty hunk in ${patch.newPath}`);
                }
            }
        }
        
    } catch (error: any) {
        errors.push(`Parse error: ${error.message}`);
    }
    
    return {
        valid: errors.length === 0,
        errors
    };
}

# VS Code Autonomous Copilot Extension — Full Implementation Plan

This document provides a complete, structured plan for building a VS Code extension that sends tasks to GitHub Copilot, evaluates results, and performs autonomous improvement loops.

---

## 1. Project Overview

### **Goal**
Build a VS Code extension that acts like a mini autonomous AI engineer:
1. User gives a high-level task ("Add login API", "Refactor module", "Fix bug in parser").
2. Extension sends structured prompts to GitHub Copilot API.
3. Extension evaluates Copilot’s output using scoring rules.
4. If results are not sufficient, it generates follow-up prompts and retries (autonomous loop).
5. Once validated, it writes the code changes to the workspace.

### **Core Features**
- Command palette entry: *"Copilot Autonomous Task"
- Chat-like UI panel in VS Code Webview
- Background job/session manager
- File editing + code patch application
- Autonomous loop with evaluation
- Structured prompt formatting

---

## 2. Architecture

### **Main Components**

1. **VS Code Extension Backend** (TypeScript)
   - Commands
   - Copilot API client
   - Autonomous loop engine
   - Patch applier

2. **UI Webview Panel**
   - User input
   - Display messages/results
   - Start/stop loop

3. **Copilot API Integration Layer**
   - Uses GitHub Copilot API via REST
   - Supports:
     - `chat/completions`
     - `code completions`
     - File-aware prompts

4. **Evaluator Module**
   - Validates Copilot output using:
     - Syntax checks
     - File diffs
     - Heuristic scoring
     - Optional LLM self-evaluation

5. **State Manager**
   - Maintains task session state
   - Stores:
     - User goal
     - Copilot responses
     - Loop count
     - Evaluation results

---

## 3. User Flow

### **1. User Runs Command**
`CTRL + SHIFT + P → Autonomous Copilot Task`

### **2. Webview Opens**
- User enters task description
- User selects options:
  - Max loops (1–10)
  - Code rewrite vs additive changes
  - Affected folder

### **3. Extension Generates Initial Prompt**
Structured system + user prompt:
```text
SYSTEM: You are an AI software engineer. Follow file-safe patch format.
USER: Implement the following task in this repository: <task>.
```

### **4. Copilot Responds With Code Changes**
Expected patch-like output:
```diff
--- a/file.js
+++ b/file.js
@@
+ new code here
```

### **5. Evaluator Runs**
- Checks if:
  - Patch is syntactically valid
  - Files exist
  - No destructive file removals
  - Task seems complete

### **6. Loop System**
If evaluation < threshold:
- Create follow-up prompt:
```text
Your previous output failed because <reason>. Try again.
```

### **7. Patch Applied to Filesystem**
- Uses VS Code `WorkspaceEdit` to apply changes

### **8. Final Results Shown**
User sees summary + diffs.

---

## 4. Technical Breakdown

### **4.1 Commands**
- `autonomousCopilot.start`
- `autonomousCopilot.stop`
- `autonomousCopilot.applyPatch`

### **4.2 Webview UI**
- React or vanilla HTML
- Message passing via `postMessage`
- Render conversation history

### **4.3 Copilot API Client**
Functions:
- `sendChatPrompt(messages)`
- `sendFileAwarePrompt(codeContext, task)`
- `streamCopilotResponse()`

### **4.4 Autonomous Loop Engine**
Responsible for:
- Building prompts
- Running Copilot
- Evaluating output
- Creating follow-up prompts
- Stopping on success or max loops

Loop pseudocode:
```ts
for (i = 0; i < maxLoops; i++) {
    const response = await copilot.send(prompt);
    const score = evaluate(response);
    if (score > threshold) break;
    prompt = buildFollowupPrompt(response, score);
}
```

---

## 5. Evaluation System

### **5.1 Syntax Validation**
- Try parsing code blocks
- Use ESLint or TypeScript compiler

### **5.2 Patch Validation**
Check for:
- Missing file paths
- Misformatted diffs
- Attempts to delete >20% of file

### **5.3 Heuristic Score (0–100)**
- Valid diff format: +30
- Syntax valid: +40
- Task relevance: +20
- No critical errors: +10

### **5.4 LLM Self-Evaluation (Optional)**
Ask Copilot:
```text
Evaluate your previous patch. Did it fully implement the task?
```

---

## 6. Prompt Templates

### **6.1 System Prompt**
```text
You are an AI software engineer integrated with VS Code.
Return ONLY unified diff patches.
Do not explain. Do not write comments.
```

### **6.2 Initial User Prompt**
```text
The user wants to perform this task: <task>
Provide a patch that updates the repository.
```

### **6.3 Follow-Up Prompt**
```text
Your previous output had the following issue: <problem>.
Fix the mistakes and regenerate the patch.
```

---

## 7. Applying Patches

### **Steps**
1. Parse unified diff
2. Locate affected files
3. Apply changes using:
```ts
const edit = new vscode.WorkspaceEdit();
edit.replace(uri, range, text);
vscode.workspace.applyEdit(edit);
```

---

## 8. Error Handling

- Invalid diff → Request retry
- Copilot API error → Retry with backoff
- File not found → Suggest alternative paths

---

## 9. Settings & Configuration

### **settings.json** additions:
```json
{
  "autonomousCopilot.apiKey": "",
  "autonomousCopilot.maxLoops": 5,
  "autonomousCopilot.temperature": 0.4
}
```

---

## 10. Project Structure

```
project/
├── src/
│   ├── extension.ts
│   ├── copilotClient.ts
│   ├── autoLoop.ts
│   ├── patch.ts
│   ├── evaluator.ts
│   └── webview/
│       ├── index.html
│       ├── main.js
│       └── styles.css
├── package.json
├── README.md
└── tsconfig.json
```

---

## 11. Future Enhancements
- Full conversational agent (multi-file refactors)
- Git integration (auto-commit)
- Test generation loop
- Support for other LLMs (OpenAI, Claude)
- Repo-wide context embedding

---

## 12. Summary
This plan gives Copilot all required details to:
- Generate extension boilerplate
- Implement UI + backend
- Add autonomous loop logic
- Integrate with Copilot API
- Apply code patches safely

It is fully ready to be pasted into Copilot or DeepSeek for implementation.


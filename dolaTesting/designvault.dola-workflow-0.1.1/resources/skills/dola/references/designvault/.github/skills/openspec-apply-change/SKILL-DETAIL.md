---
name: openspec-apply-change-detail
description: OpenSpec change 實作 skill 的完整 CLI 流程、輸出格式與 guardrails。
license: MIT
compatibility: Requires openspec CLI.
metadata:
  author: openspec
  version: "1.0"
  generatedBy: "1.3.0"
---

# openspec-apply-change

Implement tasks from an OpenSpec change.

## Interface

**Inputs:**

- `changeName` (`string`, optional): kebab-case identifier (e.g., "add-user-auth"). If omitted, inferred from conversation context or auto-selected if only one active change exists.

**Outputs:**

- `tasksCompleted` (`number`): Count of tasks marked as complete in this session
- `totalTasks` (`number`): Total number of tasks in the change
- `progress` (`string`): Human-readable progress (e.g., "5/10 tasks complete")
- `contextFiles` (`object`): Paths to all context files needed for implementation
- `blockedReason` (`string`, optional): If blocked, reason and remediation suggestion

**Preconditions:**

- OpenSpec CLI is installed
- Change exists with generated artifacts
- Artifacts are complete enough for apply (typically requires tasks.md)

**User Input**: Optionally specify a change name. If omitted, check if it can be inferred from conversation context. If vague or ambiguous you MUST prompt for available changes.

## Steps

1. **Select the change**

   If a name is provided, use it. Otherwise:

- Infer from conversation context if the user mentioned a change
- Auto-select if only one active change exists
- If ambiguous, run `openspec list --json` to get available changes and use the AskUserQuestion tool to let the user select

   Always announce: "Using change: [change-name]" and how to override (e.g., `/opsx:apply [other-change]`).

1. **Check status to understand the schema**

   ```bash
   openspec status --change "<name>" --json
   ```

   Parse the JSON to understand:

- `schemaName`: The workflow being used (e.g., "spec-driven")
- Which artifact contains the tasks (typically "tasks" for spec-driven, check status for others)

1. **Get apply instructions**

   ```bash
   openspec instructions apply --change "<name>" --json
   ```

   This returns:

- Context file paths (varies by schema - could be proposal/specs/design/tasks or spec/tests/implementation/docs)
- Progress (total, complete, remaining)
- Task list with status
- Dynamic instruction based on current state

   **Handle states:**

- If `state: "blocked"` (missing artifacts): show message, suggest using openspec-continue-change
- If `state: "all_done"`: congratulate, suggest archive
- Otherwise: proceed to implementation

1. **Read context files**

   Read the files listed in `contextFiles` from the apply instructions output.
   The files depend on the schema being used:

- **spec-driven**: proposal, specs, design, tasks
- Other schemas: follow the contextFiles from CLI output

1. **Show current progress**

   Display:

- Schema being used
- Progress: "N/M tasks complete"
- Remaining tasks overview
- Dynamic instruction from CLI

1. **Implement tasks (loop until done or blocked)**

   For each pending task:

- Show which task is being worked on
- Make the code changes required
- Keep changes minimal and focused
- Mark task complete in the tasks file: `- [ ]` → `- [x]`
- Continue to next task

   **Pause if:**

- Task is unclear → ask for clarification
- Implementation reveals a design issue → suggest updating artifacts
- 真阻塞 → 暫停回報並等待指示：spec 或 design 與現況矛盾、task 含糊、需要範圍外工作、需要使用者才有的權限或憑證、同一原因的自動修復已達 `ROUTING-CONTRACT.md`「自動續跑上限」、修復必須縮減／延後／例外處理已規定的行為
- User interrupts

   **可自行修復，修完續跑並記錄（不暫停）：**

- 由本次變更引入、且修復不超出 spec 與 tasks 範圍的 lint、型別或測試失敗
- 缺少的 import 或相依檔案路徑可由 spec／design 推導
- 暫時性工具失敗：重試一次，仍失敗才視為真阻塞
- 修復後在進度輸出記錄該錯誤與處置，接著續跑下一項；同一原因的自動修復次數以 `ROUTING-CONTRACT.md`「自動續跑上限」為準

1. **On completion or pause, show status**

   Display:

- Tasks completed this session
- Overall progress: "N/M tasks complete"
- If all done: suggest archive
- If paused: explain why and wait for guidance

## Output During Implementation

```text
## Implementing: <change-name> (schema: <schema-name>)

Working on task 3/7: <task description>
[...implementation happening...]
✓ Task complete

Working on task 4/7: <task description>
[...implementation happening...]
✓ Task complete
```

## Output On Completion

```text
## Implementation Complete

**Change:** <change-name>
**Schema:** <schema-name>
**Progress:** 7/7 tasks complete ✓

### Completed This Session
- [x] Task 1
- [x] Task 2
...

All tasks complete! Ready to archive this change.
```

## Output On Pause (Issue Encountered)

```text
## Implementation Paused

**Change:** <change-name>
**Schema:** <schema-name>
**Progress:** 4/7 tasks complete

### Issue Encountered
<description of the issue>

**Options:**
1. <option 1>
2. <option 2>
3. Other approach

What would you like to do?
```

## Guardrails

- Keep going through tasks until done or blocked
- Always read context files before starting (from the apply instructions output)
- If task is ambiguous, pause and ask before implementing
- If implementation reveals issues, pause and suggest artifact updates
- Keep code changes minimal and scoped to each task
- Update task checkbox immediately after completing each task
- 真阻塞或需求不明時暫停，不要猜測；可自行修復的錯誤（見 Implement tasks 步驟）修完續跑並記錄，不暫停
- Use contextFiles from CLI output, don't assume specific file names

## Fluid Workflow Integration

This skill supports the "actions on a change" model:

- **Can be invoked anytime**: Before all artifacts are done (if tasks exist), after partial implementation, interleaved with other actions
- **Allows artifact updates**: If implementation reveals design issues, suggest updating artifacts - not phase-locked, work fluidly

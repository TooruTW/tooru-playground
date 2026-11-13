---
name: repo-hygiene-detail
description: repo 衛生檢查與不定期維護 skill 的完整流程、分類規則與修正邊界。
caller: dola
license: MIT
metadata:
  author: Anonymous
  version: "1.0"
---

# Repo Hygiene Skill

## Interface

**Inputs:**

- `mode` (`string`, required): `scan` | `fix`
- `targets` (`array[string]`, optional): 要掃描的資料夾；未指定時掃整個 workspace
- `includeDuplicates` (`boolean`, optional): 是否檢查內容重複與定義重複，預設 `true`
- `includeBuildOutputs` (`boolean`, optional): 是否掃描可重建產物，預設 `true`
- `autoFixSafeItems` (`boolean`, optional): 是否在回報後直接修正機械化項目，預設 `false`

**Outputs:**

- `safe_to_delete` (`array`): 可直接刪除或清理的項目，含 `path`、`reason`、`action`
- `manual_review` (`array`): 需人工確認的重複或規則分叉，含 `paths`、`risk`、`next_step`
- `ignore_updates` (`array`): 建議新增或補強的 ignore 規則
- `validation` (`array`): 已執行的驗證動作與結果
- `status` (`string`): `clean` | `fixed` | `needs-review`

**Preconditions:**

- 工作區可讀取
- 若 `mode = fix`，必須能修改工作區檔案並執行驗證
- 若偵測到 git repo，優先以 git 追蹤狀態判斷風險

---

## 使用情境

```text
1. 不定期維護：在觀察到工作樹噪音、build 產物殘留、ignore drift，或里程碑前再掃 repo 衛生狀態
2. 任務收尾：清掉 build 產物、模板殘留、忽略規則 drift
3. 使用者詢問：「有垃圾或重複文件嗎？」後，先 scan 再視需要 fix
4. push 前或交付前，確認沒有可避免的噪音檔案
```

---

## 工作流程

### Step 1：界定掃描範圍

- 若有明確路徑，只掃指定範圍
- 若無指定，掃整個 workspace，但優先檢查：
  - build 產物目錄：`dist/`, `build/`, `bin/`, `obj/`, `storybook-static/`
  - 常見垃圾檔：`.tmp`, `.bak`, `.cache`, 空資料夾、模板 README、暫存 log
  - 規則入口：`.gitignore`, `README`, `AGENTS`, `copilot-instructions`, skill / agent 索引

### Step 2：分類問題

#### A. 可直接修的機械化項目

- `.gitignore` 已缺少但可明確判定的 build output 規則
- 空資料夾
- 可重建輸出目錄
- 可明確證實為模板殘留或過時預設文件

#### B. 需人工確認的項目

- 兩份以上文件都在被引用，且無法單憑局部證據判定權威來源
- 內容相似但職責可能不同的設定檔、規格檔、鎖定檔
- 未追蹤但名稱模糊、用途不明的資料夾

#### C. 觀察型項目

- `.gitignore` 已正確，但工作區仍殘留本機 build 產物
- 文檔索引與實際技能清單有可能 drift
- 目錄結構存在 legacy 命名或空殼資料夾

### Step 3：輸出掃描報告

報告必須固定分成三段：

```text
safe_to_delete:
- path: ...
  reason: ...
  action: delete-local | delete-tracked | ignore-only

manual_review:
- paths: [...]
  risk: ...
  next_step: ...

ignore_updates:
- file: .gitignore
  add: ...
  reason: ...
```

若 `mode = scan`，到此結束。

### Step 4：執行安全修正

只有在 `mode = fix` 且使用者已明確同意時，才能做以下修正：

- 補上明確的 ignore 規則
- 刪除可重建輸出與空資料夾
- 刪除已證實為模板殘留的文件
- 將重複定義收斂成「薄入口 + 權威來源」模式，但前提是引用關係已可證明

禁止自動做的事：

- 刪除用途未明的設定檔
- 合併內容相似但仍被不同流程引用的文件
- 變更使用者未授權的非機械性規則內容

### Step 5：驗證

修正後至少做一項可執行驗證：

- `git status --short` 檢查變更面
- 受影響檔案的 lint / validate / build / repo 內建檢查
- 只在沒有更窄驗證時，才用 diff 檢查

---

## 驗收條件

- 0/1：是否把項目分成 `safe_to_delete`、`manual_review`、`ignore_updates` 三類
- 0/1：是否只自動修正機械化且低風險的項目
- 0/1：修正後是否至少執行一個可觀測驗證
- 0/1：若判定權威來源，是否提供引用證據或規格依據

---

## 錯誤規則

- 若無法判定某文件是否垃圾，必須列入 `manual_review`，不得猜測刪除
- 若掃描結果與 git 追蹤狀態矛盾，先驗證追蹤狀態，再決定是否清理
- 錯誤訊息必須包含：`problem`、`possible_causes`、`next_step`

---

## 診斷式輸出範例

```text
problem: 偵測到兩份名稱接近的 Dola 定義文件
possible_causes:
- 一份是 slash 入口 skill
- 一份是 agent 權威契約
next_step: 先查引用與規格，再決定是否收斂成薄入口
```

---
applyTo:
    - "記下來"
    - "記一下"
    - "先記下"
    - "先不改"
    - "待改善"
    - "技術債"
    - "記錄.*問題"
    - "記錄.*待改"
    - "加入.*清單"
    - "檢查.*checklist"
    - "檢查.*清單"
    - "查看.*改善"
    - "審核.*清單"
    - "code review"
patterns:
    - "這個.*記下來"
    - "把.*記到.*清單"
    - "這個.*先不改"
    - "把.*加入.*清單"
    - "查看.*待改善"
---

# improve-checklist SKILL

## 用途

記錄 PrimeVue 實作中不符合規範或待改善的項目，供日後審核與清帳使用。

---

## 檔案路徑

`{專案根目錄}/develop-note/improve-checklist.md`

- 若檔案尚未建立，執行以下腳本初始化（會同時建立資料夾並更新 `.gitignore`）：

```bash
node .github/skills/primevue/improve-checklist/createCheckLisk.mjs
# 或指定專案路徑
node .github/skills/primevue/improve-checklist/createCheckLisk.mjs /path/to/project
```

- `develop-note/` 須加入該專案 `.gitignore`（不上 git，僅供本機暫存，腳本自動處理）

---

## 寫入規則（agent 主動觸發）

**觸發時機：**

- 當 agent 被要求審核程式碼（如 code review）或在協助實作過程中發現不符 PrimeVue 規範的項目時（包含：色彩寫死 HEX 值、`pt` key 非 camelCase、未使用 design token、使用 `!important` 等）
- 用戶說「先記下來」、「記一下」等指令

**操作（依觸發模式不同，權限不同）：**

- **主動觸發模式**（本節）：僅寫入 `## 未改善` 區塊，不移動或刪除任何項目
- **互動模式**（見「檢查觸發時機」節）：用戶逐條確認後，方可移動至 `## 已改善` 或刪除

**格式：**

```
- [ ] [auto] {說明}（{YYYY-MM-DD}）   ← agent 自動記錄
- [ ] [user] {說明}（{YYYY-MM-DD}）   ← 用戶要求記錄
```

---

## 檢查觸發時機（互動式，需用戶主動啟動）

### 情境 1：逐條處理

用戶打開檔案、逐條與 agent 討論時：

- 確認已修正 → 改為 `[x]`，移至 `## 已改善`，補上改善日期
- 確認暫不處理 → 維持原樣

### 情境 2：批次檢查

用戶說「檢查 checklist」時：

- agent 逐條列出 `## 未改善` 內容
- 與用戶確認每條狀態：已修正 / 問題已消失 / 暫緩
- 依用戶確認結果移至已改善或刪除（由用戶決策，agent 執行）

---

## 檔案結構範例

```md
# PrimeVue 改善清單

## 未改善

- [ ] [auto] `Button.vue` 色彩寫死 `#3B82F6`，應改用 `var(--p-blue-500)`（2026-05-22）
- [ ] [user] `DataTable.vue` 嵌套層數過多，考慮拆子組件（2026-05-22）

## 已改善

- [x] [auto] `Form.vue` pt key 使用 kebab-case，已統一為 camelCase（改善：2026-05-20）
```

---

## 已改善格式

```
- [x] [auto|user] {原說明}（改善：{YYYY-MM-DD}）
```

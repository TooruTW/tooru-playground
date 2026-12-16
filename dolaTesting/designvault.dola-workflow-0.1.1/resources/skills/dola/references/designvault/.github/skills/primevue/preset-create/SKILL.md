---
name: preset-create
description: "引導使用者從零建立第一份 PrimeVue v4 Theme Preset（definePreset）。根據專案 design token 與選定的 base theme，產出可直接使用的 preset 檔案。"
caller: primevue-assistant
---

# preset-create

> 完整問答流程、腳本指令、Token 覆寫規則、三層級驗證與 Unstyled 確認流程見 [SKILL-DETAIL.md](./SKILL-DETAIL.md)，**執行前必須先讀取**。

一次性工作流，建立 PrimeVue v4 `definePreset()`。

## 前置條件

確認專案已安裝 Vue 3、PrimeVue v4、@primeuix/themes；未滿足則停止。

執行開始時透過 `lookup-primevue` skill 查詢 PrimeVue v4 Styled Mode 文件。

## 輸入契約

- `project`：已滿足前置條件的專案根目錄
- `design_tokens`：optional，可用於批量導入的 token JSON 檔案

## 輸出契約

- `preset_file`：`createPreset.mjs` 產出的 `definePreset()` 檔案，已注入 main.js（與 router.js，若多主題）
- 降級行為：前置條件未滿足時不產出檔案，回報缺少的相依套件

## 執行步驟（詳細說明見 SKILL-DETAIL.md）

| 步驟 | 說明 |
|------|------|
| Step 1 | 問答收集：Q1 前後台 → Q1-b Router → Q2 入口 JS → Q3 base theme（含 Unstyled 二次確認） |
| Step 2 | 產出 preset 檔案（必須用 createPreset.mjs 腳本，禁止手動建立）；Q3=Unstyled 跳過 |
| Step 3 | 注入設定：main.js（必要）+ router.js（多主題時）；Q3=Unstyled 用 `unstyled: true` |
| Step 4 | 驗證迴圈：4-1 確認渲染 → 4-2 三層級 Token 測試（primitive/semantic/components）→ 4-3 還原 |
| Step 5 | 批量導入 Design Tokens（偵測 token JSON 檔案，使用 preset-update skill）；Q3=Unstyled 跳過 |

## 驗收條件

- 0/1：preset 檔案是否用 `createPreset.mjs` 產生，而非手動建立
- 0/1：是否完成三層級 Token 驗證（primitive/semantic/components）
- 0/1：Q3=Unstyled 時是否正確跳過對應步驟

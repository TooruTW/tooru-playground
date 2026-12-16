---
name: vite-storybook-setup
description: Vite + Vue 專案整合 Storybook——安裝、掃描元件、生成 stories、設定與靜態部署。設定 Storybook、掃描元件或排除問題時使用。
caller: la-implementer
license: MIT
metadata:
  author: Anonymous
  version: "2.9"
---

# vite-storybook-setup

Vite + Vue 專案的 Storybook 建置與部署設定入口，涵蓋初始化、元件掃描自動生成故事、故事撰寫規範、固定覆蓋層／mock 驗收與靜態產出。

## 何時用

- 新專案要加入 Storybook，安裝後要自動發現所有元件目錄、生成 stories 並啟動展示
- Storybook 設定跑不起來或需要升級
- 需要撰寫或補充 `.stories.ts` 元件故事
- 要將 Storybook 靜態部署（CI/CD 或手動）
- 要在目標專案的 App 內新增一個可以直接開啟 Storybook 的按鈕／連結

## 快速判斷

- 安裝、初始化、加入 Storybook → `install`（含前置偵測與版本驗證）
- 掃描、自動生成、同步展示、scan → `scan`（全元件覆蓋驗證）
- 寫故事、stories、元件文件 → `story`
- 部署、build、CI → `deploy`（選用）
- 按鈕、連結、App 內開啟 Storybook → `link`（選用，App 內進入點）

## 輸入契約

- `mode`: `enum(install/scan/story/deploy/link)`，optional；未提供時依關鍵字自動判斷
- `projectPath`: `string`，optional；預設目前工作目錄

## 輸出契約

- 格式：依 `mode` 產出對應結果，`status` 為 `done` | `error`
- 必要欄位：`install` 附 `configFiles`；`scan` 附 `storyFiles` 與生成/跳過/排除/未歸類四類數量；`deploy` 附 `buildOutput`
- 降級行為：`scan` 出現未歸類元件、build 有 error，或未完成瀏覽器逐一掃描驗收時，`status` 一律回報 `error`

## 驗收條件

- 0/1：`install` 前是否先偵測專案語言（TS/JS）才決定設定檔副檔名
- 0/1：`scan` 完成後是否輸出四類數量且未歸類為 0
- 0/1：`scan` 是否完成 build 驗證與瀏覽器逐一掃描才算完成，未做視為未完成

## 詳細說明

- 完整步驟、跨專案預檢、手寫組合樣板 (Showcase)、統一下子分類、Router 與頁面 context、雙語標題、部署規則與常見錯誤排除：`SKILL-DETAIL.md`

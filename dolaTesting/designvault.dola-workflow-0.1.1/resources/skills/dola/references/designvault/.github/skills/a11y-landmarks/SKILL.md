---
name: a11y-landmarks
description: |
  掃描目標專案目錄，依 WCAG 2.2 AA 標準自動注入無障礙定位點（導盲磚）、
  語意 HTML landmark 與 accesskey（u/c/z）。
license: MIT
caller: la-implementer
metadata:
  author: Anonymous
  version: "1.0"
---

## 觸發時機

需要注入無障礙定位點、語意 HTML landmark 與 accesskey 時

定位點／Access Key 的 id、放置位置與範本只在本 skill 定義；`a11y` 修復批次中的 TW-01／TW-02 一律交本 skill。

## 步驟

1. 確認目標目錄（驗證路徑存在且有讀寫權限）
2. 掃描所有 HTML / Vue / Nunjucks 檔案
3. 分析現有結構（語意元素、accesskey、skip-link）
4. 規劃注入點（> 放置規則見 SKILL-DETAIL.md §1）
5. 使用者確認後執行（或 --dry-run 僅顯示）
6. 產出修改清單，提示執行 `/a11y` 驗證

## 輸入契約

- projectPath: string，required，目標專案目錄路徑
- dryRun: boolean，optional，預設 false，true 時僅顯示計畫不修改檔案
- level: enum(A / AA)，optional，預設 AA

## 輸出契約

- 格式：修改摘要（filesModified、landmarksAdded、accesskeysAdded、summary）
- 必要欄位：filesModified（已修改檔案清單）、landmarksAdded（新增 landmark 數量）
- 降級行為：定位點已存在時跳過不重複加入；找不到 HTML/Vue/Nunjucks 檔案時回報「無可注入目標」，不修改任何檔案

## 驗收條件

- 0/1：三個 accesskey 定位點（u/c/z）是否都放在對應區塊內部最前面
- 0/1：`--dry-run` 模式是否只顯示計畫、未修改任何檔案
- 0/1：已存在定位點的頁面是否跳過而非重複注入

> HTML 範本、Vue 範本、skip-link CSS、ARIA 角色表見 SKILL-DETAIL.md

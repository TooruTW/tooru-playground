---
name: demo-html-admin-reference
description: 已併入 admin-html-generator-kit 的過渡相容入口。保留 tender admin contract 說明，供舊流程導向新 canonical source。
license: MIT
caller: demo-html-generator
metadata:
  author: GitHub Copilot
  version: "1.1"
---

> Deprecated alias only: 本 skill 已併入 `admin-html-generator-kit`。新流程應直接讀取 `.github/skills/admin-html-generator-kit/SKILL.md`；本檔只保留舊流程轉址與歷史對照，不再承載獨立標案後台生成功能。

## 觸發時機

- 只有在舊文件、舊 prompt 或歷史流程仍指向本 skill 時，作為轉址入口使用

## 輸入

- `requirement`、`pageType`、`sections`、`components`、`dataFields`
- 可選的替代參考檔路徑；未提供時使用內建 tender admin reference

## 輸出

- 導向 `.github/skills/admin-html-generator-kit/SKILL.md` 的 canonical 入口說明
- 必要時提供歷史 reference 對照位置

## 步驟

1. 優先改讀 `.github/skills/admin-html-generator-kit/SKILL.md` 作為 canonical source。
2. 若舊流程仍由本 skill 進入，再讀 `references/tender-admin-reference.html` 作為歷史對照參考（> 細節見 SKILL-DETAIL.md §1）
3. 後續所有 runtime contract、組頁規則、generated artifacts 與 SA 使用方式，一律以 `admin-html-generator-kit` 為準
4. 僅在需要理解舊 reference 節點時，才回讀本 skill 的 SKILL-DETAIL.md

> 範本節點、頁型對照與邊界條件見 SKILL-DETAIL.md

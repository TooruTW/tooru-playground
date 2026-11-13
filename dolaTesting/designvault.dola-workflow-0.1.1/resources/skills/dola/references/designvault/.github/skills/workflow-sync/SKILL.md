---
name: workflow-sync
description: Git push 前的 OpenSpec 健康檢查——掃描孤兒 changes、spec drift 與過時的 WORKFLOW.html 清單，自動修正可機械化項目，對需要人工決策的項目逐一詢問。Push 前可能存在 OpenSpec 漂移時使用。
caller: dola
license: MIT
metadata:
  author: Anonymous
  version: "1.0"
---

# workflow-sync

Git push 前的 openspec 健康檢查入口，負責掃描孤兒 changes、spec drift 與 WORKFLOW.html drift，能自動修的先修，需要決策的逐項詢問。

## 何時用

- 使用者說完成了、要 push、可以推了
- 懷疑 openspec 狀態和實際 repo 有 drift 時

## 快速判斷

- 掃描三區塊：孤兒 changes、spec drift、WORKFLOW.html drift
- `mode: "preview" | "auto-fix"`：預覽修正，或直接套用可機械化修正
- 自動修：spec drift、WORKFLOW skills/changelog drift
- 人工決策：孤兒 changes 的 archive / WIP / skip
- 全部乾淨才回覆「可以 push」

## 輸入契約

- `mode`: `enum(preview/auto-fix)`，optional；`preview` 需使用者確認才套用，`auto-fix` 直接套用機械化修正
- `autoFix`: `boolean`，optional，deprecated；`true` 等同 `mode: "auto-fix"`

## 輸出契約

- 格式：健康報告 + 修正摘要，`status` 為 `healthy` | `fixed` | `needs-input`
- 必要欄位：`orphanChanges`、`specDrifts`、`workflowDrifts` 三個清單
- 降級行為：三區塊皆為 0 時直接回報「可以 push」並結束；孤兒 changes 一律逐一詢問，不自動 archive

## 驗收條件

- 0/1：是否掃描孤兒 changes、spec drift、WORKFLOW.html drift 三區塊且不遺漏
- 0/1：spec drift 與 WORKFLOW.html drift 是否自動修正，孤兒 changes 是否逐一詢問而非自動處理
- 0/1：全部乾淨才回覆「可以 push」，否則列出待處理項目

## 詳細說明

- 完整 I/O、五步流程、修正規則與邊界條件：`SKILL-DETAIL.md`

---
name: dola-intake
description: 將模糊、跨域或大量上下文需求整理成 Design Control Packet，讓 /dola 能以低成本、安全且可續接的方式正式路由。Use when user input is unclear, multi-domain, cross-platform, or authorization-sensitive.
caller: dola
license: MIT
metadata:
  author: design-team
  version: "1.0"
---

# dola-intake

低成本前置分流入口。只整理需求，不執行任務。

## 何時用

- 使用者需求模糊或資訊很多
- 無法判斷要走設計、前端、a11y、OpenSpec、repo hygiene 或文件流程
- 需要跨 Copilot / Codex / Claude / Gemini 續接
- 需要先確認 evidence mode 或 authorization

## 輸入契約

- `request`: 使用者原始需求
- `context`: 已提供的截圖、URL、repo 路徑、Figma 或文件摘要，optional

## 輸出契約

- 格式：Design Control Packet
- 權威模板：`.github/agents/dola/DESIGN-CONTROL-PACKET.md`
- 必須包含：Request Type、Facts、Assumptions、Unknowns、Route、Permission Gate、Next Step

## 驗收條件

- 0/1：是否沒有直接執行任務
- 0/1：是否區分 Fact / Assumption / Unknown
- 0/1：是否只選一個下一步
- 0/1：是否標示授權狀態

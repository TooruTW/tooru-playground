---
name: conventions
description: "DesignVault 專案慣例。文件語言、commit 格式、需求撰寫規範。"
---

# 專案慣例（Project Conventions）

## 適用時機

- 撰寫文件或 commit message 時
- 建立 OpenSpec artifacts 時
- 命名檔案或目錄時

## 語言

- **所有 artifact 一律繁體中文**：proposal / design / tasks / spec / 報告

## Commit 格式

Conventional Commits：

- `feat:` 新功能
- `fix:` 修正
- `docs:` 文件
- `chore:` 維護

## Requirement 撰寫

- 使用 `SHALL` / `MUST`（RFC 2119）
- 每條 Requirement 必須附帶至少一個 `#### Scenario:` 作為驗收標準

## Delta 格式

變更提案使用標記：

- `ADDED` — 新增
- `MODIFIED` — 修改
- `REMOVED` — 移除

## 報告存放

所有檢查報告存放至 `output/checkpoints/`
命名規約：`YYYY-MM-DD_<change-name>_<check-type>.md`

## 來源

- 權威來源：`.agents/skills/designvault-constraints/SKILL.md`
- 共用決策規則：`.github/AI-RULES.md`
- 規格治理：`openspec/config.yaml`

---
name: repo-hygiene
description: 不定期檢查並維護 repo 衛生狀態，掃描垃圾檔、重複產物、忽略規則 drift 與可安全清理的建置輸出；可先做 scan，再在使用者確認後執行機械化清理。使用者要求清理、檢查重複檔、定期維護或進行 repo 衛生審查時使用。
caller: dola
license: MIT
metadata:
  author: Anonymous
  version: "1.0"
---

# repo-hygiene

Repo 衛生檢查入口，先掃描垃圾檔、重複產物、忽略規則 drift 與可安全清理項，再區分成可直接修與需人工確認兩類。

## 何時用

- 使用者說清理垃圾檔、重複檔、repo cleanup、不定期維護
- 準備交付、整理工作區、減少 build 產物噪音
- 懷疑 `.gitignore` 漏規則或建置輸出混入版本控制

## 快速判斷

- 模式：`scan` 或 `fix`
- 可直接修：忽略規則補強、空資料夾、可重建建置輸出、模板殘留文件
- 需人工確認：內容相近但語義未明的重複文件、權威來源不清的規則分叉
- 完成後必須回報：`safe_to_delete`、`manual_review`、`ignore_updates`、`validation`

## 輸入契約

- `mode`: `string`，required；`scan` | `fix`
- `targets`: `string[]`，optional；指定掃描資料夾，未指定則掃整個 workspace
- `autoFixSafeItems`: `boolean`，optional；預設 `false`，須使用者明確同意才執行 fix

## 輸出契約

- 格式：三段報告 `safe_to_delete` / `manual_review` / `ignore_updates`，另附 `status`（clean/fixed/needs-review）
- 必要欄位：每筆項目附 `path`、`reason`；`manual_review` 另附 `risk`、`next_step`
- 降級行為：無法判定的項目一律歸入 `manual_review`，不得猜測刪除

## 驗收條件

- 0/1：輸出是否明確分成三類，不混雜
- 0/1：`mode = fix` 時是否只自動修正機械化且低風險的項目
- 0/1：修正後是否至少執行一項可觀測驗證（如 `git status --short`）

## 詳細說明

- 完整 I/O、分類規則、風險邊界、驗證流程與報告格式：`SKILL-DETAIL.md`

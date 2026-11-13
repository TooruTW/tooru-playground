---
name: scan
disable-model-invocation: true
argument-hint: "[path] [--standard tw|wcag|all] [--level A|AA|AAA] [--criteria ids]"
description: a11y 的底層掃描模組；依網站無障礙規範 115.05（數位發展部，依 WCAG 2.2）與台灣驗收慣例 TW-01～TW-06，以靜態分析加 Playwright runtime 驗證掃描 HTML／Vue／React／Next.js。由 /a11y 載入，沒有獨立指令。
---

# a11y-scan — 自動掃描

**Last Updated:** 2026-11-06

完整流程見 [SKILL-DETAIL.md](./SKILL-DETAIL.md)，不需每次整份讀完；先依 `standard`、`criteria`、是否需要 runtime 驗證，只讀對應段落與 references。參數語意、報告格式與修復批次以 [../UNIFIED-ENTRY.md](../UNIFIED-ENTRY.md) 為準。

## 何時用

- `/a11y` 的 [S]／[F]／[G] 任一模式需要掃描本機路徑時，由入口載入

## 輸入契約

- `path`: `string`，optional；未提供時掃描預設前端目錄
- `standard`: `tw | wcag | all`，optional；預設 `tw`（`all` 為 `tw` 的別名）
- `level`: `A | AA | AAA`，optional；預設 `AA`，只過濾報告範圍
- `criteria`: `string`，optional；逗號分隔的成功準則 ID

## 輸出契約

- 格式：Markdown 報告，格式見 `UNIFIED-ENTRY.md` Step 3
- 必要欄位：`scope`、`standard`、`level`、`coverage`、`results`
- 來源在 `lib/`、`vendor/` 等第三方檔案的失敗項另列「第三方問題」，歸類見 `UNIFIED-ENTRY.md` Step 3；有預覽網址時的合併掃描見 Step 2
- 失敗項必須包含：台灣檢測碼、成功準則編號、`problem`、`repair_type`、`severity`、`next_step`

## 執行步驟

1. 解析 `path`、`standard`、`level`、`criteria`，只讀對應的規則檔條目與 references
2. 完成 Step 3a 靜態分析，逐條輸出判定，不可只讀檔不下結論
3. 緊接執行 Step 3b runtime 驗證（axe-core、computed style、Tab 序列等）
4. 3a 與 3b 都完成後才產出報告
5. 修復與重掃依 `UNIFIED-ENTRY.md` Step 4–5，重掃只做一次

## 驗收條件

- 0/1：是否同時完成 3a 靜態分析與 3b runtime 驗證
- 0/1：色彩對比是否透過 runtime computed style 判定，而非只靠靜態分析
- 0/1：失敗項是否先列台灣檢測碼、再列成功準則，並帶出修復類型、嚴重度與下一步

## 錯誤規則

- 禁止只回傳 scan failed 或環境不足；必須指出失敗節點、可能原因，以及是降級為僅靜態分析還是直接中止

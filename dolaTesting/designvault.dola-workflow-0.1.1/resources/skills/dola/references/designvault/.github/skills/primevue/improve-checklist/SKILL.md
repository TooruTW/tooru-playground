---
name: improve-checklist
description: 記錄 PrimeVue 實作中不符合規範或待改善的項目，寫入 develop-note/improve-checklist.md 供日後審核與清帳使用。使用者說「記下來」、「待改善」、「技術債」，或要求檢查／審核既有 checklist 時使用。
caller: primevue-assistant
applyTo: ["記下來", "記一下", "先記下", "先不改", "待改善", "技術債", "記錄.*問題", "記錄.*待改", "加入.*清單", "檢查.*checklist", "檢查.*清單", "查看.*改善", "審核.*清單", "code review"]
patterns: ["這個.*記下來", "把.*記到.*清單", "這個.*先不改", "把.*加入.*清單", "查看.*待改善"]
---

# improve-checklist SKILL

> 完整寫入規則、檔案結構、互動模式（逐條/批次）見 [SKILL-DETAIL.md](./SKILL-DETAIL.md)，**執行前必須先讀取**。

## 檔案路徑

`{專案根目錄}/develop-note/improve-checklist.md`（不存在時執行 `createCheckLisk.mjs` 初始化）

## 寫入格式

```
- [ ] [auto] {說明}（YYYY-MM-DD）   ← agent 自動記錄
- [ ] [user] {說明}（YYYY-MM-DD）   ← 用戶要求記錄
```

## 輸入契約

- `note`：要記錄的問題或待改善說明
- `source`：`auto`（agent 自動偵測）或 `user`（使用者明確要求）

## 輸出契約

- 在 `develop-note/improve-checklist.md` 新增一筆對應格式的條目
- 降級行為：檔案不存在時先執行 `createCheckLisk.mjs` 初始化，再寫入

## 驗收條件

- 0/1：是否寫入正確檔案路徑
- 0/1：條目格式是否符合 `[auto|user] {說明}（YYYY-MM-DD）`
- 0/1：是否正確標示 `auto`/`user` 來源

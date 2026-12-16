---
name: figma-team-member-audit
description: 跨團隊掃描 Figma 帳號成員名單，稽核外部信箱（@gmail.com）與非中文顯示名稱，產出管理總表並支援安全批次移除。
---

## 觸發時機

- 需要盤點或治理組織/個人所屬的所有 Figma 團隊成員名單時
- 需找出使用個人 Gmail 或未依規範設定中文顯示名稱的違規帳號時
- 需要確認管理員在各團隊的權限級別，並執行批次移出違規成員時

## 輸入契約

- `profile`: `string`，optional；opencli 瀏覽器 profile，預設自動偵測已登入 Figma 之工作階段
- `criteria`: `object`，optional；違規判定規則（預設包含 `gmail: true`, `nonChineseName: true`）
- `mode`: `enum(audit, dry-run, execute)`，optional；執行模式，預設 `audit`

## 輸出契約

- 格式：Markdown 查核總表或批次操作結果報告
- 必要欄位：團隊名稱、帳號名稱、信箱、違規條件、管理員權限 (Owner/Editor)
- 降級行為：遇未授權團隊 (HTTP 403) 標記並跳過；遇到非 Owner 團隊標註為「需授權」，不主動執行刪除

## 執行步驟

1. 連線至已登入 Figma 的瀏覽器 Session，取得所有所屬團隊清單（> 見 SKILL-DETAIL.md §1）
2. 批次查詢各團隊成員資料，依規則篩選出外部 Gmail 與非中文名稱帳號（> 見 SKILL-DETAIL.md §2）
3. 比對當前操作帳號在各團隊的管理權限（Owner/Admin vs Editor）（> 見 SKILL-DETAIL.md §3）
4. 產出整合型 Markdown 查核總表，標註可直接處理與需授權團隊（> 見 SKILL-DETAIL.md §4）
5. （可選）經使用者確認白名單後，執行安全 Dry-run 與批次移除（> 見 SKILL-DETAIL.md §5）

## 驗收條件

- 0/1：是否完整掃描全部可存取之團隊並區分違規類別（Gmail vs 非中文）
- 0/1：是否明確標註管理員權限（Owner/Admin vs Editor），避免未授權報錯
- 0/1：執行移除前是否強制進行白名單確認與單向門確認

> 完整 API 腳本、批次執行指令、錯誤處理與範本見 SKILL-DETAIL.md

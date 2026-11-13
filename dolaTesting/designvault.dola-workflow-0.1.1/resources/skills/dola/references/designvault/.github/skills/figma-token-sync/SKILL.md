---
name: figma-token-sync
description: 將 Figma Tokens Studio 的設計系統 Token 同步至 Pencil，讓 Pencil AI 生成的程式碼遵循你的設計規範。觸發時機：每次 Figma token 有更新、或新專案初次設定時。
caller: la-design
---

## 觸發時機

Figma Tokens Studio 的 token 有更新，或新專案第一次建立設計 token 同步管線時。

## 輸入契約

- `tokensJson`: `string`，required；Figma Tokens Studio 匯出的 JSON 路徑，格式須為 W3C DTCG（屬性帶 `$value`/`$type`）
- `targetPath`: `string`，optional；tokens 檔案輸出位置，預設 `config/tokens.json`
- `formats`: `enum(css)`，optional；輸出格式，預設 `css`

## 輸出契約

- 格式：CSS custom properties（`:root { --category-name: value; }`）
- 必要欄位：同步後的 `tokens.json`、生成或更新後的 `src/styles/tokens.css`
- 降級行為：`tokensJson` 非 W3C DTCG 格式（缺 `$value`/`$type`）時停止並提示到 Tokens Studio Settings 修正格式後重新 export；分組層數超過三層或命名含大寫/底線/空格時，先提示違規項目再詢問是否繼續

## 步驟

1. 確認 Figma token 格式、分組層數與命名規則正確（> 細節見 SKILL-DETAIL.md §1）
2. 從 Tokens Studio 匯出 `tokens.json` 到專案根目錄（> 範例見 SKILL-DETAIL.md §2）
3. 安裝 `style-dictionary` 與 `@tokens-studio/sd-transforms`，再執行 build（> 指令與輸出見 SKILL-DETAIL.md §3）
4. 在 Pencil 匯入 `src/styles/tokens.css` 的 CSS variables（> 匯入 prompt 與驗收見 SKILL-DETAIL.md §4）
5. 驗證生成程式碼使用 `var(--*)`，並依後續更新流程維護同步（> 更新流程、規則檢查與排錯見 SKILL-DETAIL.md §5）

## 驗收條件

- 0/1：`tokensJson` 是否確認為 W3C DTCG 格式（含 `$value`/`$type`）才繼續
- 0/1：分組層數與命名規則違規時是否先提示再詢問是否繼續
- 0/1：生成的 Pencil 程式碼是否使用 `var(--*)` 而非寫死數值

> JSON 範例、Style Dictionary 指令、Pencil 匯入 prompt、設計規則檢查表與常見問題見 SKILL-DETAIL.md

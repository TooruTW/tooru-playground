---
name: designvault-constraints
description: 套用 DesignVault 專案約束、技術選擇、設計 token、輸出規則與行為邊界。
---

# 專案硬性約束 (DesignVault Constraints)

**Last Updated:** 2026-10-16

所有 Agent 在執行任務時，必須遵守以下硬性約束。

本檔只定義專案硬性約束，不定義 Ponytail 決策規則、Agent 路由或 handoff；那些內容分別以 `.github/AI-RULES.md` 與 `.github/agents/HIERARCHY.md` 為準。

## 1. 技術棧

下列為 **DesignVault 本體與新建專案的預設**。**目標專案優先原則**：外部既有專案以目標專案已確立的技術選型為準（框架、UI 元件庫、CSS 方案、程式語言含 TS／JS；舊案 Bootstrap 5 + Gulp 4 亦屬此例，不遷移）：未經要求不得安裝、導入、移除或遷移，證據矛盾時依 §4 詢問；不豁免 a11y、§2 與 §6。判定依據見 `openspec/specs/tech-stack/spec.md`「目標專案既有技術棧優先於 DesignVault 預設」。
- **Frontend Framework**: Vue 3 (Composition API, `<script setup>`)
- **Build Tool**: Vite
- **CSS Framework**: Tailwind CSS v4
- **UI Component Library**: PrimeVue 4
- **Animation**: GSAP
- **Accessibility Standard**: WCAG 2.2 AA
- **Design Tool**: Figma

## 2. 設計令牌

**適用前提**：目標專案使用 Tailwind 或 PrimeVue（本體與新建專案視為使用）才套用下列規則，且引用的變數須已在目標專案定義，未定義時回報或詢問；兩者皆未使用時沿用目標專案既有變數，不導入 DesignVault 命名。所有文字 ≥ 12px 與 WCAG 2.2 AA 對比一律適用。細則見 `openspec/specs/design-tokens/spec.md`「DesignVault 令牌規則的適用前提」。
- 色彩使用 CSS 變數（`var(--color-*)`），不得寫死 HEX / RGB；CTA 主按鈕使用 `--color-brand-primary`。
- 間距使用 Tailwind utilities 或 `var(--spacing-*)`，margin／padding 為 4px 的倍數。
- 圓角僅允許 `4px` / `8px` / `16px` / `9999px`；陰影使用設計系統定義的 token。
- 字體大小使用 `var(--typography-size-*)`，字重使用 `var(--typography-weight-*)`。
- arbitrary value（如 `p-[16px]`）的可用邊界與分類判斷見 `.github/skills/tailwind-arbitrary-values/SKILL-DETAIL.md`；本檔不維護分叉版本。

## 3. 語言與格式

- 文件 artifact 一律使用繁體中文。
- Commit 使用 Conventional Commits。
- 程式碼語言保持與現有檔案一致。

## 4. 輸出規則

- 接收任務後直接輸出，不寫前言。
- 局部修改時可使用 `// ... [unchanged code]`。
- 缺少先決條件或輸入時，只用單一句子詢問。

## 5. 模型與上下文

- 預設將常規任務路由到 <= 1x 的中階模型。
- 升級高階模型時，必須明確標註範圍。
- 絕對禁止使用地端模型（如 Ollama）。

## 6. 行為紅線

- Ponytail 極簡實作規則統一以 `.github/AI-RULES.md` 為準，本檔不維護分叉版本。
- 修改前先讀取現有檔案，理解上下文。
- 不解釋程式碼邏輯（除非明確追加 `?explain`）。
- 不將大型檔案完整讀入 context；必須縮小範圍。
- 不替設計師做最終決策；提供選項與分析。
- 不直接呼叫外部 API。
- **DesignVault 本身預設唯讀**：DesignVault 是共用工具箱，使用者透過它去修改其他路徑的專案；在其他專案路徑執行任務時，不得順帶修改 DesignVault 本身（skill、agent、規範、腳本、文件等）。只有使用者明確要求調整 DesignVault 本身時才能寫入。若任務執行中發現需要調整 DesignVault 才能完成，必須先停下並回報給使用者，不得靜默修改。

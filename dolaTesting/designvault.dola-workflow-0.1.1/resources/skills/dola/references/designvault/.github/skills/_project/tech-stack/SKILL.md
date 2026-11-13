---
name: tech-stack
description: "DesignVault 技術棧約束的執行入口。版本與項目本身以 .agents/skills/designvault-constraints/SKILL.md 為唯一真相來源。"
---

# 技術棧約束（Tech Stack Constraints）

## 適用時機

- 選擇框架或工具時
- 新增套件依賴時
- 架構決策時

## 硬約束（不可替換）

技術棧項目與版本號一律現讀 `.agents/skills/designvault-constraints/SKILL.md` §1「技術棧」，本檔不複寫。

本檔先前維護一份完整副本，2026-07-30 的 Tailwind 版本遷移只更新了 `openspec/specs/`，這份副本留在舊版本，成為 `la-quality` 拿舊清單驗新產出的來源之一。副本已移除，`e2e/validate-fact-ownership.js` 會擋下重新寫回版本號的變更。

## 舊案維護

- **Bootstrap 5 + Gulp 4**：屬目標專案優先原則的特例，維持現狀，不遷移

## 產出格式

DesignVault 本體與新建專案（採預設技術棧）的新 Vue 組件格式如下；外部既有專案依 `.agents/skills/designvault-constraints/SKILL.md` §1 目標專案優先原則，沿用目標專案的語言、UI 元件庫與 CSS 方案：

```vue
<script setup>
// Composition API
</script>

<template>
  <!-- PrimeVue components + Tailwind utilities -->
</template>

<style scoped>
/* CSS variables from tokens.css */
</style>
```

## 來源

- 技術棧唯一真相來源：`.agents/skills/designvault-constraints/SKILL.md`（`.github/AI-MANIFEST.md` 權威順序第 2）
- 共用決策規則：`.github/AI-RULES.md`
- 變更治理：`openspec/specs/tech-stack/spec.md`

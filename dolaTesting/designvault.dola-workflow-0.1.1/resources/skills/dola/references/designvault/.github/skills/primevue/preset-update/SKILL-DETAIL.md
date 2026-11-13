---
name: preset-update
description: "針對現有 PrimeVue v4 Theme Preset 進行主題色修改。定向更新指定 token，並驗證無寫死色彩值。"
---


## 職責

修改現有 preset 中的主題色，包含：

- 定位目標 token key
- 更新色彩值
- 驗證符合團隊規範（無寫死 HEX、使用 `var(--color-*)` 或 `var(--p-*)`）

---

## 參考資料

- 專案 design tokens：`openspec/specs/design-tokens/spec.md`
- PrimeVue v4 Styled Mode：透過 MCP 或 fetch `https://primevue.org/llms/pages/styled.md`
- 團隊規範：`primevue-assistant.agent.md` 的「團隊規範」區塊

---

## Token 架構與引用鏈

PrimeVue v4 的 token 解析鏈為：

```
primitive → semantic.primary（色票）→ semantic.colorScheme（語意角色）→ components
```

> ⚠️ **Common Pitfall**：修改前必須先確認原始 preset 的定義方式是 direct value 還是 colorScheme。
> 結構不一致時，覆寫會被忽略。

> 💡 **單次連續執行**：區塊 1、2、3 在同一次執行內依序完成，不拆成多段對話。
> 以 todo 清單（區塊與子步驟）與 `primitive.json`、`semantic.json` 兩個中間檔案追蹤進度；區塊間交接物是檔案，不是對話摘要。
> 控制 context 的方式是不重讀原始 Figma JSON：1-2 拆出兩份 JSON 後，後續區塊只讀這兩份檔案。
> 既有的硬停止維持不變：1-1 色值不可解析時停止並提示使用者；Token 解析鏈結構不一致時停止回報、不覆寫。

---

## 區塊 1：前期設置 — primitive token 注入

### 1-1 前置：解析 Figma 輸出 JSON

接收用戶提供的 Figma plugin 匯出 JSON，格式不固定，需先判斷可用性：

**判斷是否可解析（有色值）**

- ✅ 可解析：每個色彩條目含有 `hex`、`hex8` 或 `value`（`#` 開頭字串）
- ❌ 不可解析：只有名稱 / token，無實際色值（如 `styles.colors[]` 只含 `name`、`token`、`type`）

若不可解析 → 停止，提示用戶：

> 「無法從此 JSON 取得色值，請提供以下其中一種後再繼續：
>
> 1. 簡單 JSON：`{ "color01/100": "#e5effb", ... }`
> 2. Markdown 表格：`| color01/100 | #e5effb |`
> 3. 重新用能輸出色值的 Figma plugin 匯出」

---

### 1-2 分類：拆出 primitive.json 與 semantic.json

從 Figma JSON 提取色彩並分類為兩份輸出：

| 判斷條件                                 | primitive.json | semantic.json |
| ---------------------------------------- | -------------- | ------------- |
| 名稱含 `/`（色族/shade）                 | ✅             | —             |
| `white` / `black`                        | ✅             | ✅ 都放       |
| 語意詞（text、danger、success、link 等） | —              | ✅            |

**取值優先順序**：`hex`（opacity=1）→ `hex8`（opacity<1）→ `value`（`#` 開頭）

**輸出格式**（兩份都要符合）：

```json
{
    "white": "#ffffff",
    "gray": { "100": "#f8f9fa", "900": "#212529" },
    "color01": { "100": "#e5effb", "900": "#01223e" }
}
```

> `semantic.json` 此步驟僅產出，留給區塊 2 使用，不在此執行。

---

### 1-3 注入：執行 updateToken.mjs

以 `primitive.json` 執行腳本：

```bash
node .github/skills/primevue/preset-update/updateToken.mjs \
  --file <tokens.js 路徑> \
  --input <primitive.json 路徑>
```

**結果處理：**

| 結果                           | 動作                                                          |
| ------------------------------ | ------------------------------------------------------------- |
| ✅ 成功                        | 完成，進入區塊 2                                              |
| ❌ key 衝突（頂層 key 已存在） | 改用直接修改 tokens.js（補寫至 `primitive` 區塊內對應色族下） |
| ❌ 格式驗證失敗                | 檢查是否混入 token 引用格式（`{...}`）或陣列，修正後重跑      |

---

## 區塊 2：執行修改 — semantic 注入

**輸入來源**：區塊 1 產出的 `semantic.json`（含語意色 hex 值）與已注入的 primitive tokens。

---

### 2-1 semantic.primary — 色票層

決定哪個 primitive 色族作為 primary（主品牌色），以 token 引用格式整組寫入：

```js
semantic: {
  primary: {
    50:  '{colorXX.50}',
    100: '{colorXX.100}',
    // ... 到 950
    950: '{colorXX.950}',
  }
}
```

- `colorXX` 替換為對應的 primitive 色族 key（如 `color01`）
- 至少填 3 個 shade（建議包含 100 / 500 / 900），不需完整覆蓋 50–950

---

### 2-2 semantic.colorScheme.light — 語意角色層

以 `semantic.json` 為依據，將語意色注入 `semantic.colorScheme.light`：

**取值規則（優先順序）**：

1. **有對應 primitive** → 用 token 引用 `'{primitiveKey.shade}'`
2. **無對應 primitive** → 允許直接寫 hex，但需加註

> ⚠️ **直接寫 hex 提示**：此值無對應 primitive token，日後難以統一維護。
> 建議評估是否補建 primitive 色族後再引用。

**注入範例**：

```js
semantic: {
  colorScheme: {
    light: {
      primary: {
        color:        '{color01.500}',   // 有 primitive，用引用
        hoverColor:   '{color01.600}',
        activeColor:  '{color01.700}',
        inverseColor: '#ffffff',          // 無對應 primitive，允許 hex ⚠️
      },
      // 自訂語意角色（來自 semantic.json）
      danger:  { color: '{colorXX.500}' },  // 若有對應 primitive
      link:    { color: '#115fd4' },         // 無對應 primitive，允許 hex ⚠️
      surface: {
        0:   '#ffffff',
        500: '{gray.500}',                   // 引用 gray primitive
      }
    },
    dark: {
      // 目前僅預留，暫不填值
    }
  }
}
```

---

### 附：extend / directives

> 進階用法，不在本 skill 範疇內，需要時請自行參考 PrimeVue 官方文件。

---

## 區塊 3：後期驗證

### 3-1 Semantic 引用優先性掃描

**目的**：確認 semantic 層的色值有在 primitive 存在對應時使用引用，而非寫死 hex。

**掃描範圍**：`semantic.primary`、`semantic.colorScheme.light`、`semantic.colorScheme.dark`

**步驟**：

1. 列出所有 `primitive` 頂層 key（如 `color01`、`gray`、`white`）
2. 逐一檢查 semantic 區塊每個葉節點值：

| 值格式              | primitive 有對應色族？ | 結果                                   |
| ------------------- | ---------------------- | -------------------------------------- |
| `'{xxx.yyy}'`       | —                      | ✅ 合規，引用格式                      |
| `#hex` / `rgb(...)` | 否                     | ⚠️ 允許，但需加 `// no-primitive` 標注 |
| `#hex` / `rgb(...)` | 是                     | ❌ 違規，應改為引用                    |

**輸出**：分三類列出結果，含完整路徑，例如：

```
❌ semantic.colorScheme.light.primary.hoverColor: '#3b82f6'（primitive.color01 存在，應改為 '{color01.400}'）
⚠️ semantic.colorScheme.light.link.color: '#115fd4'（無對應 primitive）
✅ semantic.primary.500: '{color01.500}'
```

---

### 3-2 診斷 Dialog 浮層元件

**目的**：在瀏覽器中即時確認所有 token 是否正確注入與解析。

**元件來源**：`.github/skills/primevue/preset-update/TokenDebugPanel.vue`（已內建，直接複製使用）

**步驟**：

1. 將 `TokenDebugPanel.vue` 複製至目標專案的 `src/components/`
2. 確認第 3 行 import 路徑對應實際的 `tokens.js` 位置（預設為 `../../backStage/tokens.js`）
3. 在 `App.vue` 加入引用：

```vue
<script setup>
import TokenDebugPanel from "@/components/TokenDebugPanel.vue";
</script>

<template>
    <!-- 原有內容 -->
    <TokenDebugPanel />
</template>
```

4. 啟動 dev server，瀏覽器右下角出現「🎨 Token Debug」按鈕即代表正常運作

**三個 Tab 說明**：

| Tab               | 顯示內容                                              |
| ----------------- | ----------------------------------------------------- |
| 色彩群組          | `semantic` 頂層色族（`color01`、`gray` 等）的色塊預覽 |
| colorScheme.light | 每個語意角色的 raw 值 + resolved 色（含色塊）         |
| Broken Refs       | 無法解析的引用，數量以紅色 badge 標示                 |

> ⚠️ **驗證完畢後必須清除**：
>
> 1. 刪除 `src/components/TokenDebugPanel.vue`
> 2. 移除 `App.vue` 中的 import 與 `<TokenDebugPanel />` 標籤
>
> 此元件為一次性診斷工具，不得留在正式環境。

---

### 3-3 improve-checklist 自動寫入

**觸發時機**：3-1 掃描完成後，若存在 ⚠️（允許但無 primitive）項目，**不詢問，直接寫入**。

**流程**：

1. 呼叫 `improve-checklist` skill（位於 `.github/skills/primevue/improve-checklist/SKILL.md`）
    - skill 會自動處理檔案初始化（`develop-note/improve-checklist.md` 不存在時執行 `createCheckLisk.mjs`）
2. 將每個 ⚠️ 項目以 `[auto]` 格式寫入 `## 未改善` 區塊：

```
- [ ] [auto] 補建 primitive：{完整路徑}（目前寫死值：{hex}）（{YYYY-MM-DD}）
```

3. 寫入完成後告知用戶已記錄幾筆，並提示可日後透過 `improve-checklist` skill 逐條清帳。

> ❌ 違規項目（有 primitive 仍寫死 hex）**必須先修正**，修正後才進入本步驟。

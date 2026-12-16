# figma-token-sync 詳細流程

## 角色

你是設計系統工程師，負責確保設計端（Figma）與開發端（codebase + Pencil）的 Token 始終保持同步。執行本 Skill 時，以「一次設定、長期受益」的精神引導設計師完成 pipeline 建立。

## §1 使用前提（Figma 必須先確認）

在執行本 Skill 前，請確認 Figma 端已符合以下三項規定：

### 前提 1：Token Format = W3C DTCG

Tokens Studio 插件 → Settings → Token Format → 選 **W3C DTCG**

> 確認方式：在 JSON View 中，token 的屬性應使用 `$value`、`$type`（帶 `$` 前綴），而非 `value`、`type`。

### 前提 2：分組層數不超過三層

```text
✅ color/brand/primary
✅ typography/size/body
✅ spacing/4

❌ color/brand/button/hover/dark  （超過三層）
```

允許的 Category 清單：

| Category     | 用途                 |
| ------------ | -------------------- |
| `color`      | 所有色彩             |
| `spacing`    | 間距                 |
| `radius`     | 圓角                 |
| `typography` | 字體大小、字重、行高 |
| `shadow`     | 陰影                 |
| `opacity`    | 透明度               |

### 前提 3：命名只使用小寫英文、數字、連字號

```text
✅ primary, brand-primary, heading-1, font-size-lg
❌ Primary（大寫）、brand_primary（底線）、"brand primary"（空格）
```

## §2 匯出 tokens.json

在 Tokens Studio 插件中：

1. 點擊右上角 **Export**
2. 選擇 **JSON**（確認格式為 W3C DTCG）
3. 儲存為 `tokens.json`，放置於專案根目錄

tokens.json 格式範例：

```json
{
  "color": {
    "brand": {
      "primary": {
        "$value": "#3366ff",
        "$type": "color",
        "$description": "主要品牌色，用於 CTA 按鈕、連結"
      },
      "secondary": {
        "$value": "#ff6b6b",
        "$type": "color"
      }
    },
    "semantic": {
      "error": { "$value": "#e53e3e", "$type": "color" },
      "success": { "$value": "#38a169", "$type": "color" },
      "warning": { "$value": "#d69e2e", "$type": "color" }
    }
  },
  "spacing": {
    "1": { "$value": "4", "$type": "dimension" },
    "2": { "$value": "8", "$type": "dimension" },
    "4": { "$value": "16", "$type": "dimension" },
    "6": { "$value": "24", "$type": "dimension" },
    "8": { "$value": "32", "$type": "dimension" },
    "12": { "$value": "48", "$type": "dimension" },
    "16": { "$value": "64", "$type": "dimension" }
  },
  "radius": {
    "sm": { "$value": "4", "$type": "dimension" },
    "md": { "$value": "8", "$type": "dimension" },
    "lg": { "$value": "16", "$type": "dimension" },
    "full": { "$value": "9999", "$type": "dimension" }
  },
  "typography": {
    "size": {
      "xs": { "$value": "12", "$type": "dimension" },
      "sm": { "$value": "14", "$type": "dimension" },
      "body": { "$value": "16", "$type": "dimension" },
      "lg": { "$value": "18", "$type": "dimension" },
      "xl": { "$value": "20", "$type": "dimension" },
      "heading-1": { "$value": "36", "$type": "dimension" },
      "heading-2": { "$value": "28", "$type": "dimension" },
      "heading-3": { "$value": "22", "$type": "dimension" }
    },
    "weight": {
      "regular": { "$value": "400", "$type": "number" },
      "medium": { "$value": "500", "$type": "number" },
      "semibold": { "$value": "600", "$type": "number" },
      "bold": { "$value": "700", "$type": "number" }
    },
    "leading": {
      "tight": { "$value": "1.25", "$type": "number" },
      "normal": { "$value": "1.5", "$type": "number" },
      "relaxed": { "$value": "1.75", "$type": "number" }
    }
  }
}
```

## §3 安裝依賴與執行 Style Dictionary

第一次執行時先安裝：

```bash
npm install -D style-dictionary @tokens-studio/sd-transforms
```

接著執行轉換：

```bash
npx style-dictionary build --config skills/figma-token-sync/config/style-dictionary.config.js
```

執行成功後，`src/styles/tokens.css` 會自動生成或更新，內容如下：

```css
:root {
  --color-brand-primary: #3366ff;
  --color-brand-secondary: #ff6b6b;
  --color-semantic-error: #e53e3e;
  --color-semantic-success: #38a169;
  --spacing-1: 0.25rem;
  --spacing-2: 0.5rem;
  --spacing-4: 1rem;
  --spacing-8: 2rem;
  --radius-sm: 0.25rem;
  --radius-md: 0.5rem;
  --typography-size-body: 1rem;
  --typography-weight-semibold: 600;
}
```

## §4 同步 Pencil Variables 與驗收

在 Pencil 的 AI chat（`Cmd/Ctrl + K`）輸入：

```text
Sync Pencil variables from src/styles/tokens.css.
Import all CSS custom properties as Pencil variables,
grouping them by category (color, spacing, radius, typography).
```

驗收標準：Pencil Variables Panel 出現以下分組：

- `color` → `brand-primary`、`brand-secondary`、`semantic-error` 等
- `spacing` → `1`、`2`、`4`、`8` 等
- `radius` → `sm`、`md`、`lg` 等
- `typography` → `size-body`、`weight-semibold` 等

接著驗證 Pencil 生成是否遵循 token：

```text
Generate a Vue 3 component for this button using our design tokens.
Use CSS variables from tokens.css, not hardcoded values.
Output as Vue 3 SFC with <script setup>.
```

確認輸出的 code 中使用 `var(--color-brand-primary)` 而非 `#3366ff`。

## §5 後續更新流程與設計規則檢查

當設計師在 Figma 修改了 token：

```text
1. Tokens Studio → Export → tokens.json（覆蓋舊檔）
2. npx style-dictionary build --config skills/figma-token-sync/config/style-dictionary.config.js
3. 在 Pencil AI chat 輸入：
   "Update Pencil variables from the updated src/styles/tokens.css"
```

在同步 token 至 `tokens.css` 之前，請先確認 Figma 設計端已符合 Design System 的硬規則：

```text
□ 排版大小：所有文字 ≥ 12px
  → 參考 skills/design-rules/docs/rules-hard.md

□ 色彩系統：僅使用定義的調色盤（brand / semantic / base）
  → 參考 skills/design-rules/templates/token-constraints.json

□ 圓角值：僅用 4px / 8px / 16px / 9999px
  → 參考 skills/design-rules/docs/rules-hard.md

□ 間距值：所有值為 4px 倍數
  → 參考 skills/design-rules/docs/rules-hard.md

□ 色彩對比度：正文 ≥ 4.5:1，大文字 ≥ 3:1
  → 使用 WebAIM Contrast Checker 驗證
```

若設計需要例外值，參考 [exceptions.md](../design-rules/docs/exceptions.md) 進行申請。

與其他 Skill 的執行順序：

```text
design-rules check → figma-token-sync → a11y scan/review → defensive-design
```

`figma-token-sync` 應在設計定稿且 Rule Check 通過後、執行 `/a11y` 審查前完成。

## 常見問題排查

| 問題                                      | 可能原因                                               | 解法                                                                    |
| ----------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------- |
| `style-dictionary build` 報錯             | token 格式不是 W3C DTCG                                | 在 Tokens Studio Settings 確認格式並重新 export                         |
| CSS 變數名出現連續連字號 `--color--brand` | Figma 分組名稱前後有多餘的 `/`                         | 清理 Figma 分組名稱                                                     |
| Pencil 未讀到 tokens.css                  | 檔案路徑不對                                           | 確認 `tokens.css` 在 workspace 根目錄或 `src/styles/`                   |
| 生成 code 仍然 hardcode                   | tokens.css 規則未檢查或 copilot-instructions.md 未更新 | 執行 /design-rules 檢查，並確認 Pencil Design System Constraints 已更新 |

---
name: theme-inspector
description: 查詢 PrimeVue 元件在官方主題（Aura、Lara、Nora、Material）中的 design token 設定。強制執行 searchComponentThemeSetting.mjs 腳本取得 node_modules 中的最新配置。
---

# theme-inspector

**核心原則**：查詢 PrimeVue 元件的主題設定時，**必須執行 searchComponentThemeSetting.mjs 腳本**從 `node_modules/@primeuix/themes/` 取得實際配置，不得憑記憶或訓練資料回答。

---

## 觸發場景

| 場景類型        | 說明                                       |
| --------------- | ------------------------------------------ |
| 主題設定查詢    | 用戶想知道某元件在特定主題中的預設樣式     |
| Token 結構探索  | 需要了解元件的 token 架構以便自訂主題      |
| 主題對比分析    | 對比不同主題對同一元件的配置差異           |
| Preset 製作前置 | 製作 preset 前，先查看官方主題的預設值參考 |
| 樣式除錯        | 排查元件樣式問題，確認預設 token 設定      |

---

## 腳本路徑

```
.github/skills/primevue/theme-inspector/searchComponentThemeSetting.mjs
```

---

## 執行流程

### 1. 解析用戶需求

確認以下資訊（若未提供則詢問）：

| 參數          | 說明                                         | 範例                               |
| ------------- | -------------------------------------------- | ---------------------------------- |
| `--theme`     | 主題名稱（必填）                             | `aura`, `lara`, `nora`, `material` |
| `--component` | 元件名稱（選填，不提供時列出該主題所有元件） | `button`, `datatable`, `inputtext` |

---

### 2. 執行腳本（強制）

**完整命令格式：**

```bash
node .github/skills/primevue/theme-inspector/searchComponentThemeSetting.mjs \
  --theme <主題名> \
  --component <元件名>
```

**範例：**

```bash
# 查詢 Button 元件在 Aura 主題中的設定
node .github/skills/primevue/theme-inspector/searchComponentThemeSetting.mjs \
  --theme aura \
  --component button

# 列出 Lara 主題的所有可用元件
node .github/skills/primevue/theme-inspector/searchComponentThemeSetting.mjs \
  --theme lara
```

---

### 3. 解析輸出

腳本輸出為巢狀結構的 design token 設定，範例：

```
主題：aura / button
────────────────────────────────────────
root:
  borderRadius: "{form.field.border.radius}"
  roundedBorderRadius: "2rem"
  gap: "0.5rem"
  paddingX: "{form.field.padding.x}"
  paddingY: "{form.field.padding.y}"
  iconOnlyWidth: "2.5rem"
  sm:
    fontSize: "0.875rem"
    paddingX: "0.625rem"
    paddingY: "0.375rem"
  lg:
    fontSize: "1.125rem"
    paddingX: "0.875rem"
    paddingY: "0.625rem"
  label:
    fontWeight: "500"
  // ... 更多設定
```

**解析規則：**

| 值格式               | 說明                       |
| -------------------- | -------------------------- |
| `"{xxx.yyy.zzz}"`    | Token 引用，指向其他 token |
| `"0.5rem"`, `"#fff"` | 直接值（尺寸、色彩等）     |
| 巢狀物件             | 代表該 token 的子層級結構  |

---

### 4. 回答用戶

**格式化呈現重點設定**，例如：

> **Button 在 Aura 主題中的主要設定：**
>
> **尺寸與間距：**
>
> - 圓角：繼承自 `{form.field.border.radius}`
> - 內距：X 軸 `{form.field.padding.x}`，Y 軸 `{form.field.padding.y}`
> - 間距：`0.5rem`
>
> **尺寸變體：**
>
> - `sm`：字體 `0.875rem`，內距 X `0.625rem` / Y `0.375rem`
> - `lg`：字體 `1.125rem`，內距 X `0.875rem` / Y `0.625rem`
>
> **文字樣式：**
>
> - 字重：`500`
>
> 完整設定共 XX 個 token，如需完整清單請參考上方腳本輸出。

**若用戶要求對比多個主題**，分別執行腳本後整理差異：

| Token               | Aura              | Lara     | 差異說明      |
| ------------------- | ----------------- | -------- | ------------- |
| `root.borderRadius` | `{form.field...}` | `6px`    | Lara 寫死數值 |
| `root.gap`          | `0.5rem`          | `0.5rem` | 相同          |

---

## 常見主題與元件對照

### 支援的主題

| 主題名稱   | 說明                           |
| ---------- | ------------------------------ |
| `aura`     | PrimeVue v4 預設主題，現代簡約 |
| `lara`     | PrimeVue v3 經典主題           |
| `nora`     | 輕量風格主題                   |
| `material` | Material Design 風格           |

### 常用元件 slug

| 元件名稱     | slug           |
| ------------ | -------------- |
| Button       | `button`       |
| DataTable    | `datatable`    |
| InputText    | `inputtext`    |
| Dialog       | `dialog`       |
| Menu         | `menu`         |
| Card         | `card`         |
| ToggleSwitch | `toggleswitch` |
| Accordion    | `accordion`    |

**完整元件清單**：執行不帶 `--component` 參數的命令即可列出。

---

## 錯誤處理

### 錯誤：未指定主題

```
❌ 請指定主題名稱：--theme <name>
   可用主題：aura, lara, nora, material
```

**處理**：詢問用戶要查詢哪個主題。

---

### 錯誤：主題不存在

```
❌ 不支援的主題「xxx」
   可用主題：aura, lara, nora, material
```

**處理**：提示用戶使用支援的主題名稱。

---

### 錯誤：元件不存在

```
❌ 找不到元件「xxx」（主題: aura）
   可用元件：accordion, autocomplete, avatar, ...
```

**處理**：

1. 確認元件名稱拼寫（使用小寫，如 `datatable` 而非 `DataTable`）
2. 執行不帶 `--component` 的命令列出所有可用元件
3. 提示可能的相似元件名稱

---

### 錯誤：找不到 @primeuix/themes

```
❌ 找不到 @primeuix/themes/dist/aura/
   確認專案已安裝 @primeuix/themes
```

**處理**：檢查專案的 `package.json`，確認已安裝 `@primeuix/themes`。

---

## 禁止行為

- ❌ 不得在未執行腳本的情況下憑記憶回答 token 設定
- ❌ 不得使用過時的 PrimeVue v3 主題資料
- ❌ 不得假造或推測 token 值，必須以腳本輸出為準
- ❌ 腳本執行失敗時不得沉默繼續，必須明確告知用戶

---

## 與其他 Skill 的關係

| Skill               | 職責                        | 何時使用 theme-inspector     |
| ------------------- | --------------------------- | ---------------------------- |
| **lookup-primevue** | 查詢元件 API、props、events | 確認 API 後，想了解預設樣式  |
| **preset-create**   | 建立新的 theme preset       | 參考官方主題的 token 結構    |
| **preset-update**   | 修改現有 preset             | 對比官方主題，確認修改正確性 |

---

## 參考資料

- 腳本原始碼：`.github/skills/primevue/theme-inspector/searchComponentThemeSetting.mjs`
- PrimeVue 主題系統：`https://primevue.org/theming/`
- @primeuix/themes 套件：`https://www.npmjs.com/package/@primeuix/themes`

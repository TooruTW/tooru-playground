---
name: theme-inspector
description: 查詢 PrimeVue 元件在官方主題（Aura、Lara、Nora、Material）中的 design token 設定。強制執行 searchComponentThemeSetting.mjs 腳本取得 node_modules 中的最新配置。
caller: primevue-assistant
---

# theme-inspector

> 完整執行流程、輸出解析規則、錯誤處理、常見主題/元件對照見 [SKILL-DETAIL.md](./SKILL-DETAIL.md)，**執行前必須先讀取**。

**核心原則**：查詢 PrimeVue 元件的主題設定時，**必須執行 searchComponentThemeSetting.mjs 腳本**，不得憑記憶或訓練資料回答。

## 輸入契約

- `theme`：`aura` | `lara` | `nora` | `material`
- `component`：元件名稱，optional（省略時列出所有可用元件）

## 輸出契約

- 腳本實際輸出的 token 設定；元件不存在時列出可用元件清單
- 降級行為：腳本執行失敗時回報錯誤訊息，不得憑記憶回答

## 腳本路徑

`.github/skills/primevue/theme-inspector/searchComponentThemeSetting.mjs`

## 執行指令

```bash
node .github/skills/primevue/theme-inspector/searchComponentThemeSetting.mjs \
  --theme <aura|lara|nora|material> \
  --component <元件名稱>   # 省略時列出所有可用元件
```

## 禁止行為

- ❌ 未執行腳本就憑記憶回答 token 設定
- ❌ 使用 PrimeVue v3 資料
- ❌ 假造或推測 token 值
- ❌ 腳本失敗時沉默繼續

## 驗收條件

- 0/1：是否實際執行 `searchComponentThemeSetting.mjs`
- 0/1：是否使用 v4 資料而非 v3
- 0/1：腳本失敗時是否明確回報而非沉默或假造數值

---
name: preset-update
description: "針對現有 PrimeVue v4 Theme Preset 進行主題色修改。定向更新指定 token，並驗證無寫死色彩值。"
caller: primevue-assistant
---

> 完整 Token 架構解析、腳本指令、semantic 注入範例、診斷 Panel 使用方式見 [SKILL-DETAIL.md](./SKILL-DETAIL.md)，**執行前必須先讀取**。

## 職責

修改現有 preset 中的主題色：定位目標 token key → 更新色彩值 → 驗證符合團隊規範。

## 輸入契約

- `preset_path`：目標 preset 檔案路徑
- `target_tokens`：要更新的 token key 與新值

## 輸出契約

- 更新後的 preset 檔案，已完成 semantic 引用優先性掃描並寫入 `improve-checklist`
- 降級行為：Token 解析鏈結構不一致（direct value vs colorScheme）時，停止並回報衝突，不覆寫

## 執行區塊（詳細說明見 SKILL-DETAIL.md）

| 區塊 | 說明 |
|------|------|
| 區塊 1 | primitive token 注入（解析 Figma JSON → 拆分 primitive/semantic.json → 執行 updateToken.mjs） |
| 區塊 2 | semantic 注入（2-1 色票層 primary → 2-2 colorScheme.light 語意角色） |
| 區塊 3 | 後期驗證（3-1 semantic 引用優先性掃描 → 3-2 TokenDebugPanel 診斷 → 3-3 improve-checklist 寫入） |

> ⚠️ Token 解析鏈：`primitive → semantic.primary → semantic.colorScheme → components`  
> 修改前必須確認 preset 使用 direct value 還是 colorScheme，結構不一致時覆寫會被忽略。

## 驗收條件

- 0/1：是否依 primitive → semantic.primary → semantic.colorScheme → components 順序處理
- 0/1：是否跑過 TokenDebugPanel 診斷
- 0/1：是否確認沒有寫死色彩值
- 0/1：是否於單次執行內完成區塊 1-3

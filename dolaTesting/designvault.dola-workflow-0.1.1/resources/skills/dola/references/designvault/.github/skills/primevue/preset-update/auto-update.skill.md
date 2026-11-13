---
name: auto-update
description: PrimeVue Preset Auto-Update — 批量導入或覆蓋 primitive tokens
---

# Auto-Update 批量導入流程

## 🎯 適用場景

- **初次建立 preset**：primitive 為空，需批量導入基礎色彩
- **設計稿大幅改版**：需完全替換現有色彩系統
- **用戶明確選擇「大量覆蓋」**：同意清空現有內容重新導入

---

## 📋 完整執行流程

### 步驟 1️⃣：取得設計檔案

**向用戶要求提供 Theme JSON 檔案**：

```
📥 請提供設計稿的色彩設定檔案

支援格式：
• Figma Variables Plugin 匯出的 JSON
• Design Tokens 標準格式
• 任何包含色彩資訊的 JSON 結構

請直接上傳檔案，或提供檔案內容。
```

**檢查清單**：

- ✅ 檔案格式為 JSON
- ✅ 包含色彩資訊（hex、rgb、hsl 等）
- ⚠️ 如為其他格式（如 YAML、XML），需先請用戶轉換

---

### 步驟 2️⃣：Normalize 格式化處理

**執行 parse-json 模組解析**：

1. **驗證 JSON 可解析性**

    ```javascript
    // 檢查是否包含實際色值
    ✅ { "color01/100": "#e5effb" }
    ❌ { "primary": "{color01.500}" }  // 僅有 token 引用
    ```

2. **格式轉換**
    - 將各種結構統一為 PrimeVue preset 格式
    - 處理色階命名（100-900）
    - 轉換色彩格式（統一為 16 進位）

3. **輸出檔案**
    - 生成 `src/temp/primitive.json`
    - 格式範例：
        ```json
        {
            "white": "#ffffff",
            "black": "#000000",
            "gray": {
                "50": "#f8f9fa",
                "100": "#f1f3f5",
                "500": "#adb5bd",
                "900": "#212529"
            },
            "color01": {
                "50": "#e5effb",
                "100": "#cce0f7",
                "500": "#0066cc",
                "900": "#002d5a"
            }
        }
        ```

4. **格式驗證**
    - ❌ 拒絕 token 引用格式：`{emerald.500}`
    - ❌ 拒絕陣列值：`["#000", "#fff"]`
    - ✅ 接受字串值（CSS 顏色碼）
    - ✅ 接受巢狀物件

**若解析失敗，parse-json 模組會顯示詳細錯誤訊息與修正建議。**

---

### 步驟 3️⃣：選擇目標主題

**檢測可用的 tokens.js 檔案**：

```bash
# 搜尋所有可用主題
src/config/primevue-preset/tokens.js        # 預設主題
src/config/themes/*/tokens.js              # 自定義主題（如有）
```

**如有多個主題 → 使用選擇題**：

```
🎨 檢測到多個主題設定檔：

1. [預設] primevue-preset (src/config/primevue-preset/tokens.js)
2. [自訂] dark-theme (src/config/themes/dark-theme/tokens.js)
3. [自訂] light-theme (src/config/themes/light-theme/tokens.js)

請選擇要更新的主題（輸入編號）：
```

**如只有一個主題**：

```
✅ 自動選擇預設主題：src/config/primevue-preset/tokens.js
```

---

### 步驟 4️⃣：前置檢查與確認 ⭐ 關鍵步驟

**讀取目標 tokens.js 的 primitive 內容**：

#### 情況 A：Primitive 為空 `{}`

```
✅ 檢測到 primitive 為空，適合直接導入
→ 準備執行批量導入...
```

**直接跳到步驟 5**

---

#### 情況 B：Primitive 有內容 → **必須確認**

**顯示差異對比**：

```
⚠️  檢測到 primitive 已有內容

【當前內容】
• gray (9 色階: 50, 100, 200, 300, 400, 500, 600, 700, 800, 900)
• emerald (11 色階: 50~950)
• amber (10 色階: 50~900)
共 3 個色彩系統，30 個 token

【將被替換為】
• white (單一色)
• black (單一色)
• gray (9 色階: 50~900)
• color01 (9 色階: 50~900)
• color02 (9 色階: 50~900)
共 5 個色彩系統，38 個 token

⚠️  執行後將完全覆蓋現有內容，無法復原

是否確認執行？[Y/n]
```

**用戶回應處理**：

- **用戶輸入 `Y` / `y` / `yes`**：

    ```
    ✅ 確認執行，準備清空並重新導入...
    ```

    → 繼續步驟 5

- **用戶輸入 `N` / `n` / `no` 或其他**：

    ```
    ❌ 已取消操作

    若要保留現有內容並修改少量 token，
    請改用 @manual-update 模式。
    ```

    → **中止流程**

---

### 步驟 5️⃣：執行腳本注入

**執行 updateToken.mjs**：

```bash
node .github/skills/primevue/preset-update/modules/updateToken.mjs \
  --file ./[目標路徑]/tokens.js \
  --input ./src/temp/primitive.json
```

**實際範例**：

```bash
node .github/skills/primevue/preset-update/modules/updateToken.mjs \
  --file ./src/config/primevue-preset/tokens.js \
  --input ./src/temp/primitive.json
```

**執行中顯示**：

```
⏳ 正在執行腳本注入...
   讀取目標檔案：src/config/primevue-preset/tokens.js
   讀取輸入資料：src/temp/primitive.json
   寫入 primitive 區塊...
```

**若執行失敗，updateToken.mjs 會自動檢查並顯示具體錯誤原因（檔案路徑、權限、格式等）。**

---

### 步驟 6️⃣：驗證結果

**確認腳本執行成功**：

```
✅ 成功寫入以下 token：

• white: 1 個 token
• black: 1 個 token
• gray: 9 個 token (50, 100, 200, 300, 400, 500, 600, 700, 800, 900)
• color01: 9 個 token (50~900)
• color02: 9 個 token (50~900)

共計 38 個 primitive token 寫入完成
```

**注意**：詳細的語法與內容驗證將在 SKILL.md 最終驗證流程執行。

---

### 步驟 7️⃣：標記完成並提供後續建議

```
✅ Auto-Update 批量導入完成！

📊 更新摘要：
   • 目標檔案：src/config/primevue-preset/tokens.js
   • 寫入時間：2026-05-27 14:35:22
   • Token 數量：38 個
   • 色彩系統：5 個

⚠️  強制執行最終驗證（必要步驟）
   現在返回 SKILL.md 執行完整驗證流程
```

**⚠️ 重要：步驟 7 完成後，必須立即執行 SKILL.md 的最終驗證流程，不可跳過。**

**後續建議**（驗證完成後才提供）：

- 使用 `@manual-update` 開始注入 Semantic token
- 根據驗證結果處理改善項目

---

## 🛡️ 安全機制

### 1. 前置確認機制

**流程層級檢測（本模組 - 步驟 4）**：

- 在執行腳本前主動檢查 primitive 狀態
- 有內容時**必須用戶確認**才執行
- 顯示差異對比，讓用戶了解影響範圍
- 防止意外覆蓋

**腳本執行（updateToken.mjs）**：

- 由於步驟 4 已獲得用戶確認，腳本直接執行覆蓋
- 不再進行重複檢測（避免流程失敗）
- 專注於寫入操作的正確性

### 2. 格式驗證

**Primitive 區塊嚴格規則**：

- ❌ 拒絕 token 引用：`{emerald.500}`（必須是實際 CSS 值）
- ❌ 拒絕陣列值：`["#000", "#fff"]`
- ❌ 拒絕空值、undefined、null
- ✅ 接受字串值（CSS 顏色碼）
- ✅ 接受巢狀物件

### 3. 結構保護

**檢測必要結構**：

```javascript
// 必須存在的結構
export const primitive = {
    // 內容
};
```

**若找不到結構**：

```
❌ 找不到 `export const primitive = {` 區塊

這通常表示 tokens.js 結構不完整。

建議：
• 使用 @preset-create 重新建立完整結構
• 或手動確保檔案包含以下宣告：
  export const primitive = {};
```

---

## 🔧 疑難排解

### 流程中斷處理

**各步驟的錯誤由對應模組處理**：

1. **步驟 2 - parse-json 解析失敗**
    - 由 `parse-json` 模組顯示詳細錯誤訊息
    - 包含可解析格式範例與修正建議
    - 引導重新提供符合格式的檔案

2. **步驟 5 - updateToken.mjs 執行失敗**
    - 由腳本內建檢查處理
    - 自動驗證 Node.js、檔案存在、權限等
    - 顯示明確的錯誤原因與位置

3. **步驟 6 - 驗證結果異常**
    - 顯示語法錯誤位置
    - 提供 Git 復原指令
    - 建議修正輸入檔案後重試

**流程層面問題**：

### 用戶未提供檔案

```
❌ 未收到設計檔案

請提供以下任一方式：
• 直接上傳 JSON 檔案（📎 按鈕）
• 貼上 JSON 內容到聊天框
• 指定專案內的檔案路徑

範例："請使用 src/design/colors.json"
```

---

## 📦 相關檔案

```
preset-update/
├── SKILL.md                  # 主入口（路由邏輯）
├── auto-update.skill.md      # 本檔案（批量導入流程）
├── manual-update.skill.md    # 手動編輯流程
├── modules/
│   ├── updateToken.mjs       # 注入腳本
│   └── parse-json.md         # 格式化處理說明
└── README.md                 # 架構說明
```

---

## ✅ 執行檢查清單

在開始 auto-update 前，確認：

- [ ] 用戶已提供設計檔案（JSON 格式）
- [ ] parse-json 成功解析並生成 primitive.json
- [ ] 已選擇目標主題（如有多個）
- [ ] 已讀取並確認目標 tokens.js 的 primitive 狀態
- [ ] 如有內容，已取得用戶明確確認
- [ ] updateToken.mjs 腳本可執行
- [ ] Node.js 環境可用
- [ ] 已在專案根目錄執行

---

## 🎯 流程圖

```
開始 Auto-Update
    │
    ├─→ 1️⃣ 取得檔案
    │       └─ 用戶提供 JSON
    │
    ├─→ 2️⃣ Normalize
    │       ├─ 驗證可解析性
    │       ├─ 格式轉換
    │       └─ 生成 primitive.json
    │
    ├─→ 3️⃣ 選擇主題
    │       ├─ 單一主題 → 自動選擇
    │       └─ 多主題 → 顯示選擇題
    │
    ├─→ 4️⃣ 前置檢查 ⭐
    │       ├─ primitive 為空 → 直接執行
    │       └─ primitive 有內容
    │               ├─ 顯示差異對比
    │               ├─ 詢問確認
    │               ├─ Y → 繼續
    │               └─ N → 中止
    │
    ├─→ 5️⃣ 執行腳本
    │       └─ node updateToken.mjs ...
    │
    ├─→ 6️⃣ 基本驗證
    │       └─ 顯示寫入摘要
    │
    └─→ 7️⃣ 標記完成
            └─ 返回 SKILL.md 執行最終驗證
```

---

**注意事項**：

- 步驟 4 的確認機制是**必要的**，不可跳過
- 所有用戶互動都要清楚說明影響範圍
- 執行前後都要驗證檔案完整性
- 提供明確的錯誤訊息和解決方案
- 完成後引導用戶進行後續步驟

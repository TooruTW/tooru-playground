---
name: manual-update
description: PrimeVue Preset Manual-Update — 手動編輯 tokens，支援大量注入與少量修改
---

# Manual-Update 手動編輯流程

## 🎯 適用場景

**場景 1：大量內容注入**

- 前期設定時批量注入 semantic 內容
- 接收 `semantic.json` 檔案
- 使用腳本執行（複用 updateToken.mjs）
- **注意**：component 區塊不使用此流程（改用場景 2 手動編輯）

**場景 2：少量內容修改**

- Primitive / Semantic / Component 任意區塊的微調
- 直接編輯 tokens.js
- 無數量限制，無需提供理由

**共通特性**：

- ✅ 不限修改數量
- ✅ 不強制要求理由
- ⚠️ 僅在違規時記錄日誌（Semantic/Component 寫死值）

---

## ⚙️ 前置條件

### 必要環境

1. **updateToken.mjs 腳本支援**
    - 位置：`.github/skills/primevue/preset-update/modules/updateToken.mjs`
    - 必須支援 `--target` 參數：
        - `--target primitive`（預設）
        - `--target semantic`
        - `--target component`

2. **tokenValidator.mjs 驗證模組**
    - 位置：`.github/skills/primevue/preset-update/modules/tokenValidator.mjs`
    - 提供以下驗證功能：
        - `detectViolations()` - 檢測寫死值違規
        - `checkReferences()` - 檢查引用完整性
        - `validateSyntax()` - 語法驗證

3. **檔案結構**
    - 目標檔案：`src/config/primevue-preset/tokens.js`
    - 臨時目錄：`src/temp/`（用於存放輸入的 JSON）

4. **可選模組**
    - @improve-checklist 模組（用於記錄改善項目）
    - @lookup-primevue 模組（用於查詢 PrimeVue 文件）

### 檢查方式

執行前會自動檢查以下檔案是否存在：

- `.github/skills/primevue/preset-update/modules/updateToken.mjs`
- `.github/skills/primevue/preset-update/modules/tokenValidator.mjs`
- `src/config/primevue-preset/tokens.js`
- `src/temp/` 目錄（用於存放輸入的 JSON）

---

## 📋 完整執行流程

### 🔍 前置判斷：識別場景

**接收用戶輸入後，判斷屬於哪種場景：**

#### 判斷規則

```
輸入包含以下任一特徵 → 場景 1（大量注入）：
  • 提供 JSON 檔案
  • 提到「批量」、「大量」、「整個 semantic」
  • JSON 結構內容（{ "key": "value" } 格式）

輸入包含以下特徵 → 場景 2（少量修改）：
  • 具體指令（如「修改 primary.500 為...」）
  • 提到特定 token 名稱
  • 描述性需求（如「把主色調亮一點」）
```

**範例對應**：

| 用戶輸入                                      | 場景判斷 |
| --------------------------------------------- | -------- |
| 「幫我注入這個 semantic.json」                | 場景 1   |
| 「{ "primary": { "500": "{color01.500}" } }」 | 場景 1   |
| 「修改 primary.500 為 {color02.500}」         | 場景 2   |
| 「把 gray.500 改成 #999999」                  | 場景 2   |
| 「調整所有 button 的背景色」                  | 場景 2   |

---

## 📦 場景 1：大量內容注入

**適用於：批量注入 semantic 或 component 區塊**

### 步驟 1️⃣：檢查 Primitive 狀態

**讀取 tokens.js 的 primitive 內容**：

```javascript
export const primitive = {
    // 檢查是否為空
};
```

**狀態判斷**：

#### ❌ Primitive 為空

```
⚠️  檢測到 primitive 為空

Semantic 和 Component 應該引用 primitive 中的值，
但目前 primitive 尚未建立。

建議操作：
1. 【建議】先使用 @auto-update 注入 primitive
2. 【允許】繼續注入（會暫時寫死值，需後續改善）

請選擇：
A) 先建立 primitive（推薦）
B) 繼續注入（稍後需改善）

你的選擇：
```

**用戶選擇處理**：

- **選 A**：

    ```
    ✅ 建議先完成 primitive 設定

    請提供 primitive.json 檔案，或使用：
    @auto-update

    完成後再回來注入 semantic 內容。
    ```

    → **中止流程**

- **選 B**：

    ```
    ⚠️  將繼續注入，但會記錄改善項目

    完成後請記得：
    • 建立 primitive token
    • 將 semantic 改為引用 primitive
    ```

    → **繼續步驟 2**

#### ✅ Primitive 有內容

```
✅ Primitive 已建立，可以安全注入 semantic
→ 繼續步驟 2
```

---

### 步驟 2️⃣：取得並驗證 JSON 檔案

**檢查是否已從前置判斷取得檔案**：

- 若前置判斷已識別檔案 → 直接使用
- 若尚未取得檔案 → 向用戶請求

**向用戶請求檔案內容**（若需要）：

```
📥 請提供要注入的 semantic.json 檔案

支援格式：
• semantic.json 檔案
• 或直接提供 JSON 內容

請上傳檔案或貼上內容。
```

**檢查清單**：

1. **檔案格式**

    ```javascript
    // ✅ 正確格式
    {
      "primary": {
        "50": "{color01.50}",
        "500": "{color01.500}"
      }
    }

    // ❌ 錯誤格式
    { "primary": "#0066cc" }  // 缺少色階結構
    ```

2. **值的類型檢查**
    - ✅ Token 引用：`{primitive.key}` 或 `{semantic.key}`
    - ⚠️ 寫死值：`#0066cc`（觸發警告，但允許繼續）

---

### 步驟 3️⃣：違規檢測與引用檢查

**執行基本格式檢查**：

- 檢測 JSON 中是否有寫死值（如 `#0066cc`）
- 檢查引用格式是否正確（如 `{primitive.color01.500}`）
- 驗證引用的 token 是否存在

**檢查結果處理**：

- ✅ 無違規：直接進入步驟 4
- ⚠️ 發現違規：顯示警告並詢問是否繼續
- 📝 詳細驗證將由 SKILL.md 最終驗證流程處理

**用戶確認**：

```
🔍 基本檢查發現一些項目需要注意

這些項目將被記錄到改善清單中。
是否繼續注入？[Y/n]
```

**用戶選擇**：

- **Y**：繼續執行，違規項目將在最終驗證時詳細記錄
- **N**：中止，用戶可修正 JSON 後重試

---

### 步驟 4️⃣：執行腳本注入

**準備執行**：

```
⏳ 準備注入到 tokens.js 的 [semantic] 區塊...

   目標檔案：src/config/primevue-preset/tokens.js
   資料來源：src/temp/semantic.json
   注入區塊：semantic
```

**執行 updateToken.mjs**：

```bash
node .github/skills/primevue/preset-update/modules/updateToken.mjs \
  --file ./src/config/primevue-preset/tokens.js \
  --input ./src/temp/semantic.json \
  --target semantic
```

**執行中顯示**：

```
⏳ 正在執行腳本注入...
   讀取目標檔案...
   讀取輸入資料...
   寫入 semantic 區塊...
   ✅ 完成
```

**語法驗證**：

```javascript
import { validateSyntax } from "./modules/tokenValidator.mjs";

// 注入完成後驗證檔案語法
const content = readFile("src/config/primevue-preset/tokens.js");
const result = validateSyntax(content);

if (result.valid) {
    console.log("✅ 語法驗證通過");
} else {
    console.error("❌ 語法錯誤", result.error);
    // 提示用戶檢查或回滾
}
```

---

### 步驟 5️⃣：驗證與記錄

**顯示注入結果**：

```
✅ 成功注入以下 token：
• primary: 11 個色階 (50~950)
• success: 11 個色階
• danger: 11 個色階
• ...
共計 55 個 semantic token
```

**寫入改善清單**（如有違規）：

```
📝 記錄改善項目...

寫入到：develop-note/improve-checklist.md

[2026-05-27 14:30:15] Semantic 注入發現寫死值
• 區塊：semantic
• 違規數量：2 個
• 詳細：
  - semantic.primary.500: "#0066cc" → 應改為 {primitive.color01.500}
  - semantic.success.500: "#10b981" → 應改為 {primitive.emerald.500}
• 建議：建立對應的 primitive token 後修正引用
```

**呼叫 improve-checklist 模組**：

```bash
# （內部執行，不顯示給用戶）
@improve-checklist --violations [違規列表]
```

---

### 步驟 6️⃣：完成回報

```
✅ Manual-Update (大量注入) 完成！

📊 執行摘要：
   • 目標區塊：semantic
   • 注入時間：2026-05-27 14:35:22
   • Token 數量：55 個
   • 色彩系統：5 個語意色

⚠️  改善項目：2 個寫死值已記錄
   詳見：develop-note/improve-checklist.md

📝 下一步建議：
   • 建立缺少的 primitive token
   • 修正 semantic 中的寫死值
   • component 區塊建議使用場景 2 手動編輯

⚠️  強制執行最終驗證（必要步驟）
   現在返回 SKILL.md 執行完整驗證流程
```

**⚠️ 重要：步驟 6 完成後，必須立即執行 SKILL.md 的最終驗證流程，不可跳過。**

---

## ✏️ 場景 2：少量內容修改

**適用於：直接編輯 tokens.js 中的特定 token**

### 步驟 1️⃣：理解需求

**解析用戶指令，提取關鍵資訊**：

```
用戶：修改 primary.500 為 {color02.500}

→ 提取資訊：
  • 目標區塊：semantic（從命名推斷）
  • 目標路徑：primary.500
  • 新值：{color02.500}
  • 修改類型：單一修改
```

**批量修改處理**：

```
用戶：調整所有 button 的 primary 背景色為 {semantic.brand.500}

→ 提取資訊：
  • 目標區塊：component
  • 搜尋範圍：button.*primary.background
  • 新值：{semantic.brand.500}
  • 修改類型：批量修改

處理方式：
  1. 讀取 tokens.js
  2. 搜尋所有匹配的路徑
  3. 逐一執行 replace_string_in_file
  4. 顯示修改摘要（共修改 N 處）
```

**若指令不明確，詢問細節**：

```
🤔 請確認修改細節：

您要修改：
• 區塊：[Primitive / Semantic / Component]
• 路徑：例如 primary.500 或 button.primary.background
• 新值：例如 {primitive.gray.500} 或 #ff0000

請提供完整資訊。
```

---

### 步驟 2️⃣：讀取目標檔案

**讀取 tokens.js**：

```javascript
// 讀取整個檔案
const tokensContent = readFile("src/config/primevue-preset/tokens.js");

// 解析結構（簡單字串處理或 AST 解析）
const { primitive, semantic, component } = parseTokens(tokensContent);
```

**定位目標 token**：

```javascript
// 範例：semantic.primary.500
const targetBlock = semantic;
const targetPath = "primary.500";
const currentValue = targetBlock.primary["500"];

// 顯示當前值
當前值：{color01.500}
```

---

### 步驟 3️⃣：違規檢測與引用檢查

**執行基本格式檢查**：

- 檢測新值是否為寫死值（如 `#0066cc`）
- 檢查引用格式是否正確（如 `{primitive.color01.500}`）
- 驗證引用的 token 是否存在

**檢查結果處理**：

```
⚠️  檢測到不建議的寫法：

您要將 semantic.primary.500 改為 "#0066cc"

建議：Semantic 應該引用 primitive token
例如：{primitive.color01.500}

這項修改將被記錄到改善清單中。

確認繼續？[Y/n]
```

**用戶選擇**：

- **Y**：繼續執行，違規項目將在最終驗證時詳細記錄
- **N**：中止，用戶可重新思考修改方案

---

### 步驟 4️⃣：執行修改

**使用檔案編輯工具修改 tokens.js**：

1. **定位目標區塊**：讀取檔案並找到要修改的 token 位置
2. **提取上下文**：包含目標行及前後 3-5 行作為精確定位
3. **執行替換**：將舊值替換為新值
4. **驗證語法**：確保修改後檔案語法仍然正確

**修改示例**：

```javascript
// 原始內容
export const semantic = {
    primary: {
        50: "{color01.50}",
        500: "{color01.500}", // ← 要修改這行
        900: "{color01.900}",
    },
};

// 修改後
export const semantic = {
    primary: {
        50: "{color01.50}",
        500: "{color02.500}", // ← 已修改為新值
        900: "{color01.900}",
    },
};
```

**確認修改成功**：

```
✅ 修改完成

• 檔案：src/config/primevue-preset/tokens.js
• 區塊：semantic
• 路徑：primary.500
• 舊值：{color01.500}
• 新值：{color02.500}
```

---

### 步驟 5️⃣：記錄違規（如有）

**若步驟 3 檢測到違規，寫入改善清單**：

```
📝 記錄改善項目...

寫入到：develop-note/improve-checklist.md

[2026-05-27 15:10:30] 手動修改發現寫死值
• 區塊：semantic
• 路徑：primary.500
• 舊值：{color01.500}
• 新值：#0066cc
• 違規原因：Semantic 應引用 primitive，不應寫死值
• 建議：建立 primitive token 後修正引用
```

**正常修改（無違規）則不記錄**

---

### 步驟 6️⃣：完成回報

```
✅ Manual-Update (少量修改) 完成！

📊 修改摘要：
   • 修改區塊：semantic
   • 修改路徑：primary.500
   • 修改時間：2026-05-27 15:15:45

⚠️  強制執行最終驗證（必要步驟）
   現在返回 SKILL.md 執行完整驗證流程
```

**⚠️ 重要：步驟 6 完成後，必須立即執行 SKILL.md 的最終驗證流程，不可跳過。**

---

## 🛡️ 安全機制

**Manual-Update 只執行基本檢查**，完整驗證由 SKILL.md 最終驗證流程統一處理。

**所有基本檢查已整合到執行流程中**，無需額外呼叫。

### 1. 寫死值檢測

**執行時機**：

- 場景 1 步驟 3（semantic 注入前檢測）
- 場景 2 步驟 3（少量修改前檢測）

**分類標準**：

```javascript
const violations = {
    critical: [], // Component 寫死值（嚴重）
    warning: [], // Semantic 寫死值（有 primitive 時）
    notice: [], // Semantic 寫死值（無 primitive 時，允許）
};
```

**記錄規則**：

- ✅ Primitive 寫死值 → 正常，不記錄
- ⚠️ Semantic 寫死值（有 primitive）→ 記錄警告
- ⚠️ Semantic 寫死值（無 primitive）→ 記錄提醒（不阻止）
- ❌ Component 寫死值 → 記錄嚴重警告

### 2. 引用完整性檢查

**執行時機**：

- 場景 1 步驟 3（與違規檢測同時執行）
- 場景 2 步驟 3（與違規檢測同時執行）

**檢查內容**：

- 驗證所有 `{xxx.yyy}` 格式的引用是否存在對應的 token
- 警告但不阻止執行（允許先建立引用，稍後補充被引用的 token）

### 3. 語法驗證

**執行時機**：

- 場景 1 步驟 4（注入完成後立即驗證）
- 場景 2 步驟 4（修改完成後立即驗證）

**驗證內容**：

- 檢查 JavaScript 語法是否正確
- 確認 export 語句完整
- 驗證物件結構正確

---

## 📝 使用範例

### 範例 1：批量注入 Semantic

```
用戶：幫我注入這個 semantic.json

助手流程：
1. [判斷] 檔案名稱包含 semantic → 場景 1
2. [檢查] Primitive 有內容 ✅
3. [檢測] JSON 格式正確，無寫死值 ✅
4. [執行] node updateToken.mjs --target semantic
5. [完成] 成功注入 55 個 semantic token
```

### 範例 2：批量注入有違規

```
用戶：幫我注入 semantic，但我還沒建 primitive

助手流程：
1. [判斷] 場景 1
2. [檢查] Primitive 為空 ⚠️
3. [提示] 建議先建 primitive，或繼續但會記錄改善項
4. 用戶選擇：B（繼續）
5. [檢測] 發現 10 個寫死值 ⚠️
6. [確認] 顯示違規項目，詢問是否繼續
7. [執行] 注入 + 記錄到 improve-checklist.md
8. [完成] 成功注入，但提醒後續需改善
```

### 範例 3：修改單一 Token

```
用戶：把 primary.500 改成 {color02.500}

助手流程：
1. [判斷] 具體指令 → 場景 2
2. [解析] 目標：semantic.primary.500
3. [讀取] 當前值：{color01.500}
4. [檢查] 新值是引用 ✅ 無違規
5. [修改] replace_string_in_file
6. [完成] 修改成功，無需記錄
```

### 範例 4：修改有違規

```
用戶：把 semantic.danger.500 改成 #dc2626

助手流程：
1. [判斷] 場景 2
2. [檢查] Primitive 存在，但新值是寫死值 ⚠️
3. [警告] 顯示違規提示，建議用 {primitive.red.500}
4. [確認] 用戶仍選擇繼續
5. [修改] 執行修改
6. [記錄] 寫入 improve-checklist.md
7. [完成] 修改成功，但已記錄違規
```

### 範例 5：批量修改 Component

```
用戶：調整所有 button 的 primary 背景色為 {semantic.brand.500}

助手流程：
1. [判斷] 「所有 button」→ 場景 2（批量修改）
2. [解析]
   • 目標區塊：component
   • 搜尋範圍：button.*primary.background
   • 新值：{semantic.brand.500}
3. [讀取] 找到 3 個匹配項：
   • component.button.primary.background
   • component.button.outlined.primary.background
   • component.button.text.primary.background
4. [檢查] 新值是引用 ✅ 無違規
5. [修改] 逐一執行 3 次替換
6. [確認] 顯示修改摘要（共 3 處）
7. [完成] 批量修改成功，無違規
```

---

## 🔧 疑難排解

### Q1: 腳本執行失敗

```
❌ 執行 updateToken.mjs 失敗

可能原因：
• 檔案路徑錯誤
• JSON 格式不正確
• Node.js 環境問題
• 檔案權限不足

請檢查：
1. updateToken.mjs 是否存在
2. JSON 檔案是否可解析
3. 執行 node --version 確認環境
```

### Q2: 顏色沒有反映在畫面上

```
⚠️  畫面驗證不在 manual-update skill 範圍內

請回到父 skill 進行畫面驗證與問題診斷。
manual-update 僅負責更新 token 檔案內容。
```

### Q3: 修改後檔案語法錯誤

```
❌ tokens.js 語法錯誤

建議：
1. 檢查最後一次修改
2. 確認 JSON 格式正確
3. 檢查逗號、括號是否匹配

若無法修復：
• 從版本控制還原
• 或使用備份檔案
```

### Q4: 改善清單越來越多

```
📋 改善清單持續增加

這是正常的前期現象：
• 前期可能先用寫死值快速建立
• 後續再統一改善

建議：
1. 定期執行改善任務
2. 建立缺少的 primitive token
3. 批量修正引用關係
```

---

## 📌 重要提醒

### ✅ 推薦做法

- **優先建立 Primitive**：確保基礎色彩完整
- **Semantic 引用 Primitive**：保持單一真實來源
- **Component 引用 Semantic**：語意化設計
- **定期檢視改善清單**：避免技術債累積

### ⚠️ 注意事項

- **Primitive 可以寫死值**：這是正常且必要的
- **Semantic 盡量引用**：除非 primitive 尚未建立
- **Component 必須引用**：禁止寫死任何實際值
- **專注於 Token 更新**：畫面驗證與效果檢查由父 skill 處理

### 🎯 效率建議

- **大量修改用腳本**：場景 1 的方式效率更高
- **單一修改直接編輯**：場景 2 更快速
- **善用改善清單**：系統化處理技術債
- **配合 lookup-primevue**：遇到問題立即查詢文件

---

## 🔗 相關模組

- `@auto-update`：批量注入 primitive
- `@lookup-primevue`：查詢 PrimeVue 文件
- `@improve-checklist`：改善清單管理
- `@validate-tokens`：完整性驗證

---

**Manual-Update 完整流程說明結束**

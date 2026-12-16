# parse-json 模組

## 模組職責

專門用來處理非格式化的 JSON 檔並轉化成可供腳本使用的 JSON 檔。

**使用時機**：當模型需要判斷 JSON 是否可解析，並將其轉化為符合腳本規格的格式時。

---

## 輸入與輸出

### 輸入

- Figma plugin 匯出的 JSON（可能是多種格式）
- 任意包含色彩資訊的 JSON 結構

### 輸出

- `src/temp/primitive.json`：基礎色彩 tokens
- `src/temp/semantic.json`：語意色彩 tokens
- 回傳狀態：成功/失敗 + 錯誤訊息

---

## 執行步驟

### 步驟 1：接收並判斷 JSON 可用性

**判斷標準**：

| 必須條件      | 說明                                                                                         |
| ------------- | -------------------------------------------------------------------------------------------- |
| ✅ 包含色彩值 | 每個色彩條目必須含有實際色值（hex、hex8、rgb、rgba、hsl、hsla、oklch、lab 等）               |
| ✅ 色值格式   | 優先接受 16 進位（`#RRGGBB` 或 `#RRGGBBAA`）                                                 |
| ⚠️ 非 16 進位 | 若為 `rgb()`、`rgba()`、`hsl()`、`hsla()`、`oklch()`、`lab()` 等，需提醒用戶轉換時可能有誤差 |

**可解析範例**：

```json
// 範例 1：簡單鍵值對
{
    "color01/100": "#e5effb",
    "color01/500": "#0066cc",
    "gray/100": "#f8f9fa",
    "danger": "#dc3545"
}

// 範例 2：結構化（含 hex）
{
    "styles": {
        "colors": [
            { "name": "color01/100", "hex": "#e5effb", "opacity": 1 },
            { "name": "gray/500", "hex8": "#6c757dff" }
        ]
    }
}

// 範例 3：包含其他色彩格式（需提醒）
{
    "primary": "rgb(0, 102, 204)",
    "danger": "rgba(220, 53, 69, 1)",
    "accent": "hsl(210, 100%, 50%)",
    "info": "oklch(0.7 0.15 210)",
    "success": "lab(53.24% -58.74 47.14)"
}
```

**不可解析範例**：

```json
// ❌ 只有 token 引用，無實際色值
{
    "styles": {
        "colors": [
            { "name": "primary", "token": "color01/500", "type": "color" }
        ]
    }
}

// ❌ 只有名稱，無色值
{
    "colors": ["primary", "secondary", "danger"]
}
```

**驗證邏輯**：

1. 遍歷 JSON 結構，尋找色彩資訊
2. 檢查是否存在以下任一欄位：
    - `hex` / `hex8` / `value`（16 進位）
    - `rgb` / `rgba`（RGB 格式）
    - `hsl` / `hsla`（HSL 格式）
    - `oklch` / `lch`（OKLCH/LCH 格式）
    - `lab`（Lab 格式）
    - 直接的色值字串（`#` 開頭或函數格式）
3. 若找不到任何色值 → **拒絕並提示用戶**

**拒絕訊息範本**：

```
❌ 無法從此 JSON 取得色值，請提供以下其中一種格式：

1. 簡單 JSON：
   { "color01/100": "#e5effb", "gray/500": "#6c757d" }

2. 結構化 JSON（包含 hex 欄位）：
   { "styles": { "colors": [{ "name": "color01/100", "hex": "#e5effb" }] } }

3. Markdown 表格：
   | 名稱 | 色值 |
   | color01/100 | #e5effb |

請重新匯出後再提交。
```

**非 16 進位格式警告範本**：

```
⚠️ 偵測到非 16 進位格式色值，轉換時可能有微小誤差。

偵測到的格式：
- RGB/RGBA: {N} 個
- HSL/HSLA: {N} 個
- OKLCH/LCH: {N} 個
- Lab: {N} 個

建議使用原生 16 進位格式（#RRGGBB）以確保精確度。

將自動轉換為 16 進位格式並繼續執行。
```

---

### 步驟 2：處理資料 — 提取與標準化

**執行動作**：

1. **提取色彩資訊**，根據不同結構取值：

    | JSON 結構                           | 取值邏輯               |
    | ----------------------------------- | ---------------------- |
    | `{ "key": "#hex" }`                 | 直接取值               |
    | `{ "name": "key", "hex": "..." }`   | 取 `hex` 欄位          |
    | `{ "name": "key", "hex8": "..." }`  | 取 `hex8` 並處理 alpha |
    | `{ "name": "key", "rgb": "..." }`   | 轉換為 hex（警告）     |
    | `{ "name": "key", "hsl": "..." }`   | 轉換為 hex（警告）     |
    | `{ "name": "key", "oklch": "..." }` | 轉換為 hex（警告）     |
    | `{ "name": "key", "lab": "..." }`   | 轉換為 hex（警告）     |

2. **標準化名稱格式**：
    - 將 `/`、`-`、空格統一處理為階層結構
    - 範例：`color01/100` → `color01.100` → `{ color01: { 100: "..." } }`

3. **色值標準化**（所有格式統一轉為 16 進位）：
    - 確保所有色值為 `#RRGGBB` 或 `#RRGGBBAA` 格式（小寫）
    - 保持原始 alpha 狀態：有 alpha 就保留，沒有就不加
    - RGB 轉換：`rgb(0, 102, 204)` → `#0066cc`
    - RGBA 轉換：`rgba(0, 102, 204, 0.5)` → `#0066cc80`
    - HSL 轉換：`hsl(210, 100%, 50%)` → `#0080ff`
    - OKLCH 轉換：`oklch(0.7 0.15 210)` → `#{hex}`（使用色彩空間轉換算法）
    - Lab 轉換：`lab(53.24% -58.74 47.14)` → `#{hex}`

**輸出格式**（統一格式）：

```json
{
    "white": "#ffffff",
    "black": "#000000",
    "gray": {
        "50": "#f9fafb",
        "100": "#f8f9fa",
        "500": "#6c757d",
        "900": "#212529"
    },
    "color01": {
        "100": "#e5effb",
        "500": "#0066cc",
        "900": "#01223e"
    }
}
```

---

### 步驟 3：分類 — primitive vs semantic

**分類規則**：

| 條件                                         | 歸類為 primitive | 歸類為 semantic |
| -------------------------------------------- | ---------------- | --------------- |
| 名稱包含 `/` 或數字 shade（如 `100`, `500`） | ✅               | —               |
| `white` / `black`                            | ✅               | ✅（兩邊都放）  |
| 語意關鍵字                                   | —                | ✅              |

**語意關鍵字清單**：

- `primary`, `secondary`, `tertiary`
- `success`, `info`, `warning`, `danger`, `error`
- `text`, `surface`, `background`, `border`
- `link`, `hover`, `active`, `disabled`

**範例輸入**：

```json
{
    "white": "#ffffff",
    "black": "#000000",
    "gray/100": "#f8f9fa",
    "gray/900": "#212529",
    "color01/100": "#e5effb",
    "color01/500": "#0066cc",
    "primary": "#0066cc",
    "danger": "#dc3545",
    "text": "#212529"
}
```

**分類結果**：

**primitive.json**：

```json
{
    "white": "#ffffff",
    "black": "#000000",
    "gray": {
        "100": "#f8f9fa",
        "900": "#212529"
    },
    "color01": {
        "100": "#e5effb",
        "500": "#0066cc"
    }
}
```

**semantic.json**：

```json
{
    "white": "#ffffff",
    "black": "#000000",
    "primary": "#0066cc",
    "danger": "#dc3545",
    "text": "#212529"
}
```

---

### 步驟 4：生成檔案

**執行動作**：

1. **檢查目標資料夾**：
    - 檢查 `src/temp/` 是否存在
    - 若不存在 → 使用 `create_directory` 建立

2. **寫入檔案**（使用 `create_file` 工具）：
    - `src/temp/primitive.json`
    - `src/temp/semantic.json`

3. **格式化**：
    - 使用 2 空格縮排
    - 確保 JSON 有效（可解析）

4. **驗證寫入成功**：
    - 讀取剛寫入的檔案
    - 確認內容正確且可解析

**錯誤處理**：

| 錯誤情況       | 處理方式                                     |
| -------------- | -------------------------------------------- |
| 資料夾建立失敗 | 回報錯誤，提供手動建立指示                   |
| 檔案寫入失敗   | 檢查權限，嘗試替代路徑（專案根目錄 `.tmp/`） |
| JSON 無效      | 回報格式化錯誤的具體位置                     |

---

## 完成回報

**成功範本**：

```
✅ JSON 解析與分類完成

📁 已生成檔案：
- src/temp/primitive.json （{N} 個色族，共 {M} 個 shade）
- src/temp/semantic.json （{K} 個語意色）

📊 統計：
- Primitive tokens: {列出色族名稱}
- Semantic tokens: {列出語意色名稱}
- ⚠️ 色彩格式轉換: {列出各格式數量}（可能有微小誤差）
  - RGB/RGBA: {N} 個
  - HSL/HSLA: {N} 個
  - OKLCH: {N} 個
  - Lab: {N} 個

後續可使用這些檔案執行 updateToken.mjs 腳本。
```

**失敗範本**：

```
❌ JSON 解析失敗：{具體原因}

可能原因：
1. JSON 格式不正確
2. 缺少色彩資訊
3. 色值格式無法識別

請檢查並重新提交。
```

> **回應原則**：簡單說明即可，不需過度解釋。除非用戶追問，否則只需指出問題並提供解決方向。

---

## 使用範例

### 範例 1：直接呼叫模組

```
使用 parse-json 模組處理以下 JSON：
{
    "color01/100": "#e5effb",
    "color01/500": "#0066cc",
    "danger": "#dc3545"
}
```

### 範例 2：整合至其他 skill

在 `auto-update.skill.md` 中：

```markdown
## 步驟 1：解析 Figma JSON

呼叫 `parse-json` 模組（位於 `modules/parse-json.md`）：

- 輸入：用戶提供的 Figma JSON
- 輸出：`src/temp/primitive.json` 和 `src/temp/semantic.json`
- 驗證：確認檔案已生成且格式正確
```

---

## 限制與注意事項

1. **不處理漸層色**：僅支援純色（solid color）
2. **Alpha 通道處理**：
    - 保持原始格式，不主動新增或移除 alpha
    - 原本有 alpha（`#RRGGBBAA`）→ 保留
    - 原本無 alpha（`#RRGGBB`）→ 不加
3. **重複 key 處理**：
    - 若同名 key 有多個值 → 取最後一個，並警告
4. **特殊字元**：
    - 色族名稱僅允許 `a-z`, `0-9`, `-`, `_`
    - 不符合者自動轉換（如空格 → `-`）

---

## 測試案例

### 測試 1：簡單格式

**輸入**：

```json
{
    "primary/500": "#0066cc",
    "gray/100": "#f8f9fa"
}
```

**預期輸出**：

- `primitive.json` 包含 `primary` 和 `gray` 色族
- `semantic.json` 為空（無語意色）

### 測試 2：混合格式

**輸入**：

```json
{
    "styles": {
        "colors": [
            { "name": "color01/500", "hex": "#0066cc" },
            { "name": "danger", "hex": "#dc3545" }
        ]
    }
}
```

**預期輸出**：

- `primitive.json` 包含 `color01`
- `semantic.json` 包含 `danger`

### 測試 3：不可解析

**輸入**：

```json
{
    "colors": ["primary", "secondary"]
}
```

**預期行為**：

- 拒絕解析，顯示錯誤訊息
- 要求用戶重新提交包含色值的 JSON

---

## 版本記錄

- **v1.0**（2026-05-27）：初始版本，支援基本 JSON 解析與分類

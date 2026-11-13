# 複用指南：將 figma-token-sync 移植到其他專案

本 Skill 設計為可移植的獨立流程，以下步驟說明如何在非 DesignVault 的專案中建立相同的 Figma Token 同步機制。

---

## 步驟 1：複製必要檔案

將以下檔案複製到你的專案：

```bash
# 複製 Style Dictionary 設定
cp skills/figma-token-sync/config/style-dictionary.config.js <your-project>/

# 複製 tokens 範本（選用，作為空白參考）
cp skills/figma-token-sync/templates/tokens-template.css <your-project>/src/styles/
```

---

## 步驟 2：安裝依賴

```bash
npm install -D style-dictionary @tokens-studio/sd-transforms
```

---

## 步驟 3：調整 style-dictionary.config.js

修改設定檔中的路徑，對應你的專案結構：

```js
// 修改以下路徑
source: ['tokens.json'],          // tokens.json 的位置
buildPath: 'src/styles/',         // tokens.css 的輸出目錄
```

---

## 步驟 4：設定 Figma Tokens Studio

務必確認：

| 設定項目 | 正確值 |
|---|---|
| Token Format | W3C DTCG（非 Legacy） |
| 分組層數 | 最多三層 |
| 命名字元 | 小寫英文 + 數字 + 連字號 |

---

## 步驟 5：更新 copilot-instructions.md（或同等設定）

在你的專案的 AI 設定檔中加入設計系統約束：

```markdown
## Design System Constraints

**Tech Stack**: [你的 tech stack]
**Design Tokens**: src/styles/tokens.css

Rules:
- ALWAYS use CSS variables from tokens.css instead of hardcoded values
- NEVER hardcode HEX colors
- [依你的專案補充其他規則]
```

---

## 領域字典自訂

若你的專案使用不同的 Category 名稱，在 `style-dictionary.config.js` 中的 `parsers` 區塊可加入名稱映射。

常見的替換：

| 你的 Figma 命名 | 建議標準化為 |
|---|---|
| `colours/` | `color/` |
| `font-size/` | `typography/size/` |
| `border-radius/` | `radius/` |
| `gap/` | `spacing/` |

---

## 驗收標準

移植完成後，執行以下確認：

- [ ] `npx style-dictionary build` 執行成功，無 error
- [ ] `src/styles/tokens.css` 已生成，變數名符合 `--[category]-[variant]-[modifier]` 格式
- [ ] 在 Pencil 執行 `Sync Pencil variables from tokens.css`，Variables Panel 出現正確 token
- [ ] Pencil AI 生成 code 時使用 `var(--*)` 而非 hardcode 值

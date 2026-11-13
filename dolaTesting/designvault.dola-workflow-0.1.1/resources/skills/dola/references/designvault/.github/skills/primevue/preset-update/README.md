# preset-update 模組架構

## 檔案結構

```
preset-update/
├── auto-update.skill.md      # 自動化更新（強制腳本優先）
├── manual-update.skill.md    # 手動編輯（備用方案）
├── modules/                  # 共用模組
│   ├── parse-json.md         # 解析 Figma JSON
│   ├── validate-tokens.md    # 驗證 token 引用
│   └── improve-checklist.md  # 寫入改善清單
├── updateToken.mjs           # 腳本：注入 primitive tokens
├── TokenDebugPanel.vue       # 工具：瀏覽器端驗證
└── README.md                 # 本檔案
```

---

## 使用流程

### 預設路徑：自動化更新

```bash
@auto-update "更新主題色"
```

1. 環境檢查（tokens.js、updateToken.mjs、Node.js）
2. 解析 JSON（呼叫 `parse-json` 模組）
3. 執行腳本（強制，不跳過）
4. 驗證（呼叫 `validate-tokens` 模組）

---

### 備用路徑：手動編輯

**僅當腳本失敗時使用：**

```bash
@manual-update "修改 primary.500 為 #ff0000"
```

**限制：**

- 單次只能修改 ≤5 個 token
- 自動記錄到 develop-note/manual-edits.log

---

## 模組說明

### `modules/parse-json.md`

- **輸入**：Figma JSON
- **輸出**：primitive.json + semantic.json
- **可獨立使用**：✅

### `modules/validate-tokens.md`

- **輸入**：tokens.js 路徑
- **輸出**：違規項 / 警告項 / 合規項
- **可獨立使用**：✅

### `modules/improve-checklist.md`

- **輸入**：警告項列表
- **輸出**：寫入 develop-note/improve-checklist.md
- **可獨立使用**：✅

---

## 設計原則

1. **腳本優先**：預設使用 auto-update
2. **可追溯性**：所有手動操作記錄到日誌
3. **模組化**：共用邏輯獨立為模組，可複用
4. **驗證自動化**：修改後自動運行 validate-tokens

---

## 待實現

- [ ] auto-update.skill.md 完整內容
- [ ] manual-update.skill.md 完整內容
- [ ] modules/parse-json.md 完整邏輯
- [ ] modules/validate-tokens.md 掃描演算法
- [ ] modules/improve-checklist.md 檔案操作
- [ ] develop-note/manual-edits.log 日誌格式
- [ ] 合併 key 衝突的處理模組

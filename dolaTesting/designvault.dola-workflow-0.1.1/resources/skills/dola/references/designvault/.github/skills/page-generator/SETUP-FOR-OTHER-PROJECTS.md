# Page Generator — 在其他專案中使用

> 📖 **完整安裝指南**：[根目錄 SETUP-GUIDE.md](../../../README.md)

Page Generator 根據需求描述產出符合現有結構的切版頁面。

---

## ⚡ 快速開始

### 複製檔案

```bash
cp -r /path/to/DesignVault/skills/page-generator /path/to/your-project/skills/
```

### 配置 VS Code

編輯 `.vscode/settings.json`：

```json
{
  "github.copilot.chat.codeGeneration.instructions": [
    { "file": "skills/page-generator/SKILL.md" }
  ]
}
```

重啟 VS Code，在 Copilot Chat 中試試：

```
請幫我建一個「公告管理」頁面，包含搜尋、列表、分頁
```

---

## 首次使用的客製化設定

### 方式 A：AI 自動掃描（推薦）

安裝完成後，讓 AI 自動掃描你的 `.html` 和 `.scss` 檔案並填入設定。
複製以下 Prompt 貼入 Copilot Chat，AI 會自動掃描並填入所有設定：

> 💡 預設掃描所有頁面。若只想先掃描部分頁面，將 `掃描範圍：全部` 改為指定檔案，例如：  
> `掃描範圍：login.html, index.html, order-list.html, personal-data.html`

````
請幫我自動設定 page-generator skill。依序完成以下三件事：

掃描範圍：全部

### 任務 1：掃描頁面結構
依照「掃描範圍」掃描 .html 頁面檔（排除 node_modules、macros、layout）。
- 若掃描範圍為「全部」，掃描專案內所有 .html 頁面檔
- 若掃描範圍為指定檔案，僅掃描列出的檔案

提取：
- 檔名、頁面類型、標題（pageSetting.title 或 <h2>）、activeNav 值
- 為列表頁/表單頁/詳情頁/儀表板/登入頁各找出代表頁面
→ 寫入 skills/page-generator/references/page-patterns.md

若為部分掃描，在 page-patterns.md 頂部加入：
```
> 📝 本次掃描範圍：[列出檔名]（共 N 個頁面）
> 📅 掃描日期：YYYY-MM-DD
> ⚠️ 尚未掃描的頁面請於後續補充。
```

### 任務 2：掃描 CSS class
掃描本專案所有 .scss/.css 檔（排除 node_modules、vendor），提取：
- 所有自訂 class（非 Bootstrap 預設），按色彩/佈局/頁面專屬分類
- 擴充的間距、字體大小定義
→ 寫入 skills/page-generator/references/class-inventory.md

### 任務 3：更新 SKILL.md
根據上面兩份文件的內容，更新 SKILL.md 中的：
- activeNav 對照表
- 色彩系統表格
→ 修改 skills/page-generator/SKILL.md

完成後移除所有 ⚠️ TODO 標記。
````

### 方式 B：手動調整

1. **`SKILL.md`** — 修改以下章節以符合你的專案：
   - `activeNav` 對照表 → 改為你的導航結構
   - 模板繼承結構 → 改為你的 layout 檔案名稱
   - 色彩系統 → 改為你的自訂色彩 class
   - 頁面類型 → 加入你專案的頁面範例

2. **`references/class-inventory.md`** — 更新為你專案的現有 class 清單

3. **`references/page-patterns.md`** — 更新為你專案的頁面模式

### 選擇性調整

- 格線系統慣例（如果你不用 Bootstrap）
- 圓角/間距慣例
- 輸出格式（如果你不用 Nunjucks）

---

## 問題排查

- ❓ Copilot 看不到 Skill？→ 檢查 `.vscode/settings.json` 路徑
- ❓ 產出的頁面結構不對？→ 確認 `references/page-patterns.md` 已更新
- ❓ 使用了不存在的 class？→ 確認 `references/class-inventory.md` 已更新

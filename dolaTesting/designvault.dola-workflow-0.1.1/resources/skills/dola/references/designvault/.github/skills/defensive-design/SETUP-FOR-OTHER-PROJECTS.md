# Defensive Design — 在其他專案中使用

> 📖 **完整安裝指南**：[根目錄 SETUP-GUIDE.md](../../../README.md)

Defensive Design 提供四層 UI 韌性審查。

---

## ⚡ 快速開始

### 複製檔案

```bash
cp -r /path/to/DesignVault/skills/defensive-design /path/to/your-project/
```

### 配置 VS Code

編輯 `.vscode/settings.json`：

```json
{
  "github.copilot.chat.codeGeneration.instructions": [
    { "file": "skills/defensive-design/SKILL.md" }
  ]
}
```

重啟 VS Code，在 Copilot Chat 中試試：

```
請幫我做防禦性設計審查
[描述你的設計]
```

---

## 客製化

編輯 `SKILL.md` 調整：
- 五態優先順序
- Nielsen Heuristics 檢查項目  
- Block / Revise / Allow 觸發條件

詳見 `checklist/` 目錄中的審查清單。

---

## 問題排查

- ❓ Copilot 看不到 Skill？→ 檢查 `.vscode/settings.json` 路徑
- ❓ 需要自訂清單？ → 在 `checklist/` 目錄新增檔案


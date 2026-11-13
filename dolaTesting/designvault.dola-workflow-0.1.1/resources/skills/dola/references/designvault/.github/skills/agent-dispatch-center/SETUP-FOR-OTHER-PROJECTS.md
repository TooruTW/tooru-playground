# 在其他專案中整合 agent-dispatch-center Skill

本指南協助設計團隊在自己的專案中啟用 AI 調度中心（/dispatch），自動分析問題並分流至對應 Agent。

---

## 整合步驟

### 步驟 1：新增 DesignVault 為 Submodule

```bash
git submodule add https://github.com/your-org/DesignVault.git designvault
git submodule update --init --recursive
```

### 步驟 2：配置 VS Code 載入 Skill

在專案根目錄建立或編輯 `.vscode/settings.json`：

```json
{
  "github.copilot.chat.codeGeneration.instructions": [
    {
      "file": "designvault/skills/agent-dispatch-center/SKILL.md"
    }
  ]
}
```

### 步驟 3：確認觸發方式

整合完成後，在 GitHub Copilot Chat 中輸入：

```
/dispatch 幫我評估這個設計
```

或自然語言：「幫我看看這個設計」、「幫我 review」——調度中心會自動分流。

---

## 依賴

- 建議同時整合 `a11y`、`defensive-design`、`design-rules` 等 Skills 以發揮最大效益

## 相關文件

- [SKILL.md](SKILL.md) — 完整 Skill 規格
- [routing-table.md](routing-table.md) — 調度路由表

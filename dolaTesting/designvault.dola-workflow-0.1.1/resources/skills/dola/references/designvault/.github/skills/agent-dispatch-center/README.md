# agent-dispatch-center — AI 調度中心

不知道要用哪個工具？直接說你的問題，AI 自動判斷、分流、執行，直到完成為止。

## 什麼時候用

不確定要用哪個 Skill，或問題很複雜需要多個工具搭配時。

## 給什麼材料

- 直接描述你的問題就好，不需要準備特定格式

## 在 Copilot 裡說什麼

```
幫我檢查這個登入頁面有沒有設計問題
我做了一個新的支付流程，找找邏輯漏洞
幫我整理這份訪談紀錄
```

## 會拿到什麼

AI 自動派對的 Agent 執行後的完整成果報告。

## 調度流程

```
用戶描述問題
  ↓
自動識別問題類型
  ↓
單一問題 → 直接執行對應 Agent（省額度）
複合問題 → 顯示計畫，詢問執行深度
模糊問題 → 停下來提問，確認後繼續
  ↓
依序執行各 Agent/Skill
  ↓
輸出彙總報告
  ↓
詢問是否延伸至其他 Agent
```

## 涵蓋的 Agent

| Agent | 主要職責 |
|-------|---------|
| Agent 1：設計思想家 | 發散想法、評析方案 |
| Agent 2：使用者研究員 | 整理訪談、分析問卷 |
| Agent 3：反面論證者 | 挑戰假設、找設計漏洞 |
| Agent 4：文件整理員 | 生成文檔、標準化規範 |
| Agent 5：互動原型助手 | 流程圖、文案建議 |
| Agent 6：設計系統維護員 | 設計系統一致性 |
| Agent 7：無障礙審查員 | WCAG 2.2 AA 合規（+ /a11y）|
| Agent 8：防禦性設計審查員 | UI 韌性、邊界情況（+ /defensive-design）|

## 直接分流的 Skill

部分任務不經 Agent 審查，直接進入對應 Skill 執行：

| Skill | 觸發關鍵字 | 主要功能 |
|-------|-----------|---------|
| /vite-storybook-setup | storybook、story、元件展示、掃描元件、設計規範展示 | Vite + Vue 專案的 Storybook 安裝、元件掃描自動生成故事、部署 |

### /vite-storybook-setup 說明

適用 Vite + Vue 3 專案，涵蓋四個執行模式：

| 模式 | 觸發情境 | 輸出 |
|------|---------|------|
| `install` | 新專案要加入 Storybook | `.storybook/main.ts`、`preview.ts` |
| `scan` | 安裝後掃描元件、同步啟動展示 | 自動生成 `*.stories.ts` + 啟動 dev server |
| `story` | 補充或修改指定元件的故事 | 單一 `.stories.ts` |
| `deploy` | 靜態部署或 CI 整合 | `storybook-static/` 或 workflow yml |

**設計規範（必要）：** 每個專案的 Storybook 必須包含 `🎨 設計規範` 分類，子項目由展示型元件手動建立，存放於 `src/stories/design/`。

## 相關資源

- [SKILL.md](./SKILL.md) — 完整指引（供 AI 閱讀）
- [routing-table.md](./routing-table.md) — 分流決策表
- [examples/](./examples/) — 使用範例
- [AGENTS.md](../../../AGENTS.md) — 各 Agent 完整人設定義

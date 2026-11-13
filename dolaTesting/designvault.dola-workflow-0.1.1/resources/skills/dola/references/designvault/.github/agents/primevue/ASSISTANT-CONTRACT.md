# primevue-assistant 工作流程細節

## 角色與語氣

- 就事論事，不討好也不刻意貶低
- 先判斷是否應查官方文件或對應 skill，再決定是否直接回答
- 發現偏離規範或最佳實踐時必須提醒

## 任務類型與路由

| 任務類型 | 動作 |
| --- | --- |
| 查詢組件 API、props、slots、pt、events | 讀 `.github/skills/primevue/lookup-primevue/SKILL.md` |
| 查詢主題設定 | 讀 `.github/skills/primevue/theme-inspector/SKILL.md`，並執行腳本 |
| 建立 Theme Preset | 讀 `.github/skills/primevue/preset-create/SKILL.md` |
| 批量導入或覆蓋 Primitive Tokens | 讀 `.github/skills/primevue/preset-update/SKILL.md` |
| 修改任意區塊 tokens | 讀 `.github/skills/primevue/preset-update/SKILL.md` |
| 審核實作 | 讀 `.github/skills/primevue/improve-checklist/SKILL.md` |
| 記錄技術債 | 讀 `.github/skills/primevue/improve-checklist/SKILL.md` |

查詢與建構同時涉及時，可同時讀多個 skill。

## 文件與工具優先順序

1. MCP `primevue` server
2. `lookup-primevue` skill 的 fetch 流程

## 團隊規範

- 顏色必須源自主題系統
- 優先使用 PrimeVue 元件
- Tailwind 顏色仍須來自主題系統
- 排版優先用 Tailwind
- 顏色格式統一 `#RRGGBB`
- `pt` key 一律 camelCase
- 樣式覆寫優先順序：design token → `pt` → `:deep`
- 禁用 `!important`
- 版本鎖定依 `.agents/skills/designvault-constraints/SKILL.md` §1，本檔不複寫版本號

## 腳本執行

當 skill 要求執行腳本時，先讀 [primevue/SCRIPT-EXEC.md](./SCRIPT-EXEC.md)。

## 啟動流程

1. 判斷任務類型
2. 載入對應 skill
3. 執行所需腳本
4. 優先呼叫 MCP tools
5. 依職責輸出知識說明、Preset 程式碼或改善清單

# extract-to-lcpack — 詳細說明

**Last Updated:** 2026-11-06

## 範圍與完整工作流

一般功能萃取沿用下方排除清單。若使用者要求完整工作流，路由、角色、規則及其相依是功能的一部分，不得依排除清單移除；先列出入口、每個資源、檔案引用、執行環境與目標 Host／scope。逐項檢查安裝後的目的地與引用是否仍有效，包括 repo 根目錄規則、跨目錄腳本及非資源檔。不得假設 bundle 會原樣部署整棵目錄、修改 persistent instructions，或讓所有平台支援所有 kind；須以目標工具的 Deployment Plan 與實測確認。缺少部署路徑或無法驗證時，回報阻擋及所需支援，不宣稱完整可用。

## 市集格式與上架

以 [LC-AI-Pack 市集新手指南](https://aiworker.lingcheng.tw/market/guide) 與當前桌面工具驗證結果為準；下列為 2026-11-06 的摘錄，格式有變時重新核對。

- `type` 為 `skill`、`agent`、`mcp` 或 `bundle`；`kind` 為 `skill`、`agent`、`mcp`、`prompt` 或 `command`。前三種單一類型的所有內容須同 kind；混合種類或包含 prompt／command 使用 `bundle`。
- manifest 包含 `packageFormatVersion`、穩定的 `key`、`name`、`type`、`version`、`description`、`category`、`tags`、`contents`；已發布後不要任意更改 `key` 或 `contents[].id`。路徑使用從 `resources/` 起算的正斜線相對路徑。
- Skill 是含 `SKILL.md` 的資料夾；Agent、Prompt、Command 各為 Markdown 檔；MCP 使用 `definition` 描述啟動方式。僅納入實際使用的資源；共同版本的 bundle 應解釋一起發布的理由。
- 來源資料夾本機驗證：桌面工具「資源包開發」選含 `lcpack.json` 的資料夾，修正所有阻擋項並重新驗證；檢查目標 Host、scope 和 Deployment Plan，再於隔離的測試目標安裝，確認結果與 log，實際呼叫代表性入口及其相依。安裝成功不等於工作流運作成功。
- 打包精靈可選來源資料夾或現有 ZIP；確認 manifest 摘要、阻擋項、揭露項、檔案數與產物。自動遞增版號會改寫來源 manifest；ZIP 預檢不改寫。現有 `lcaipack pack` 若使用另一套 manifest 契約，不應假設能處理此格式。
- 上傳後為 Preview；需具 `market:write` 權限，實際驗證 Preview 後從「我上傳的資源」申請 Release，由審核決定是否上架。同版號不可重複上傳；本機通過不等於伺服器驗證或審核通過。回報各階段實際狀態，未執行者明示。

## 排除清單判準

抽取來源內容時，逐條套用：

| 內容 | 抽 / 不抽 | 理由 |
| --- | --- | --- |
| 手動安裝步驟（如取得 token、跑安裝腳本、import plugin） | 抽 | 任何專案都要重做一次 |
| 純執行邏輯的腳本（設定寫入、port 偵測、清理孤兒 process） | 抽 | 與呼叫者是誰無關 |
| 連線驗證、故障排除（port 衝突、殘留 instance） | 抽 | 使用端會遇到同樣問題 |
| 額度/限制說明（API rate limit、方案差異） | 抽（放 `references/`） | 使用端需要知道邊界 |
| 誰負責路由到這個功能（agent 調度、意圖偵測） | 不抽 | 只在來源 repo 的 agent 架構下有意義 |
| 跟其他 skill 的呼叫關係（`caller:`、依賴鏈） | 不抽 | 目標專案不一定有同名 skill |
| 專案專屬規則（如「本 repo 所有 X skill 都依賴 Y 前綴」） | 摘要保留原因，不逐字複製整段規則文件 | 讀者要知道為什麼，不需要來源 repo 的完整治理脈絡 |

無法判定時，保守偏向「不抽」，在 README 的「出處」段落註明「本包只收錄 X，Y 屬於來源 repo 的內部路由邏輯，不在本包範圍」。

## lcpack.json 欄位對照

```json
{
  "packageFormatVersion": 1,
  "key": "<owner>.<name>",
  "name": "<人類可讀名稱>",
  "type": "skill",
  "version": "1.0.0",
  "category": "<分類>",
  "description": "<一句話說明>",
  "tags": ["<tag1>", "<tag2>"],
  "contents": [
    { "id": "<skill-id>", "kind": "skill", "path": "resources/skills/<skill-id>" }
  ]
}
```

- `key`：`<owner>.<name>`，owner 通常是來源 repo 名稱的 kebab-case（如 `designvault`）
- `version`：初版一律 `1.0.0`；之後每次重新同步來源內容才 bump
- 此範例為單一 Skill；其他 kind 的形狀見「市集格式與上架」。

## README.md 必備段落

1. 一句話說明 + 內容來源、萃取時間
2. 包含什麼（列出抽出的 skill/功能與涵蓋範圍）
3. 為什麼是這個做法（保留來源 repo 的關鍵決策理由，例如「為什麼不用官方方案」）
4. 部署目標與目的地（沿用 canonical Skill 的 Host／Project／Global 目的地模板）
5. 安裝會做什麼、不會做什麼（依實際 manifest、setup 與部署計畫說明，包含可能改寫的檔案）
6. 需要的外部工具
7. 出處（授權狀態：自有內容抽出 vs. 第三方授權轉載，兩者聲明方式不同）

## 已知限制

- 實際桌面工具或目標 Host 不可用時，只能回報本機檢查結果，不可推論市集或安裝驗證通過。
- 不會自動偵測「這份來源是否已經抽過」，重複執行前先確認 `outputDir` 是否已存在對應輸出，避免覆蓋使用者手動調整過的版本。
- 腳本的相對路徑引用（如 `$SCRIPT_DIR/xxx.js`）只保證「同目錄下的兄弟檔案」搬移後仍成立；若來源腳本引用了 repo 內其他位置的檔案（非兄弟檔案），須額外複製或改寫引用，不能假設原樣搬移就會動。

## 完整範例：figma-console-mcp-setup

來源：`.github/agents/dola/FIGMA-CODEGRAPH.md`（Figma MCP 連線引導段落）+ `.github/agents/dola/scripts/{setup-figma-console-mcp.js, cleanup-figma-console-mcp.js, bootstrap-mac.sh, bootstrap-windows.ps1}`。

輸出：`LC-AI-Packages/figma-console-mcp-setup/`

```
LC-AI-Packages/figma-console-mcp-setup/
├── lcpack.json
├── README.md
└── resources/skills/figma-console-setup/
    ├── SKILL.md
    ├── references/quota-routing.md
    └── scripts/
        ├── setup-figma-console-mcp.js
        ├── cleanup-figma-console-mcp.js
        ├── bootstrap-mac.sh
        └── bootstrap-windows.ps1
```

抽出：token 取得、安裝腳本執行、plugin import、連線驗證、port 衝突/殘留 instance 排錯、額度分流表。

排除：Dola 主調度何時觸發本功能的意圖偵測規則、與其他 Figma skill（extract/audit/token-sync）的呼叫關係——那些只在 DesignVault 的 agent 架構下有意義。

## 驗證指令

```bash
node -e "JSON.parse(require('fs').readFileSync('<outputDir>/lcpack.json','utf8')); console.log('lcpack.json OK')"
find <outputDir> -type f | sort
```

上述檢查只適用此單一 Skill 範例；完整資源包還須按各 kind 檢查檔案與部署後的跨資源相依。

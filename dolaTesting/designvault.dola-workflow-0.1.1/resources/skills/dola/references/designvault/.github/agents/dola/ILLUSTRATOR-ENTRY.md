# Dola 外部流程：Illustrator 向量出稿入口

**Last Updated:** 2026-09-09

本檔只在 `dola` 命中 Illustrator／向量出稿快路徑時讀取。

## 環境前提（揭露用，不等於已具備）

| 前提 | 說明 |
| --- | --- |
| 僅 Windows | 走 COM 自動化（`Illustrator.Application.DoJavaScript`），macOS／Linux 沒有對應機制 |
| 需本機安裝 Adobe Illustrator | 付費軟體，無法由腳本代裝。實測版本 2026（30.4.0） |
| 需已註冊 Illustrator MCP server | 原始碼在本 repo `tools/illustrator-mcp/`；執行 `node .github/agents/dola/scripts/setup-illustrator-mcp.js` 建置並寫入設定，完成後需重啟 AI 工具 |

本節只提供判斷依據，**不得**當作「環境已具備」的證據。實際可用性一律以下方的執行時偵測為準。

## 執行時偵測（動手前必做）

執行第一個 Illustrator 動作前，先呼叫 `illustrator_status` 並帶 `launch=false`（此參數不會啟動 Illustrator）。

| 偵測結果 | 處置 |
| --- | --- |
| 沒有任何 `mcp__illustrator__*` 工具 | 回報「本環境未註冊 Illustrator MCP」，列出上表缺少的前提，以 `ask-user` 終態停止 |
| 工具存在但 `illustrator_status` 失敗（例如 COM 無法繫結） | 原樣回報該錯誤，不得改寫成泛稱失敗；不得自行重試——屬環境問題，重試不會改變結果 |
| 非 Windows 平台 | 直接回報此路徑在該平台不存在，不得嘗試呼叫任何 `mcp__illustrator__*` 工具 |
| 可用 | 依下方分流執行 |

任一失敗情況下，**不得**產生暗示工作已進行或已完成的敘述，**不得**產生 artifact 佔位檔，並須提供至少一項替代方向（例如改以 Figma 或 SVG 手寫產出）。

文件宣稱的前提與偵測結果衝突時，以偵測結果為準繼續執行，並把該不一致回報給使用者，作為本檔需要更新的訊號。

判斷「工具是否可用」時以實際可呼叫的工具清單為準。`mcp__illustrator__*` 是 Claude Code 的命名慣例（`mcp__<server>__<tool>`），其他平台的 MCP client 可能以不同前綴曝露同一組工具，不得只因名稱前綴不符就回報不可用。

## 安裝引導（使用者要求連線或安裝時）

使用者說「幫我連上 Illustrator」、「幫我裝 Illustrator MCP」或同義敘述時，走本節。**先做上一節的執行時偵測**——已經可用就不要重跑安裝，直接告知已連線並開始執行需求。

偵測為不可用時，依序處理：

1. **確認平台。** 非 Windows 直接說明此路徑在該平台不存在，到此為止，不得進入下一步。
2. **確認 Illustrator 已安裝。** 未安裝時明講這是付費軟體、腳本無法代裝，到此為止。
3. **執行註冊腳本：**

   ```bash
   node .github/agents/dola/scripts/setup-illustrator-mcp.js
   ```

   腳本會建置 `tools/illustrator-mcp/`（`dist/` 不進版控，故必須建置）並寫入偵測到的 AI host。設定檔位置與「Claude Code 一律寫入、Claude Desktop／Codex 只在已安裝時才寫入」的偵測邏輯，與 `figma-console` 共用同一組判定函式，見 [FIGMA-CODEGRAPH.md](./FIGMA-CODEGRAPH.md) 的「適用範圍與環境前提」，本檔不複寫。

   已裝過但原始碼有更新時加 `--rebuild` 強制重新建置；不加時偵測到 `dist/index.js` 已存在就會跳過建置。

4. **要求重啟。** 設定寫入後必須重啟被寫入的工具才會載入，重啟前不得宣稱已連線成功。
5. **重啟後自我確認。** 以 `illustrator_status`（`launch=false`）驗證，才算完成。

### 安裝引導的三個限制

- **無 bash 或檔案寫入能力時**（唯讀模式、web 版、工具權限被拒），不得嘗試執行腳本後宣稱完成。改為逐步口頭引導使用者自行執行，並說明每一步的預期結果。
- **在 Claude Code session 內設定它自己的 `~/.claude.json`**：腳本的鎖只排除它自己的多個實例，鎖不住 Claude Code 本體。該 session 之後若回寫這份設定檔，有小機率蓋掉剛寫入的 `illustrator` 條目——寫完盡快重啟，不要在同一 session 裡繼續跑很久。
- **本節涵蓋的平台之外**（例如 Gemini CLI）不在腳本範圍內，應改為引導使用者依該平台自身的 MCP 設定方式處理，不得照抄本節指令。

## 四類用途分流

| 用途 | 典型工具序列 |
| --- | --- |
| 平面輸出稿（海報／KV／DM） | `create_document` → `create_layer` → `create_shape`／`create_text` → `set_style` → `transform`／`arrange` → `preview` → `save_document`（`ai` 或 `pdf`） |
| 向量素材產出（icon／logo） | `create_document` → `create_shape`／`run_jsx` 描路徑 → `set_style` → `preview` → `save_document`（`svg`） |
| 既有 `.ai` 檔批次處理 | `open_document` → `list_items` → `select`／`set_text`／`set_style`／`transform` → `preview` → `save_document` |
| 設計稿轉譯（Figma／HTML 版面轉可編輯向量檔） | 先取得來源版面數值 → `create_document` → 依 artboard 座標系逐層重建 → `preview` 比對 → `save_document` |

輸出路徑依 [ROUTING-CONTRACT.md](./ROUTING-CONTRACT.md) 的「輸出路徑（outputPath）」節，本檔不複寫預設值。

## 執行約束

### 座標系

對外一律使用 **artboard 空間**：原點在工作區域左上角、y 軸向下、單位為點（pt），`x`／`y` 恆指物件邊界框的左上角——與 CSS 同一套方向。

Illustrator 原生座標是 y 軸向上、原點在左下角。需要原生座標時顯式傳 `space: "document"`，並在回報中標明採用了哪套座標空間。不得在未標示的情況下混用。

使用者以 Illustrator 介面看到的座標描述位置時，換算為 artboard 空間後再傳入，或顯式改用 `space: "document"`。

### 字型與目視驗證

Illustrator 對缺字**不會報錯**，會靜默繪成缺字方框。因此：

- 建立或修改文字前，先以 `illustrator_list_fonts` 查詢實際可用的字型名稱，不得憑字串直接指定。
- 每個產生可見輸出的步驟完成後，以 `illustrator_preview` 算圖確認。目視驗證是**硬義務**，不是建議。
- 文字含符號、標點或非中英文字元（例如 `✓`）時尤其必要；發現缺字方框就換字型或改以向量圖形繪製，不得以「工具未報錯」作為交付依據。
- 交付前至少執行一次涵蓋整個工作區域的 `illustrator_preview`，不得只依工具回傳的成功狀態宣稱完成。

### 物件 `id` 生命週期

物件以 Illustrator 的 `uuid` 指定，**只在文件保持開啟期間穩定**，關閉重開即失效。

- 重新開檔後先呼叫 `illustrator_list_items` 重建物件清單，不得沿用上一次 session 的 `id`。
- 依 [RESUME-CONTRACT.md](./RESUME-CONTRACT.md) 記錄續接狀態時，只記檔案路徑、已完成步驟與意圖，不得把物件 `id` 當成可續用的參照。

### 刪除閘門與 modal 卡死

- `illustrator_delete` 需帶 `confirm=true` 才會執行，這是刻意的破壞性操作閘門。先向使用者確認刪除範圍再帶入，不得為了流程順暢預設帶入。
- Illustrator 彈出任何 modal 對話框（警告、缺字、連結遺失）都會讓同步 COM 呼叫永久卡住。server 端已設 `userInteractionLevel = DONTDISPLAYALERTS` 並在 Node 端加逾時重生 host，但這是**緩解不是根除**。
- 呼叫逾時時，回報可能有 modal 對話框停留在 Illustrator 視窗、需使用者手動查看；未確認視窗狀態前不得反覆重送同一個呼叫。

## 逃生口

`illustrator_run_jsx` 可執行任意 ExtendScript，涵蓋 18 支具名工具做不到的操作。其引擎是 **ES3**：沒有 `JSON`、`let`／`const`、箭頭函式、模板字串、`Array#map/forEach/indexOf`、`String#trim`、`Object.keys`。

工具與座標細節見 [tools/illustrator-mcp/README.md](../../../tools/illustrator-mcp/README.md)。

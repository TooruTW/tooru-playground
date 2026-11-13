# Agent 層（dola / collab / la-\*）— 部署到其他專案

**Last Updated:** 2026-08-27

`.github/` 由 lcaipack 打包後原封不動部署到其他專案，給非 DesignVault 維護者使用。內容跟本體逐位元組相同，但部署對象缺少本體根目錄的其他資產（`openspec/`、`memory/`、git 歷史、`package.json`/`node_modules`）。多數情況下沒有影響，因為 `.coord/` 等狀態目錄由 skill 自己 bootstrap；以下是仍需要人工確認的前置條件。

---

## 前置條件

### 1. 目標目錄必須是 git repo

牽涉 commit / diff 留痕的 handoff（`la-implementer` 完成實作、`/collab` worker 產出）預期目標目錄有 git 歷史可留痕。

- 部署對象若尚未 `git init`，這類 handoff 執行到留痕步驟時必須阻塞並回報缺口，不得靜默跳過
- 建議在部署 `.github/` 之前，先確認目標目錄已是 git repo（或先 `git init`）

### 2. `project-html-extender` 的母版路徑跨資料夾限制

`project-html-extender` 讀取母版/參考頁時，路徑由使用者當次呼叫給定，不要求母版與 `.github/` 部署在同一棵目錄樹下。但實際能不能讀到，取決於呼叫工具（GitHub Copilot、Claude Code 等）的檔案存取範圍：

- 多數 AI 編輯器工具會把檔案存取限制在目前開啟的 workspace 內，跨資料夾的絕對路徑不保證能讀到
- 若母版在另一個專案，建議：把 `.github/` 部署到與母版同一個 workspace 根目錄，或在編輯器開 multi-root workspace 讓兩邊都在存取範圍內
- 若讀取失敗，`project-html-extender` 應依既有錯誤規則回報缺口並建議改用 `demo-html-generator`，不得假裝讀到內容硬做延伸頁

### 3. `openspec-*` / `opsx-*` 不適用於部署對象

見 [AI-MANIFEST.md 第 8 節](../AI-MANIFEST.md#8-跨專案部署範圍)：這組 skill 只管理 DesignVault 本體變更，部署對象專案不應觸發。

**例外——骨架初始化**：`dola` 派工到部署對象專案前，若該專案缺少 OpenSpec 骨架（`openspec/config.yaml` 不存在），SHALL 先詢問使用者是否要初始化，取得同意後才建立骨架，不得強制安裝；使用者不同意時依既有降級規則繼續派工。這個例外只涵蓋「建立空骨架」本身，骨架建立完成後，`openspec-*`/`opsx-*` 系列 skill 仍不得在該部署對象專案觸發，見 [dola/TARGET-PROJECT-BOOTSTRAP.md](./dola/TARGET-PROJECT-BOOTSTRAP.md)。

---

## 不需要處理的項目

- `.coord/`：`/collab` 首次使用時 Driver 自動建立，不需手動預先建立或從本體搬移
- `admin-html-generator-kit` 的 `npm run generate-*` 維護流程：只在編輯 `design.md` 維護規則本身時需要，部署對象日常只讀已生成好的 `generated/sa-one-click-prompt.md`，不需要 `package.json`/`node_modules`

---

## 問題排查

- ❓ `la-implementer` 或 `/collab` worker 完成後沒有留痕／commit？→ 確認目標目錄是否為 git repo
- ❓ `project-html-extender` 說讀不到母版？→ 確認母版路徑是否在呼叫工具目前開啟的 workspace 範圍內
- ❓ 使用者在部署對象專案叫出 `/opsx:propose` 等指令？→ 提醒這組指令只管本體，部署對象專案的變更管理不在其範圍
- ❓ `dola` 幫目標專案建了 OpenSpec 骨架，但 `/opsx:propose` 等指令仍不能用？→ 這是預期行為：骨架初始化只是例外允許的一次性動作，`openspec-*`/`opsx-*` 系列 skill 本身不因骨架已存在而破例，該專案的變更管理需求應改用該專案自己的工具鏈

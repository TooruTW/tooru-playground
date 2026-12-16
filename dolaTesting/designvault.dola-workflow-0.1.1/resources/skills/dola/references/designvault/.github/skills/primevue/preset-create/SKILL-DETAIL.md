---
name: preset-create
description: "引導使用者從零建立第一份 PrimeVue v4 Theme Preset（definePreset）。根據專案 design token 與選定的 base theme，產出可直接使用的 preset 檔案。"
---

# preset-create

本 skill 為一次性工作流，負責引導使用者完成 PrimeVue v4 `definePreset()` 的初始建立。

---

## 前置條件

執行前確認專案已安裝：

- Vue 3
- PrimeVue v4
- @primeuix/themes

未滿足則停止並提示使用者完成安裝。

---

## 參考資料

執行開始時，先透過 `lookup-primevue` skill 查詢以下文件：

- PrimeVue v4 Styled Mode：`https://primevue.org/llms/pages/styled.md`
- 各 base theme 的 preset token 結構

---

## 執行流程

### Step 1 — 問答收集

使用 `vscode_askQuestions` 工具收集使用者選擇，依據回答決定後續流程。

#### 第一輪問答

使用 `vscode_askQuestions` 收集以下問題：

**Q1. 是否有前後台之分？**

- 選項：「否」、「是」
- 若選「是」→ 進入 Q1-b

**Q1-b. Router 已設定好了嗎？**（僅在 Q1 選「是」時詢問）

- 選項：「還沒」、「好了」、「沒有要用 router」
- 處理邏輯：
    - **還沒**：停止。提示：「請先設定好 Vue Router，再重新呼叫此 skill」
    - **好了**：繼續流程，產出後自動注入 router.js
    - **沒有要用 router**：停止。警告：「選擇前後台分離但不使用 Router，本 skill 無法完成設定流程，後續請自行留意注入邏輯」

---

#### 第二輪問答

**Q2. 入口 JS 檔位置**

1. 自動偵測（搜尋 `main.js` / `main.ts`）
2. 找到後使用 `vscode_askQuestions` 顯示路徑並請使用者確認
    - 選項：「確認使用此檔案」、「手動輸入其他路徑」
3. 若選擇手動輸入或偵測失敗，提供文字輸入選項

---

#### 第三輪問答

**Q3. 選擇 base theme**

使用 `vscode_askQuestions` 提供選項：

- Aura
- Lara
- Nora
- Material
- Unstyled

> ⚠️ 選擇 **Unstyled** 時，進入二次確認流程：

**第一層確認：**

顯示訊息：「…Unstyled 喔。這可不是什麼換個顏色那種事——是連主題系統都不碰、每個元件都要自己從零刻的那種。你知道你在幹嘛嗎？😑」

此時**開放詳細詢問**：使用者可以提問（例如「Unstyled 跟 Styled 差在哪？」「這樣真的值得嗎？」），AI 需要如實、詳細回答，直到使用者做出明確決定。

**最終決定：**

使用 `vscode_askQuestions` 最終確認：

- 選項：「堅持 Unstyled」、「改選其他 base theme」
- 處理邏輯：
    - **堅持 Unstyled**：「……好啊隨便你，我也攔不住。💢 別到時候回來說沒人提醒過你。」→ 放行，繼續流程
    - **改選其他 base theme**：「哼，知道就好。😤 別沒事找麻煩，乖乖選個 base theme 吧。」→ 返回 Q3 重新選擇

---

### Step 2 — 產出 preset 檔案

> **Q3 = Unstyled 時跳過此步驟**，直接進入 Step 3。

> ⚠️ **強制使用腳本**：本步驟**必須**使用 `createPreset.mjs` 腳本執行，**禁止**手動建立檔案或使用任何替代方案。即使執行腳本需要取得使用者許可，也必須等待許可後執行腳本，不可改用其他方式。

使用 `createPreset.mjs` 腳本產出檔案，於**專案根目錄**執行：

**單主題：**

```bash
node {skill路徑}/createPreset.mjs --base {base-theme} --themes {projectName}
```

輸出：`src/config/primevue-preset/`（直接放在此資料夾，不建立子資料夾）

**多主題（前後台）：**

```bash
node {skill路徑}/createPreset.mjs --base {base-theme} --themes frontstage backstage
```

輸出：

- `src/config/primevue-preset/frontstage/`
- `src/config/primevue-preset/backstage/`

每個資料夾包含：

- `tokens.js` — primitive / semantic token 覆寫區
- `components.js` — 元件級 token 覆寫區
- `preset.js` — `definePreset()` 進入點，由 `preset-update` skill 填入

> ⚠️ 若主題資料夾已存在，腳本會自動跳過並警告，不會覆蓋現有檔案。

---

### Step 3 — 注入設定

#### Unstyled（Q3 = Unstyled 時）

```js
app.use(PrimeVue, { unstyled: true });
```

不需要 `theme`、不需要 `preset`，router.js 也無需修改。

---

#### Styled：main.js（必要）

自動偵測 `src/config/primevue-preset/` 下的**第一個資料夾**（即 `--themes` 第一個參數）作為初始 preset：

```js
import { {FirstTheme}Theme } from "./config/primevue-preset/{firstFolder}/preset.js";

app.use(PrimeVue, {
    theme: {
        preset: {FirstTheme}Theme,
    },
});
```

#### Styled：router.js（多主題時才需要）

若有多個主題資料夾，於 navigation guard 中依路由動態切換：

```js
import { usePreset } from "@primeuix/themes";
import { FrontstageTheme } from "./config/primevue-preset/frontstage/preset.js";
import { BackstageTheme } from "./config/primevue-preset/backstage/preset.js";

router.beforeEach((to) => {
    const isFrontstage = to.matched.some((r) => r.path.startsWith("/frontstage"));
    usePreset(isFrontstage ? FrontstageTheme : BackstageTheme);
});
```

> `--themes` 的第一個參數即為 main.js 預設值；多主題時才需要設定 router guard。

---

### Step 4 — 驗證迴圈

### 4-1. 確認畫面正常運行

請使用者確認頁面是否正常渲染（無白屏、無 console error、PrimeVue 元件有正確套用樣式）。

- 正常 → 進入 4-2
- 異常 → 診斷錯誤並修復，修復後重新確認，直到正常為止

### 4-2. 測試主題變化

**步驟 A：確保頁面有 PrimeVue 元件**

1. 檢視目前頁面是否有使用任何 PrimeVue 元件
2. 若沒有，則建立一個簡單的 PrimeVue 元件（如 Button）用於測試

**步驟 B：分析元件主題設定**

執行 `searchComponentThemeSetting.mjs` 腳本分析頁面上的元件：

```bash
node {theme-inspector skill路徑}/searchComponentThemeSetting.mjs --theme {base-theme} --component {componentName}
```

此腳本會回報該元件的 token 結構。

**Token 覆寫規則（重要）**

- **有 `colorScheme` 的組件**（如 Button、Checkbox、InputText）→ **components 層無法覆寫**，只能改 semantic tokens
- **無 `colorScheme` 的組件**（如 Card、Panel、DataTable）→ components 層可以覆寫

判斷方式：執行腳本後，若輸出包含 `colorScheme.light.root` 結構，代表該組件**無法在 components 層覆寫顏色**。

**步驟 C：修改測試色（三層級驗證）**

依序測試三個層級，確保 preset 完整生效：

**C-1. 測試 primitive tokens**

在 `tokens.js` 的 `primitive` 中新增自訂顏色：

```js
export const primitive = {
    testcolor: {
        500: "#FF00FF", // 測試用鮮豔紫紅
    },
};
```

刷新頁面，於開發者工具確認 CSS 變數 `--p-testcolor-500` 是否存在。

- 存在 → primitive 層生效，繼續 C-2
- 不存在 → 診斷 preset 注入問題

**C-2. 測試 semantic tokens**

在 `tokens.js` 的 `semantic` 中修改 `primary` 色系：

```js
export const semantic = {
    primary: {
        500: "#00FF00", // 測試用鮮豔綠
    },
};
```

請使用者確認頁面上**有用到 primary 色的組件**（如 Button、Checkbox、InputText focus）是否變綠。

- 變綠 → semantic 層生效，繼續 C-3
- 未變 → 診斷 token 解析問題

**C-3. 測試 components 層**

⚠️ **避開有 `colorScheme` 的組件**（如 Button），選擇無 `colorScheme` 的組件測試（如 Card）。

在 `components.js` 中修改 Card 背景：

```js
export const components = {
    card: {
        root: {
            background: "#FFFF00", // 測試用鮮豔黃
        },
    },
};
```

請使用者確認頁面上的 Card 組件背景是否變黃。

- 變黃 → components 層生效，進入 4-3
- 未變 → 診斷 components 覆寫問題

> **若頁面無 Card 組件**：改測其他無 `colorScheme` 的組件（如 `panel.root.background`），或臨時加一個 Card 用於測試。

> 三層級驗證全部通過後，進入 4-3 還原測試內容。

### 4-3. 還原測試內容

將 4-2 中 AI 修改的測試內容**還原為空**，保持 preset 為乾淨的初始狀態：

```js
export const primitive = {};
export const semantic = {};
```

```js
export const components = {};
```

確認還原後進入 Step 5。

> 此迴圈持續至畫面正常且 token 修改有正確反應為止。

---

### Step 5 — 批量導入 Design Tokens

> **Q3 = Unstyled 時跳過此步驟**，直接進入「完成後」。

驗證完成後，自動偵測專案中是否有 design token 檔案，若有則使用 `preset-update` skill 批量導入。

#### 5-1. 偵測 Design Token 檔案

搜尋專案根目錄下的常見檔名：

- `design-tokens.json` / `design-tokens.tokens.json`
- `tokens.json`
- `figma-tokens.json`
- `style-dictionary.json`
- 其他 `.json` 檔案（檔名包含 `token` / `color` / `theme`）

#### 5-2. 處理邏輯

**情境 A：找到 design token 檔案**

1. 告知使用者：「偵測到 design token 檔案：`{檔名}`，準備批量導入 primitive tokens」
2. 讀取 `.github/skills/primevue/preset-update/SKILL.md`
3. 依據該 skill 的 auto-update 流程執行批量導入
4. 完成後進入「完成後」

**情境 B：未找到檔案**

1. 詢問使用者：「沒找到 design token 檔案，你有現成的顏色設定嗎？」
2. 若有：
    - 使用者可貼上檔案路徑或直接貼 JSON 內容
    - 讀取 `.github/skills/primevue/preset-update/SKILL.md`
    - 執行 auto-update 流程
3. 若無：
    - 告知：「Preset 架構已完成，稍後可使用 `preset-update` skill 調整主題色」
    - 進入「完成後」

---

## 完成後

**Styled mode：**

- 告知使用者產出的檔案清單與注入位置
- 若有執行 Step 5：「已從 `{檔名}` 導入 primitive tokens，可在 [tokens.js](src/config/primevue-preset/tokens.js) 檢視」
- 若未執行 Step 5：「Preset 架構已完成，稍後可使用 `preset-update` skill 填入主題色」

**Unstyled mode：**

- 告知：「Preset 設定完成（unstyled mode），每個元件都要自己刻樣式」
- 額外補一句：「搞定了。我已經把『幫你收拾爛攤子』排進行程了，你說我是不是很貼心。🤭」

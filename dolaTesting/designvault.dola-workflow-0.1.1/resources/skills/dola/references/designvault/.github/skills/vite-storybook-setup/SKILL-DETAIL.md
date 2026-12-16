---
name: vite-storybook-setup-detail
description: Vite + Vue Storybook 建置、元件掃描自動生成故事、部署的完整步驟與常見錯誤排除。
caller: la-implementer
license: MIT
metadata:
  author: Anonymous
  version: "2.9"
---

# vite-storybook-setup Skill

## Interface

**Inputs:**

- `mode` (`string`, optional): `"install"` | `"scan"` | `"story"` | `"deploy"` | `"link"` — 預設自動判斷
- `projectPath` (`string`, optional): 專案根目錄，預設為目前工作目錄

**Outputs:**

- `configFiles` (`array`): 建立或修改的設定檔清單
- `storyFiles` (`array`): 建立的故事檔清單
- `buildOutput` (`string`): 靜態產出目錄路徑
- `status` (`string`): `"done"` | `"error"`

**Preconditions:**

- Node.js 18+、Vite 4+、Vue 3
- `package.json` 存在於 `projectPath`

---

## 工作流程

### Step 0：跨專案預檢（所有模式先執行）

在安裝或生成任何 Story 前，先從 `src/**/*.vue` 的 import、`inject()`、`use*Store()`、`useRouter()`／`useRoute()`、`RouterLink`、`defineExpose()` 與 `position: fixed`／負 margin 建立依賴清單：

| 偵測結果 | 必須準備 |
|---|---|
| Router API／named route | preview memory router 與最小 named route stubs |
| Pinia store | `createPinia()` 與不呼叫外部 API 的 mock action/state |
| `inject()` | Story decorator／render setup 的 provide mock |
| required prop／validator／lookup map | 符合實際 key 與資料 shape 的 args |
| `defineExpose` modal | `onMounted` 觸發，非同步方法等待至少一個完整 render cycle |
| 負 margin／fixed／父層 layout | Story render wrapper；覆蓋層保留真實視覺，僅在 Storybook 範圍調整定位 |
| Grid `data-key`／巢狀明細表 | mock 提供列鍵、所有欄位與跨資料關聯一致的資料 |

預檢結果必須寫入掃描摘要；缺少 mock 的候選元件不得直接標示為通過。

### Step 1：確認模式

依使用者描述判斷：

| 關鍵字 | 模式 |
|---|---|
| 安裝、初始化、加入 Storybook | `install` |
| 掃描、自動生成、同步展示、scan | `scan` |
| 寫故事、stories、元件文件 | `story` |
| 部署、build、CI | `deploy` |

---

### Step 2：安裝模式（install）

#### 2-0 安裝前：偵測專案語言（JS vs TS）

**硬規則：安裝前必須先執行偵測指令確認專案語言，未執行則中止（fail fast）。**

**執行偵測指令（二選一，依 OS）：**

```powershell
# PowerShell (Windows)
Test-Path tsconfig.json
```

```bash
# bash (macOS/Linux)
test -f tsconfig.json && echo "TS" || echo "JS"
```

| 偵測結果 | 判斷結果 | 設定檔副檔名 | Story 副檔名 |
|---|---|---|---|
| `tsconfig.json` 存在 | TypeScript 專案 | `.storybook/main.ts` / `preview.ts` | `.stories.ts` |
| 只有 `jsconfig.json` 或兩者皆無 | JavaScript 專案 | `.storybook/main.js` / `preview.js` | `.stories.js` |

> 不可混用。若錯誤使用 `.ts` 副檔名於 JS 專案，Vite 可能跳過型別檢查卻引發 import 路徑解析錯誤。

> ⛔ **偵測未執行則中止**：AI 不得在未確認語言模式的情況下繼續安裝流程。

#### 2-1 devDependencies 版本對齊規則

**硬規則：`eslint-plugin-storybook` 的主版本必須與 `storybook` 一致。**

```jsonc
// storybook@10.x → eslint-plugin-storybook@^10.x.x ✅
// storybook@10.x → eslint-plugin-storybook@^9.x.x  ❌ peer dependency 錯誤

{
  "devDependencies": {
    "storybook": "^10.4.6",
    "@storybook/vue3-vite": "^10.4.6",
    "@storybook/addon-docs": "^10.4.6",
    "@storybook/addon-a11y": "^10.4.6",
    "eslint-plugin-storybook": "^10.4.6"   // ← 主版本必須與 storybook 相同
  }
}
```

若 pnpm / npm install 回報 `peer dependency` 錯誤，先確認 `eslint-plugin-storybook` 版本是否與 `storybook` 主版本對齊，再重新安裝。

**版本對齊驗證步驟（安裝後執行）：**

```bash
# 取得 storybook 主版本號（例如輸出 10）
node -e "const p=require('./package.json'); const v=p.devDependencies?.storybook??p.dependencies?.storybook; console.log(v?.match(/\\d+/)?.[0])"

# 取得 eslint-plugin-storybook 主版本號
node -e "const p=require('./package.json'); const v=p.devDependencies?.['eslint-plugin-storybook']??p.dependencies?.['eslint-plugin-storybook']; console.log(v?.match(/\\d+/)?.[0])"
```

| 比較結果 | 處理方式 |
|---|---|
| 主版本一致 | ✅ peer dependency 版本對齊，繼續下一步 |
| 主版本不一致（例如 storybook@10 vs plugin@9） | ❌ 輸出錯誤說明，執行修正指令（見下方） |
| `eslint-plugin-storybook` 未安裝 | ⚠ 提示安裝建議，給出版本對齊的安裝指令 |

版本不一致時的修正指令模板：

```bash
# 以 storybook@10 為例
pnpm add -D eslint-plugin-storybook@^10.0.0
# 或
npm install -D eslint-plugin-storybook@^10.0.0
```

```bash
# 自動整合（推薦）
npx storybook@latest init --builder vite

# 確認產生的設定檔
.storybook/main.ts   # TypeScript 專案
.storybook/main.js   # JavaScript 專案
```

`main.ts` 基本範例：

```ts
import type { StorybookConfig } from '@storybook/vue3-vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|vue)'],
  addons: ['@storybook/addon-essentials'],
  framework: {
    name: '@storybook/vue3-vite',
    options: {},
  },
};

export default config;
```

`preview.ts` 基本範例（含專案環境掛載）：

```ts
import type { Preview } from '@storybook/vue3';
import { setup } from '@storybook/vue3';
// 引入 Tailwind CSS 全域樣式與其他 CSS
import '../src/style.css'; 
// 如果有使用 UI 框架（如 PrimeVue），必須在 preview.js 正確掛載 plugin 與 theme preset，否則 Story 渲染會破版
import PrimeVue from 'primevue/config';
import Aura from '@primevue/themes/aura';

setup((app) => {
  app.use(PrimeVue, { theme: { preset: Aura } });
});

const preview: Preview = {
  parameters: {
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } },
  },
};

export default preview;
```

> **階段零重要檢查：** 確保 `.storybook/preview.ts` (或 js) 有正確掛載 PrimeVue 等 UI 框架的 app instance 與專案 theme preset，並確認 Tailwind CSS 等全域樣式被引入。否則使用到這類框架元件的 story 不會正確渲染。

#### 2-2 安裝就緒摘要

安裝流程所有步驟完成後，輸出以下摘要：

```
安裝就緒確認：
✅ 語言模式：TypeScript / JavaScript
✅ 設定檔：.storybook/main.ts（或 .js）已生成
✅ peer dependency 版本：對齊（storybook@X.x）
⚠ 下一步建議：執行 scan 模式自動生成故事
```

若 peer dependency 有差異，以 `⚠` 取代 `✅` 並附上修正指令，不阻斷流程。

---

### Step 3：掃描模式（scan）

安裝完成後，先建立完整元件清冊，再依清冊生成 stories 並啟動 Storybook 展示。`scanRoots` 只是設定輸出，不得作為唯一的元件發現來源。

#### 3-0 掃描前：確認分類對照表

執行掃描前，先確認專案根目錄是否有 `storybook-categories.config.js`：

- **有** → 讀取並使用其分類定義
- **沒有** → 停下來詢問使用者：
  > 「請問這個專案的 Storybook 分類有哪些？設計規範為必要，其餘請告知（名稱 + emoji + 對應目錄）」
  > 確認後自動產生 `storybook-categories.config.js`，再繼續掃描。

無論哪種情況，都必須確認 `設計規範` 分類存在，否則補上。

#### 3-0-1 掃描前：確認掃描根目錄（`scanRoots`，硬規則）

**掃描前必須先自動發現所有元件目錄；禁止把 `['src/components']` 當成完整預設值。**

判斷步驟：

1. 用 `rg --files src -g '*.vue'` 建立 SFC 全集，不先依目錄名稱過濾。
2. 候選元件至少包含：`src/components/**/*.vue`、所有 `src/**/components/**/*.vue`、被其他程式碼 import 的 `.vue`（包含 `src/assets/**` 內的 Vue 圖示），以及專案文件宣告的元件目錄。
3. 讀取專案的 `AGENTS.md` / `CLAUDE.md` / `README.md`，加入文件宣告的其他元件目錄。
4. 讀取 `storybook-categories.config.js` 的 `scanRoots`，合併而不是取代自動發現結果，去除重複路徑。
5. 將實際包含候選 `.vue` 的目錄寫回 `scanRoots`；無須為正常可發現的目錄停下詢問使用者。
6. SFC 全集中未列為候選的頁面或應用殼，也必須明確寫入 `excludeComponents` 並附原因；不得留在未歸類集合。

> 目的：避免掃描範圍與專案真實元件慣例脫節，導致 Storybook 只反映一部分元件，誤導後續依賴 Storybook 判讀專案內容的人或 AI。

#### 3-1 掃描流程

對完整候選清冊內的每個 `.vue` 元件逐一執行以下流程：

```
SFC 全集 → 候選元件清冊（元件目錄 + import 使用 + 專案慣例 + scanRoots）
      │
      ├── 明確列入 excludeComponents → 跳過（記錄原因）
      ├── 已有 .stories.ts    → 跳過（不覆蓋）
      ├── 有任一辨識信號        → 生成 story（共置於元件同層）
      │     ├── defineProps
      │     ├── defineEmits
      │     ├── defineExpose
      │     └── <slot>（template 內含 slot 標籤）
      └── 無任何辨識信號        → 生成空 args 骨架 story
```

> 掃描摘要需標示每個元件來自哪個 `scanRoot`，方便追溯（尤其 `src/pages/**/components` 與 `src/components` 可能有同名元件）。

> **辨識信號採 OR 邏輯**，只決定 Story 內容如何生成，不再決定元件是否被收錄。靜態展示元件即使沒有 props、emits、expose 或 slot，仍然必須生成 Story。

#### 明確排除規則

- 不再依檔名或介面信號自動排除 `.vue`；`index.vue`、`*Layout.vue` 與含 `<RouterView>` 的元件都可能是真實元件。
- `index.ts` / `index.js` 不是 `.vue` 候選元件，不需列入排除。
- 確定不需展示的 `.vue` 必須寫入 `excludeComponents`，格式為 `{ path, reason }`，不得只用 glob 靜默略過。

掃描完成後，額外生成設計規範骨架（若尚未存在）：

```
src/stories/design/
      ├── 已有檔案            → 跳過（不覆蓋）
      └── 尚未建立            → 自動生成三個固定子項骨架
           ├── DesignPrinciples.vue + DesignPrinciples.stories.ts
           ├── DesignTokens.vue + DesignTokens.stories.ts
           └── Iconography.vue + Iconography.stories.ts
```

> 無介面信號的靜態元件仍要生成 Story，避免首頁區塊、圖示、純展示卡片等元件消失。

#### 掃描摘要輸出

掃描完成後必須輸出結構化摘要：

```
掃描完成：共 N 個元件
✅ 生成：X 個
⏭ 跳過（已有 story）：Y 個
🚫 明確排除：Z1 個
  - ComponentName.vue（路徑）原因：<reason>
🧱 生成（無辨識信號骨架）：Z2 個
❌ 未歸類：U 個
```

所有分類必須出現。硬性覆蓋公式為 `N = X + Y + Z1`，且三組路徑不得重複；`U` 必須為 0，否則 scan 狀態為 `error`，不得啟動或交付 Storybook。

#### 3-2 Props 提取規則

**硬規則：生成 story 前必須深讀整份元件原始碼，不只讀 defineProps 宣告。**

只讀型別宣告會導致三類靜默錯誤：

| 錯誤類型 | 原因 | 後果 |
|---|---|---|
| Required prop 未提供 | 只看 type，沒看 `required: true` | runtime crash（`Cannot read properties of undefined`）|
| Lookup map key 錯誤 | 元件內有 `MAP[props.x]`，story 傳了不存在的 key | `v-if="config"` 不成立，畫面空白 |
| defineExpose modal 未開啟 | 只設 args，沒有觸發 `showModal()` | Dialog 不顯示，story 空白 |

**讀取清單（每個元件生成前必查）：**

1. **Required props** — 找所有 `required: true` 的 prop，必須在 args 中提供非空 mock 值，且型別符合 validator（若有）
2. **Lookup map pattern** — 若有 `computed(() => MAP[props.x])` 或 `CONST_MAP[props.x]`，讀取 MAP 的 key 清單，args 中必須使用有效 key
3. **defineExpose** — 若有 `defineExpose({ showModal, openModalAsync, ... })`，需使用 §3-A 的 render function 模式，不可用純 args

```js
// ❌ 只讀型別宣告會誤以為 '' 或 [] 已足夠
const props = defineProps({
  status: { type: String },          // 看起來無害
  tableColumns: { type: Array, required: true },  // required 沒被注意到
})

// ❌ 未讀到元件實作層的 MAP
const config = computed(() => STATUS_MAP[props.status] ?? null)
// → 若 story 傳 status: '啟用'（中文），而 STATUS_MAP key 是 'approved'（英文），畫面一片空白
```

從 `<script setup>` 讀取 `defineProps`，支援兩種寫法：

**Options API 風格（最常見）：**
```js
defineProps({
  label: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  items: { type: Array, default: () => [] },
})
```

**TypeScript 泛型風格：**
```ts
defineProps<{
  label: string
  disabled?: boolean
}>()
```

型別對應 Storybook `control`：

| Vue type | control | 預設 args 值 |
|---|---|---|
| `String` | `'text'` | `''` |
| `Boolean` | `'boolean'` | `false` |
| `Number` | `'number'` | `0` |
| `Array` | `'object'` | `[]` |
| `Object` | `'object'` | `{}` |
| `Function` | 跳過，改用 `fn()` action | — |

**Vue prop default 硬規則：**

掃描到 `Object` 或 `Array` 型別 prop 時，必須確認原元件 default 使用 factory function：

```js
// 正確
items: { type: Array, default: () => [] }
config: { type: Object, default: () => ({}) }

// 錯誤：會讓 Vue 與 Storybook vue-docgen 失敗或警告
items: { type: Array, default: [] }
config: { type: Object, default: {} }
```

若 Storybook troubleshooting 或 scan 過程遇到 `A default value needs to be a function when your type is an object or array`，直接回到該 Vue 元件修正 prop default，而不是調整 story 檔規避。

#### 3-3 依賴偵測規則

掃描 `<script setup>` 的 import 區段：

| 偵測到 | 處理方式 |
|---|---|
| `useRouter` / `useRoute` | story 的 `decorators` 注入 mock router |
| `use*Store` (Pinia) | story 的 `decorators` 注入 `createPinia()` |
| 無特殊依賴 | 直接生成，不加 decorator |

#### 3-A defineExpose / Modal Pattern（硬規則）

若元件使用 `defineExpose` 暴露 `showModal()` 或 `openModalAsync()`，代表它內部維護 `isShow = ref(false)`，無法透過 CSF args 觸發開啟狀態。

**必須使用 render function + onMounted 模式：**

```js
import { ref, onMounted } from 'vue';
import MyModal from './MyModal.vue';

const createStory = (args) => ({
  render: () => ({
    components: { MyModal },
    setup() {
      const modalRef = ref(null);
      // 同步版：showModal()
      onMounted(() => modalRef.value?.showModal());
      // 非同步版（若 expose 的是 openModalAsync）：
      // onMounted(async () => await modalRef.value?.openModalAsync());
      return { modalRef, args };
    },
    template: '<MyModal ref="modalRef" v-bind="args" />',
  }),
  args,
});

export const Default = createStory({ title: '標題', ... });
```

**偵測規則：**

| 偵測到 | 處理方式 |
|---|---|
| `defineExpose({ showModal })` | `onMounted(() => modalRef.value?.showModal())` |
| `defineExpose({ openModalAsync })` | `onMounted(async () => await modalRef.value?.openModalAsync())` |
| `defineExpose({ showModal, hideModal })` | 只呼叫 showModal |

**PrimeVue Dialog 的瀏覽器驗證規則：**

PrimeVue `<Dialog>` 透過 `<Teleport to="body">` 渲染，Dialog 內容不在 `#storybook-root` 內。  
驗證時**不可用 `#storybook-root` innerHTML** 判斷是否正常渲染，改用：

```js
const hasDialog = !!document.querySelector('.p-dialog');
```

#### 3-4 側邊欄與分類原則 (Showcase, Patterns & 自動分類)

為了解決「單一零件倉庫」的問題，讓設計與開發能看到元件組合後的完整樣貌，Storybook 結構必須區分為「手寫展示專區」與「自動分類的零件庫」。

**第一部分：手寫組合與樣板 (Showcase & Patterns)**

在 Storybook 頂層手寫展示分類，不依賴自動掃描器。以實際 API 進行組裝（如 DataTable 搭配 SearchPanel、包含上傳與編輯器的 Modal、Auth Card），並確保這類 story 直接套用預設的 theme。

```
00_Showcase (總覽)
  ├── 按鈕總覽 (Button Showcase) - 並排展示所有 severity / state / variant
  └── 標籤與徽章 (Badge/Tag Showcase)
區塊樣板 (Blocks & Patterns)
  ├── 標準資料表格 (Data Table Pattern)
  ├── 表單與對話框 (Form & Modal Pattern)
  └── 登入驗證頁面 (Auth Pattern)
```

**第二部分：自動掃描元件的 Title 命名與分類**

**格式固定為雙語，不再使用 emoji：**

```
'頂層根節點 / 子分類 / 中文名稱 (EnglishComponentName)'

範例：
'設計規範 / 00_展示 / 設計變數 (Design Tokens)'
'前台 / 01 導覽與版面 (Layout & Navigation) / 側邊欄 (SidePanel)'
'後台 / 02 資料輸入 (Data Entry) / 文字輸入框 (TextInput)'
```

**側欄結構設計原則：**

| 規則 | 說明 |
|---|---|
| 三個獨立根節點 | 頂層維持「前台」、「後台」、「共用」三個獨立根節點，元件不混在一起。 |
| 統一子分類邏輯 | 共用同一套 01–06 的子分類（如 01 導覽與版面、02 資料輸入...等）。 |
| 取消 Emoji | 分類名稱不使用 emoji，保持視覺乾淨。 |
| 保留來源標示 | 透過 `parameters.docs.description.component` 顯示來源路徑與行數維持不變。 |

**統一的子分類對應關係：**

- **01 導覽與版面 (Layout & Navigation)**：Sidebar, Navbar, NavBar, Menu, Footer, `/sidebar/`, `/layout/` 相關
- **02 資料輸入 (Data Entry)**：Editor, Dropdown, Input, Upload, Form, Select, Checkbox, Radio, Switch
- **03 資料展示 (Data Display)**：Table, Card, Carousel, Grid, List, Column, Log, Counter, Badge
- **04 搜尋與過濾 (Search & Filter)**：Search, Filter, Pagination, Tab
- **05 回饋與彈窗 (Feedback)**：Modal, Dialog, Toast, Alert, `/modals/`, Confirm
- **06 業務特定模組 (Domain Specific)**：以上皆未命中的元件落入此類（如部門管理、角色權限、AI分析等強綁定業務的元件）。

掃描前必須先確認分類對照表（`storybook-categories.config.js`）：

```js
// storybook-categories.config.js（放專案根目錄，納入版控）
export default {
  scanRoots: ['src/components', 'src/pages/**/components'],
  excludeComponents: [],
  storyPlacement: 'colocated',
  
  // getCategory(sourcePath) = 頂層（前台/後台/共用） + "/" + getSubCategory(sourcePath)
  // 自動掃描腳本需透過字串比對，將元件對應至上述 01-06 的統一下子分類。
  categories: [
    { label: '設計規範', match: ['stories/design'] },
    { label: '前台', match: ['<前台目錄>'] },
    { label: '後台', match: ['<後台目錄>'] },
    { label: '共用', match: ['<共用目錄>'] }
  ],
}
```

> 掃描前可向使用者確認專案的「前台、後台、共用」目錄對應，並產生 `storybook-categories.config.js`。分類實作完成後需人工檢查落入「06 業務特定模組」的元件，確保沒有被遺漏分類的重要共用元件。

#### 3-4-1 優化側邊欄閱讀體驗 (`.storybook/manager.js`)

優化 Storybook 開啟時的預設視野，減少雜訊。建立或修改 `.storybook/manager.js`（或 `.ts`）：

```js
import { addons } from '@storybook/manager-api';

addons.setConfig({
  sidebar: {
    // 透過 collapsedRoots 將前台、後台、共用底下的 01–06 子分類預設折疊。
    // 將手寫的 00_Showcase 與 區塊樣板 (Blocks & Patterns) 預設展開。
    // 實作時需先跑一次 pnpm storybook，用 DevTools 檢查 sidebar 節點的 data-nodeid 屬性取得正確值。
    collapsedRoots: [
      '前台',
      '後台',
      '共用',
      '前台-01-導覽與版面',
      '前台-02-資料輸入',
      // ...將其餘 01-06 補上
    ],
  },
});
```
> **預期效果：** 設計師打開 Storybook 時第一眼就能看到直觀的按鈕全集與完整的表格版型，特定零件 API 則藏在折疊的目錄下。

元件名稱格式：`中文名稱 (英文元件名稱)`，中文名稱若無對應則沿用英文名。

**批次同步規則：** 掃描器每次執行都必須同步更新既有 story 的 `title`，不可只套用到新建 story。中文名稱以元件 PascalCase 拆詞後查對照表產生；未命中時使用 `元件 (EnglishComponentName)` 作安全 fallback。這樣元件改名或新增對照詞後，重新掃描即可更新側欄。

**來源位置：** 每個 generated story 的 `parameters.docs.description.component` 必須寫入 `來源：src/.../Component.vue（N 行）`，讓 Docs 直接顯示元件檔案與行數。

**獨立展示容器：** 元件若原本依賴頁面 Hero、負 margin、固定定位或父層寬度，Story 必須用 render wrapper 提供最小展示容器。頁面疊層元件可在 Story wrapper 加上 `padding-top`，不得為了 Storybook 修改正式頁面 CSS。

#### 3-5 生成的 Story 範例

**有 props 的完整 story：**

```ts
import type { Meta, StoryObj } from '@storybook/vue3';
import MyComponent from './MyComponent.vue';

const meta: Meta<typeof MyComponent> = {
  // title 格式：'頂層根節點 / 子分類 / 中文名稱 (EnglishName)'
  title: '前台 / 01 導覽與版面 (Layout & Navigation) / 我的元件 (MyComponent)',
  component: MyComponent,
  tags: ['autodocs'],
  argTypes: {
    label: { control: 'text' },
    disabled: { control: 'boolean' },
    items: { control: 'object' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    label: '',
    disabled: false,
    items: [],
  },
};
```

**無 props 的骨架 story（舊有相容，無任何信號）：**

```ts
import type { Meta, StoryObj } from '@storybook/vue3';
import MyComponent from './MyComponent.vue';

const meta: Meta<typeof MyComponent> = {
  // title 格式：'頂層根節點 / 子分類 / 中文名稱 (EnglishName)'
  title: '前台 / 01 導覽與版面 (Layout & Navigation) / 我的元件 (MyComponent)',
  component: MyComponent,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

// TODO: add args — 此元件無 defineProps，請手動補充
export const Default: Story = {};
```

**只有 `defineEmits` 的骨架 story（無 defineProps）：**

```ts
import type { Meta, StoryObj } from '@storybook/vue3';
import MyComponent from './MyComponent.vue';

const meta: Meta<typeof MyComponent> = {
  title: '前台 / 01 導覽與版面 (Layout & Navigation) / 我的元件 (MyComponent)',
  component: MyComponent,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

// TODO: add args — 此元件僅有 emit 介面，請手動補充觸發事件的互動 args
export const Default: Story = {
  args: {},
};
```

**只有 `<slot>` 的骨架 story（無其他信號）：**

```ts
import type { Meta, StoryObj } from '@storybook/vue3';
import MyComponent from './MyComponent.vue';

const meta: Meta<typeof MyComponent> = {
  title: '🧩 基礎元件 / 我的元件 (MyComponent)',
  component: MyComponent,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

// TODO: 此元件僅有 slot 介面，請手動補充 args
export const Default: Story = {};
```

**有 Router 依賴的 story：**

```ts
import { createRouter, createWebHistory } from 'vue-router';
import { setup } from '@storybook/vue3';

const router = createRouter({ history: createWebHistory(), routes: [] });
setup((app) => { app.use(router); });

// ... meta 與 story 同上
```

**有 Pinia 依賴的 story：**

```ts
import { createPinia } from 'pinia';
import { setup } from '@storybook/vue3';

setup((app) => { app.use(createPinia()); });

// ... meta 與 story 同上
```

#### 3-6 設計規範骨架（掃描自動生成，內容需手動填入）

設計規範三個固定子項由**掃描自動生成骨架**，存放於 `src/stories/design/`。`.vue` 檔案內容需手動填入實際設計說明。

**子項目建議（依專案實際內容調整）：**

| 中文名稱 | 英文名稱 | 檔案 | Story 類型 |
|---|---|---|---|
| 設計原則 | Design Principles | `DesignPrinciples.stories.ts` | 展示型，無 props |
| 設計變數 | Design Tokens | `DesignTokens.stories.ts` | 展示型，無 props |
| 圖示庫 | Iconography | `Iconography.stories.ts` | 功能型，有 props |
| 語氣與文案 | Voice & Tone | `VoiceTone.stories.ts` | 展示型，無 props |

> 上表為常見項目，非強制清單。以專案實際設計文件為準。

---

**展示型 story 範本（設計原則、設計變數、語氣與文案）：**

```ts
import type { Meta, StoryObj } from '@storybook/vue3';
import DesignPrinciples from './DesignPrinciples.vue';

const meta: Meta<typeof DesignPrinciples> = {
  title: '🎨 設計規範 / 設計原則 (Design Principles)',
  component: DesignPrinciples,
  tags: ['autodocs'],
  parameters: {
    // 標示此為文件型 story，非互動元件
    docs: { description: { component: '設計哲學與核心原則說明。' } },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
```

---

**功能型 story 範本（圖示庫）：**

```ts
import type { Meta, StoryObj } from '@storybook/vue3';
import IconComponent from './IconComponent.vue';

const meta: Meta<typeof IconComponent> = {
  title: '🎨 設計規範 / 圖示庫 (Iconography)',
  component: IconComponent,
  tags: ['autodocs'],
  argTypes: {
    name: { control: 'text', description: '圖示名稱' },
    size: { control: 'number', description: '圖示大小 (px)' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

// 預設展示
export const Default: Story = {
  args: { name: 'search', size: 24 },
};

// 所有圖示一覽
export const Gallery: Story = {
  render: () => ({
    // 掛載展示所有可用圖示的 Vue template
    template: `<div><!-- 各圖示排列展示 --></div>`,
  }),
};
**`render.template` 生成硬規則：**

若在外層 `template: `...`` 中使用 `${...}` 執行 JS 表達式，例如用 `.map()` 產生圖示清單，內層 template literal 不可寫成 `\u0010`，也不可把 `${icon}` 寫成 `\${icon}`。在 `${...}` 表達式內，應直接使用合法的 JS template literal：

```js
// 正確
${items.map((item) => `
  <i class="pi ${item.icon}"></i>
`).join('')}

// 錯誤：Storybook index 會報 Expecting Unicode escape sequence \uXXXX
${items.map((item) => \`
  <i class="pi \${item.icon}"></i>
\`).join('')}
```

更穩定的做法是把大型展示內容拆成 `.vue` 元件，story 只引用元件；只有小型 gallery 才在 `render.template` 中組字串。

// 互動測試
export const Playground: Story = {
  args: { name: 'arrow-right', size: 32 },
};
```

---

**檔案結構：**

```
src/stories/design/
├── DesignPrinciples.vue          ← 設計原則展示元件
├── DesignPrinciples.stories.ts
├── DesignTokens.vue              ← 設計變數展示（色彩、間距等）
├── DesignTokens.stories.ts
├── Iconography.vue               ← 圖示元件
├── Iconography.stories.ts
├── VoiceTone.vue                 ← 語氣與文案展示
└── VoiceTone.stories.ts
```

#### 3-7 一般元件 Story 放置規則（`storyPlacement`）

放置策略由 `storybook-categories.config.js` 的 `storyPlacement` 欄位決定，若未設定則預設為 `colocated`（沿用舊行為）：

| `storyPlacement` | 放置位置 | 說明 |
|---|---|---|
| `colocated`（預設） | 與元件同層 | 適合大部分專案，story 與元件互為鄰居，方便同步維護 |
| `centralized` | 集中於 `storiesRoot`（預設 `src/stories`），鏡像來源相對路徑 | 適合元件散落在多個 `scanRoots`（尤其同時有 `src/components` 與 `src/pages/**/components`）的專案，讓所有 story 統一收斂在一個目錄樹，AI 與人類都只需認一個地方找 story |

**`colocated`（預設）：**

```
src/components/shared/MyComponent.vue
src/components/shared/MyComponent.stories.ts  ← 這裡

src/pages/backstage/role/components/RoleTable.vue        ← 若 scanRoots 涵蓋 src/pages/**/components
src/pages/backstage/role/components/RoleTable.stories.ts ← 同層放置，規則不變
```

**`centralized`：**story 路徑 = `<storiesRoot>/` + 元件相對於 `src/` 的完整相對路徑（保留 `components/` 或 `pages/` 等前綴，不去除），並依原始相對深度自動換算 import 的 `../` 層數：

```
scanRoots: ['src/components', 'src/pages/**/components']
storiesRoot: 'src/stories'  ← 預設值，可自訂

src/components/backstage/shared/LcDropdown.vue
  → src/stories/components/backstage/shared/LcDropdown.stories.ts
    import LcDropdown from '../../../../components/backstage/shared/LcDropdown.vue'

src/pages/backstage/role/components/RoleTable.vue
  → src/stories/pages/backstage/role/components/RoleTable.stories.ts
    import RoleTable from '../../../../../pages/backstage/role/components/RoleTable.vue'
```

> `centralized` 模式下，來自 `src/components` 與 `src/pages/**/components` 的元件會分別落在 `<storiesRoot>/components/**` 與 `<storiesRoot>/pages/**`，因為保留了來源 `scanRoot` 的首段目錄名稱，不會互相覆蓋。

已存在 `.stories.ts` 的元件**跳過，不覆蓋**（無論哪種放置策略，判斷「是否已存在」都以 `storyPlacement` 決定的目標路徑為準）。

#### 3-8 掃描結果回報

生成完成後，**在啟動前**向使用者回報結果摘要：

```
✅ 掃描完成
─────────────────────────────
候選元件：NN 個
生成：XX 個 story
跳過：XX 個（已有 .stories.ts）
明確排除：XX 個（每筆附原因）
未歸類：0 個
設計規範：已生成 X 個骨架（已存在者跳過）
─────────────────────────────
```

只有「未歸類：0 個」才能繼續啟動與驗收；否則 scan 直接失敗並列出漏掃路徑。

#### 3-9 preview.ts 同步檢查

啟動前確認 `.storybook/preview.ts` 已涵蓋掃描到的全域依賴：

| 掃描偵測到 | preview.ts 需要有 |
|---|---|
| 任一元件用了 PrimeVue 元件 | `app.use(PrimeVue)` |
| 任一元件用了 `useRouter` / `useRoute` | `app.use(router)`（mock router）|
| 任一元件用了 Pinia store | `app.use(createPinia())` |
| CSS / Design Token | `import '../src/assets/main.css'`（或對應路徑）|

若 `preview.ts` 缺少對應設定，**自動補上**後再啟動。

**Router 實作規則：** 使用 RouterLink、`useRouter()` 或 `useRoute()` 的專案，preview 應註冊可用的 memory router，並提供 story 會進入的路由。只提供空 router 會讓 `<RouterLink v-slot>` 的 `href` 為 `undefined`，造成 Docs runtime error。

**固定定位元件：** 先分辨元件意圖，禁止一律在 `.storybook/preview-head.html` 改為 `position: static`。

| 元件意圖 | Storybook 作法 |
|---|---|
| 固定頁尾、工具列，重點是內容本身 | 可在 Storybook-only CSS 做最小定位覆寫，避免遮住 Docs |
| Modal、維護畫面、DevPanel 等必須驗證覆蓋層的元件 | 保留覆蓋層視覺；使用 `layout: 'fullscreen'` 與 in-flow render wrapper 的 `min-height`，讓 Docs Canvas 預留足夠高度 |

若 Docs 的 `innerZoomElementWrapper` 或 transformed ancestor 讓 fixed overlay 位移、縮小或重複套用座標，為**單一 story** 加上專屬 wrapper class，並在 Storybook 專用樣式檔（由 `preview.ts` import）下做 selector-scoped 覆寫；不可只為遷就 Docs 修改 production CSS。若 production 本身也缺少明確寬度或 responsive 約束，才修正該獨立的產品版面契約。覆寫範例：

```ts
export const Default: Story = {
  render: (args) => ({
    components: { Component },
    setup: () => ({ args }),
    template: `
      <div class="storybook-maintenance-preview" style="position: relative; min-height: 640px">
        <Component v-bind="args" />
      </div>
    `,
  }),
};
```

```css
/* storybook/styles.css；只影響此 story wrapper */
.storybook-maintenance-preview .maintain-backdrop {
  position: absolute !important;
}
```

覆寫後在目標 viewport 量測 overlay/card 的 bounding box，確認四邊都在 Canvas iframe 內；`#storybook-root` 有 DOM 不等於 Docs 沒有裁切。

**Router mock：** preview 的 memory router 不得使用空 routes。掃描到 `router-link`、`useRouter`、`useRoute` 或 `useLink` 時，加入元件 Story 會實際使用的 named routes（包含 `FrontstageHome`、`FrontstageAiChat`、登入與個人資料等專案路由），否則會出現 `No match for` 或 RouterLink slot 無法解析 `href`。

#### 3-10 啟動 Storybook（含 File Watcher）

安裝 watcher 依賴：

```bash
npm install -D chokidar concurrently
# 或
pnpm add -D chokidar concurrently
```

在 `scripts/storybook-watcher.js` 建立 watcher 腳本：

```js
import chokidar from 'chokidar';
import fs from 'fs';
import path from 'path';

// 讀取分類對照表（若存在）
let categories = [];
let cfg = {};
try {
  const mod = await import('../storybook-categories.config.js');
  cfg = mod.default ?? {};
  categories = cfg.categories ?? [];
} catch {}

const storyPlacement = cfg.storyPlacement ?? 'colocated';
const storiesRoot = (cfg.storiesRoot ?? 'src/stories').replace(/\/$/, '');

const resolveCategory = (filePath) => {
  for (const cat of categories) {
    if ((cat.match ?? []).some(m => filePath.replace(/\\/g, '/').includes(m))) {
      return `${cat.emoji} ${cat.label}`;
    }
  }
  return '🧩 元件';
};

const extractProps = (source) => {
  // Options API: defineProps({ label: { type: String } })
  const optionsMatch = source.match(/defineProps\(\{([\s\S]*?)\}\)/);
  if (optionsMatch) {
    const props = [];
    const propRegex = /(\w+)\s*:\s*\{[^}]*type\s*:\s*(\w+)/g;
    let m;
    while ((m = propRegex.exec(optionsMatch[1])) !== null) {
      props.push({ name: m[1], type: m[2] });
    }
    return props.length ? props : null;
  }

  // TypeScript generic: defineProps<{ label: string; disabled?: boolean }>()
  const tsMatch = source.match(/defineProps<\{([\s\S]*?)\}>\(\)/);
  if (tsMatch) {
    const props = [];
    const propRegex = /(\w+)\??\s*:\s*([^\n;,}]+)/g;
    let m;
    while ((m = propRegex.exec(tsMatch[1])) !== null) {
      const name = m[1].trim();
      const rawType = m[2].trim();
      let type = 'String';
      if (rawType === 'boolean') type = 'Boolean';
      else if (rawType === 'number') type = 'Number';
      else if (rawType.endsWith('[]') || rawType.startsWith('Array<')) type = 'Array';
      else if (rawType.startsWith('{') || rawType.startsWith('Record<') || rawType === 'object') type = 'Object';
      props.push({ name, type });
    }
    return props.length ? props : null;
  }

  return null;
};

const typeToControl = { String: 'text', Boolean: 'boolean', Number: 'number', Array: 'object', Object: 'object' };
const typeToDefault = { String: `''`, Boolean: 'false', Number: '0', Array: '[]', Object: '{}' };

// 依 storyPlacement 計算 story 目的路徑與元件 import 路徑
// colocated：story 與 .vue 同層；centralized：story 集中到 storiesRoot，鏡像 src/ 相對路徑
const resolveStoryTarget = (filePath) => {
  const posixPath = filePath.replace(/\\/g, '/');
  const componentName = path.basename(posixPath, '.vue');

  if (storyPlacement !== 'centralized') {
    return {
      storyPath: posixPath.replace(/\.vue$/, '.stories.ts'),
      importPath: `./${componentName}.vue`,
    };
  }

  const relFromSrc = posixPath.replace(/^.*?src\//, ''); // 例：components/backstage/shared/X.vue
  const relDir = path.posix.dirname(relFromSrc); // 例：components/backstage/shared
  const destDir = `${storiesRoot}/${relDir}`;
  const upLevels = destDir.split('/').filter(Boolean).length - 1; // 扣掉 'src'，換算回 src/ 需要的 ../ 層數
  const importPath = `${'../'.repeat(upLevels)}${relDir}/${componentName}.vue`;

  return { storyPath: `${destDir}/${componentName}.stories.ts`, importPath };
};

const generateStory = (filePath) => {
  const source = fs.readFileSync(filePath, 'utf-8');
  const componentName = path.basename(filePath, '.vue');
  const category = resolveCategory(filePath);
  const props = extractProps(source);
  const { importPath } = resolveStoryTarget(filePath);

  const hasRouter = /useRouter|useRoute/.test(source);
  const hasPinia = /use\w+Store/.test(source);

  const decoratorImports = [
    hasRouter ? `import { createRouter, createWebHistory } from 'vue-router';` : '',
    hasPinia ? `import { createPinia } from 'pinia';` : '',
    hasRouter || hasPinia ? `import { setup } from '@storybook/vue3';` : '',
  ].filter(Boolean).join('\n');

  const decoratorSetup = [
    hasRouter ? `const router = createRouter({ history: createWebHistory(), routes: [] });` : '',
    hasPinia || hasRouter
      ? `setup((app) => {\n${hasRouter ? '  app.use(router);\n' : ''}${hasPinia ? '  app.use(createPinia());\n' : ''}});`
      : '',
  ].filter(Boolean).join('\n');

  const argTypes = props
    ? props.filter(p => p.type !== 'Function')
        .map(p => `    ${p.name}: { control: '${typeToControl[p.type] ?? 'text'}' },`)
        .join('\n')
    : '';

  const args = props
    ? props.filter(p => p.type !== 'Function')
        .map(p => `    ${p.name}: ${typeToDefault[p.type] ?? `''`},`)
        .join('\n')
    : '';

  return `import type { Meta, StoryObj } from '@storybook/vue3';
${decoratorImports ? decoratorImports + '\n' : ''}import ${componentName} from '${importPath}';
${decoratorSetup ? '\n' + decoratorSetup + '\n' : ''}
const meta: Meta<typeof ${componentName}> = {
  // TODO: 將佔位符替換為：'頂層根節點 / 子分類 / 中文名稱 (EnglishName)'
  title: '${category} / ${subCategory} / ${componentName} (${componentName})',
  component: ${componentName},
  tags: ['autodocs'],${argTypes ? `\n  argTypes: {\n${argTypes}\n  },` : ''}
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {${args ? `\n  args: {\n${args}\n  },` : ' // TODO: add args'}
};
`;
};

// scanRoots 必須由初次完整清冊產生，至少涵蓋 src/components 與所有 src/**/components。
const scanRoots = cfg.scanRoots ?? [];

if (!scanRoots.length) {
  throw new Error('scanRoots 尚未由完整元件清冊產生，請先執行 scan');
}

for (const root of scanRoots) {
  chokidar.watch(`${root}/**/*.vue`, { ignoreInitial: true }).on('add', (filePath) => {
    const { storyPath } = resolveStoryTarget(filePath);
    if (fs.existsSync(storyPath)) return;

    const source = fs.readFileSync(filePath, 'utf-8');
    const content = generateStory(filePath);
    fs.mkdirSync(path.dirname(storyPath), { recursive: true }); // centralized 模式需先建立鏡像目錄
    fs.writeFileSync(storyPath, content, 'utf-8');
    console.log(`[storybook-watcher] ✅ 新增 story：${storyPath}`);
  });

  console.log(`[storybook-watcher] 👀 監聽 ${root}/**/*.vue 中...`);
}
```

更新 `package.json` scripts：

```json
{
  "scripts": {
    "storybook": "storybook dev -p 6006",
    "storybook:dev": "concurrently \"storybook dev -p 6006\" \"node scripts/storybook-watcher.js\""
  }
}
```

啟動（含自動偵測新元件）：

```bash
npm run storybook:dev
# 或
pnpm storybook:dev
```

**行為說明：**
- 新增 `.vue` 到任一 `scanRoots` 目錄 → 自動生成對應 `.stories.ts`
- 已有 `.stories.ts` 的元件 → 不覆蓋
- 修改現有 `.vue` → 不重新生成（保留手動調整的 story）
- Storybook HMR 自動載入新 story，不需重啟

**檔案結構總覽：**

```
.storybook/                              ← 純設定檔
├── main.js                              stories glob、addons、framework
├── preview.js                           全域依賴（PrimeVue、Router、Pinia、CSS）
├── manager-head.html                    SEO 防護（選用）
└── preview-head.html                    SEO 防護（選用）

scripts/                                 ← 工具腳本
└── storybook-watcher.js                 File watcher（依 scanRoots 逐一監聽，依 storyPlacement 決定放置位置）

storybook-categories.config.js           ← 根目錄，納入版控，包含 scanRoots、storyPlacement、storiesRoot 與 categories

src/                                     ← 以下必須在 src/，Vite 才能編譯
├── components/
│   └── **/*.stories.js                  storyPlacement: 'colocated'（預設）時，共置於元件同層
├── pages/**/components/                 若專案慣例將頁面專屬元件放於此，需列入 scanRoots
│   └── **/*.stories.js                  colocated 時共置於元件同層，規則同上
└── stories/
    ├── design/                          設計規範展示元件與 story（手動建立，不受 storyPlacement 影響）
    │   ├── DesignPrinciples.vue
    │   ├── DesignPrinciples.stories.js
    │   └── ...
    ├── components/                      storyPlacement: 'centralized' 時，鏡像 src/components/** 的 story
    │   └── backstage/shared/LcDropdown.stories.js
    └── pages/                           storyPlacement: 'centralized' 時，鏡像 src/pages/**/components 的 story
        └── backstage/role/components/RoleTable.stories.js
```

> **下一步建議：** Storybook 啟動後，建議進行以下任一步驟：
> 1. **填入設計規範內容**：骨架已自動生成，請在 `src/stories/design/` 下編輯各 `.vue` 填入實際設計說明
> 2. **補充 TODO story**：告訴我「補充 [元件名稱]」，幫你手動完成缺少 args 的 story
> 3. **部署（選用）**：說「部署 Storybook」進入 deploy 模式

---

#### 3-11 掃描後驗收流程（硬規則：生成 story 後必須執行）

生成完所有 stories 後，不可直接結束。**必須依序完成以下驗收步驟：**

**Step A：Build 驗證**

```bash
pnpm build-storybook   # 或 npm run build-storybook
```

- 確認 0 errors（警告可忽略）
- 若有 build error → 修 story，再重跑，直到乾淨才繼續

**Step B：瀏覽器逐一掃描**

啟動 dev server 後，透過瀏覽器工具依序訪問每個 story 的 iframe URL 並執行 JS 檢測：

1. 取得所有 story ID：`GET http://localhost:6006/index.json`

```js
const data = JSON.parse(document.body.innerText);
const ids = Object.keys(data.entries).filter(id => data.entries[id].type === 'story');
```

2. 逐一**序列**導航並執行偵測腳本（每個 story 等待 2~3 秒再檢測）：

```js
// 訪問：http://localhost:6006/iframe.html?id=<storyId>&viewMode=story
await new Promise(r => setTimeout(r, 2000));
const err = document.querySelector('.sb-errordisplay__title')?.textContent?.trim();
const errCode = document.querySelector('.sb-errordisplay__code')?.textContent?.trim()?.slice(0,200);
const root = document.querySelector('#storybook-root')?.innerHTML?.length;
const hasDialog = !!document.querySelector('.p-dialog');
// root === 0 或 root 含 '<!--v-if-->' 表示 v-if 條件不成立 → 需修
// hasDialog === true 為 Dialog 元件正常渲染（不需 root > 0）
// err 存在 → runtime error → 必須修
```

3. 判斷標準：

| 狀態 | 判斷條件 | 處置 |
|---|---|---|
| ✅ 正常 | `root > 100` 或 `hasDialog === true`，無 `err` | 通過 |
| ⚠️ 疑似空白 | `root` 為 0 或 `'<!--v-if-->'` | 讀元件原始碼，查 v-if 條件 / lookup map key |
| ❌ 錯誤 | `err` 非空 | 讀 `errCode`，修 required props 或元件邏輯問題 |

4. **可見性與版面檢查：** 每個 story 另檢查至少一個可見元素（寬高大於 2px、非 `display:none`／`visibility:hidden`）、Dialog 是否存在，以及 `document.documentElement.scrollWidth <= innerWidth`。只有 `#storybook-root` 有字串不代表元件可見；Teleport Dialog 要單獨用 `.p-dialog` 判斷。

5. **Docs Canvas 檢查：** 對 fixed overlay、Modal、DevPanel、表格與長內容 story，另以使用者報告的 viewport（未指定時至少 `1783×1271`）開啟 `/docs` URL，不只測 `iframe.html?viewMode=story`。量測卡片／overlay `getBoundingClientRect()` 是否完整落在 iframe，並擷取完整頁面證據。

6. **Console 與 mock 資料檢查：** 對每個有 Tab、Grid、選單或明細路由的頁面，切換所有可操作區塊並確認有資料列、console error 為 0。mock 必須符合 `data-key`、欄位 schema、巢狀明細欄位與跨表 ID／名稱關聯；資料「有列出」但 key 缺失、欄位空白或關聯錯誤仍視為失敗。

7. **證據格式檢查：** 若截圖檔名為 `.png`，以 `file <path>` 或 signature 確認為 PNG。部分瀏覽器工具會輸出 JPEG/JFIF bytes；此時重新匯出真正 PNG，或將檔名改為 `.jpg`，不得以副檔名作為格式證據。

8. **空白處理順序：**
   - required prop → 讀元件完整契約，補符合 validator／lookup map 的最小 args
   - `defineExpose` modal → render wrapper + `onMounted` 觸發；若依賴 API／store，使用 deterministic mock，不呼叫真實後端
   - `inject`／Pinia／Router → 在 Story decorator 或 render setup 提供 context
   - 頁面容器／欄位 wrapper → 用父層 DataTable、表單或展示容器包住；不要把本來只能在父元件內渲染的 wrapper 判定為元件壞掉
   - 仍無法獨立展示的 layout shell → 明確列為 context-dependent，附原因，不得默默當作已通過

**Step C：修復並重驗**

- 所有修復完成後，再次對有問題的 story 執行偵測腳本確認
- 確認全數通過後才可結束掃描任務

> 沒有跑過瀏覽器掃描的 scan 任務視為**未完成**。

---

### Step 4：故事撰寫模式（story）

手動補充或修改指定元件的 story，格式同 3-5，採 CSF 3。

> **下一步建議：** story 寫完後，說「部署 Storybook」可進入 deploy 模式，或說「掃描其他元件」補充更多 story。

---

### Step 5：部署模式（deploy）

靜態產出：

```bash
npm run build-storybook
# 產出至 storybook-static/
```

GitHub Actions 範例（`.github/workflows/storybook.yml`）：

```yaml
name: Deploy Storybook
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: npm ci
      - run: npm run build-storybook
      - uses: peaceiris/actions-gh-pages@v4
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./storybook-static
```

#### Vercel 部署（SPA 路由衝突修正）

同時部署主站與 Storybook 到 Vercel 時，讓 Storybook 靜態檔輸出到 `dist/storybook`：

```json
{
  "scripts": {
    "build": "vite build && storybook build -o dist/storybook"
  }
}
```

`vercel.json` 加入排除規則：

```json
{
  "redirects": [
    { "source": "/storybook", "destination": "/storybook/", "permanent": false }
  ],
  "rewrites": [
    { "source": "/storybook/(.*)", "destination": "/storybook/$1" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

#### SEO 防護

`public/robots.txt`：

```text
User-agent: *
Allow: /
Disallow: /storybook/
```

`.storybook/manager-head.html` 與 `.storybook/preview-head.html` 各加：

```html
<meta name="robots" content="noindex, nofollow" />
```

> **下一步建議：** 部署完成後，建議確認以下事項：
> 1. 開啟部署網址確認 Storybook 可正常瀏覽
> 2. 確認設計規範分類內容是否完整
> 3. 若有新元件加入，說「掃描元件」重新執行 scan 模式更新 stories

---

### Step 6：連結模式（link）

在目標專案的 App 內新增一個可以直接開啟 Storybook 的進入點（按鈕／連結），讓使用者不需要另開終端機或手打 URL 就能進入 Storybook。

#### 6-0 定位進入點（硬規則）

**優先沿用目標專案既有的「開發專用」進入點慣例**（例如已存在的 dev-only 側邊欄項目、開發工具面板、進入點列表），**不自創第二套 UI**。若專案已有類似「組件展示範例」的靜態開發選單，新增 Storybook 進入點應套用同一套顯示規則，不另開一套樣式。

#### 6-1 URL 來源（硬規則）

URL 預設寫死為本機 Storybook port（依 `package.json` 的 `storybook dev -p <port>`，常見為 `http://localhost:6006/`），**不做 `.env` 環境變數化**，除非目標專案已有其他外部連結走 env 設定的既有慣例（YAGNI，避免為單一固定 port 過度設計）。

#### 6-2 開啟方式（硬規則）

若目標專案既有的側邊欄/選單點擊機制只支援站內路由（例如 `router.push`），**需要新增一個通用分支**：若連結是絕對 `http(s)://` 網址，改用 `window.open(url, '_blank', 'noopener,noreferrer')` 開新分頁，不要 `router.push`。這個分支應是通用能力，不只為 Storybook 另寫一套特殊邏輯，未來其他外部連結需求也能重用。若專案已有 `iframe:` 前綴等嵌入式外部連結機制，新分支需放在其之後，不影響現有判斷順序。

#### 6-3 顯示條件（硬規則）

預設**僅非 production 環境顯示**（例如 `import.meta.env.MODE !== 'production'`），避免正式環境出現指向未啟動服務的死連結。若專案已有自己的環境判斷慣例（例如 `nodeEnv`/`isDev` 變數），沿用既有變數，不另建新的判斷方式。

#### 6-4 完成後驗證

1. `pnpm build-storybook`（或對應 npm/yarn 指令）確認新增/修改的進入點所在元件的 story 仍能正常編譯。
2. 手動驗證：`storybook dev`（或 `pnpm storybook`）與目標專案 dev server 並行啟動，點擊進入點確認新分頁正確開啟 Storybook，並確認 production build 下進入點正確隱藏。

> **下一步建議：** 連結進入點建立後，若需要更多元件的 Storybook 覆蓋，說「掃描元件」回到 scan 模式。

---

## 常見錯誤排除

| 錯誤 | 原因 | 解法 |
|---|---|---|
| `Cannot find module '@storybook/vue3-vite'` | 套件未安裝 | `npm install -D @storybook/vue3-vite` |
| `eslint-plugin-storybook@9.x requires storybook@^9.x` (peer dependency) | `eslint-plugin-storybook` 主版本與 `storybook` 不符 | 將 `eslint-plugin-storybook` 版本改為與 `storybook` 相同主版本，例如 storybook@10 → `"^10.x.x"`，再重新執行 install |
| HMR 失效 | Vite config 與 Storybook config 衝突 | 在 `main.ts` 的 `viteFinal` hook 合併設定 |
| CSS 不生效 | global styles 未在 `preview.ts` import | 在 `preview.ts` 加 `import '../src/assets/main.css'` |
| 故事找不到 | stories glob 路徑錯誤 | 確認 `main.ts` 的 `stories` 陣列路徑 |
| PrimeVue 元件渲染失敗 | PrimeVue 未在 preview.ts 註冊 | 在 `preview.ts` 加 `app.use(PrimeVue)` |
| Pinia store 錯誤 | store 在 setup 外呼叫 | story 的 decorator 內先 `app.use(createPinia())` |
| `Unable to index ... Expecting Unicode escape sequence \uXXXX` | story 的 `render.template` 外層 template literal 裡，將 `${...}` 表達式內的反引號或 `${}` 錯誤加上反斜線 | 修正為合法 JS：在 `${...}` 表達式內直接使用 `` `...${value}...` ``，或改拆 `.vue` 展示元件 |
| `A default value needs to be a function when your type is an object or array` | Vue 元件的 `Object` / `Array` prop default 寫成 `{}` 或 `[]` | 回原元件改成 `default: () => ({})` 或 `default: () => []`，再重跑 `build-storybook` |
| Story 畫面空白，無錯誤，`#storybook-root` 只有 `<!--v-if-->` | 元件用 `MAP[props.x]` 做 lookup，story 傳了不存在的 key → computed 回傳 null → `v-if` 不成立 | 讀元件原始碼找 MAP 定義，改用 MAP 中的有效 key（見 §3-2） |
| Dialog 不顯示（`#storybook-root` 為空），無錯誤 | 元件用 `defineExpose({ showModal })` 控制開關，純 args 無法觸發 | 改用 render function + `onMounted(() => modalRef.value?.showModal())`（見 §3-A）|
| Story 有 Dialog 但內容區空白 | 傳入的 Array prop 結構不符元件期望（如 `buttons` 缺少 `group` 欄位） | 讀元件原始碼確認 Array 項目的完整 shape（見 §3-2 深讀清單）|
| `Cannot destructure property 'href' of 'undefined'` | RouterLink slot 沒有可解析的 router context | 在 `preview.ts` 註冊 memory router，並加上 story 對應 route |
| Docs Canvas 高度不足、fixed overlay 被裁切 | fixed 元件不參與正常文件流，Docs 未預留高度 | Story 設 `layout: 'fullscreen'`，以 in-flow wrapper `min-height` 預留空間，再量測 Docs iframe |
| Docs 中 fixed overlay 偏移、縮小或向右溢出 | Docs zoom/transform ancestor 與 fixed 定位交互作用 | 以該 story 的 wrapper class 在 Storybook-only CSS 將 overlay 改為 container-relative；不可只為 Docs 全域改 production CSS |
| Grid 有資料但 console 顯示 key field not found | mock 缺少 `data-key` 對應欄位，或巢狀資料 shape 不完整 | 讀 Grid 的 `data-key`、所有 column fields 與明細表欄位；補齊 mock 並驗證跨表 ID 關聯 |
| 截圖副檔名是 `.png` 但 QA 拒絕 | 實際 bytes 是 JPEG/JFIF | 用 `file` 驗證內容；輸出真正 PNG 或改正副檔名後再送審 |
| 已改 Story title 但側欄未更新 | 開發中的 Storybook 未套用 scanner 更新 | 重啟 `storybook dev`，再以 `index.json` 驗證新雙語 title |
| `No match for { name: ... }` | preview memory router 沒有 Story 使用的 named route | 在 preview routes 加最小 route stub，重啟 Storybook |
| Story root 有 HTML 但畫面仍空白 | 元件被 `v-if`、Teleport、負 margin 或父層 layout 條件隱藏 | 依 §3-11 可見性檢查；補 args、context 或 render wrapper |
| Story 依賴真實 API／store 而空白 | 初始化請求未完成或環境沒有後端 | 在 Story mock store action／API 回傳，禁止讓 Docs 依賴外部服務 |
| Story export 名稱與 URL 對不上，`#storybook-root` 空 | export 名（如 `PrimeIcons`）產生的 story ID 為 `--prime-icons`，但 index.json 登記的是 `--overview` | 將 export 名改為與期望 URL fragment 對應的 PascalCase（`Overview`）|

---

## 邊界條件

| 情況 | 處理 |
|---|---|
| 已有 `.storybook/` 目錄 | 詢問是否覆蓋，預設不覆蓋 |
| 已有 `.stories.ts` 的元件 | 掃描時跳過，不覆蓋 |
| Vite config 有自訂 alias | 在 `main.ts` 的 `viteFinal` hook 內同步 alias |
| 元件有 `inject()` 但無對應 `provide` | 生成骨架 story，標 `// TODO: 需要 provide 上下文` |
| Monorepo 專案 | 確認 `projectPath` 指向正確子套件根目錄 |

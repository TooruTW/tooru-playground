---
name: color-scale-detail
description: color-scale 的完整介面、路由、輸出格式、錯誤處理與使用範例。
---

# color-scale 詳細說明

## Interface

**Inputs:**

- `colors` (`array[string]`, required): HEX 色碼陣列，包含 1-3 個錨點顏色（#RRGGBB 格式）。若 1 色則使用 OKLCH 空間；2-3 色則使用 RGB 線性插值。順序無關，自動排序深淺。
- `kind` (`enum(locked|rotating)`, optional，僅 HSL 路由適用): ramp 類型，未提供時預設 `locked`。

**Outputs:**

- `anchors` (`array[string]`): 輸入的錨點色（原樣回填，未正規化位數），OKLCH／HSL 路由長度為 1，RGB 路由長度為 2-3
- `detectedLevel` (`number|null`): OKLCH 路由回傳偵測到的階數（100-900）；RGB／HSL 路由固定為 `null`
- `colorScale` (`object`): 鍵為色階數（OKLCH／RGB 為 100-900，HSL 為 50-950），值為 `{hex, oklch, rgb, hsl}` 物件，三種路由皆含完整四個 key，路由未涵蓋的欄位填 `null`（非省略）
- `kind` (`string`, 僅 HSL 路由): 實際套用的 ramp 類型（`locked` / `rotating`）

**Preconditions:**

- 輸入 1-3 個有效 HEX 色碼
- Node.js 環境可用（若直接執行腳本）

## 快速開始

```bash
# 1 色模式（OKLCH 設知均勻，輸入色視為 500 錨點）
node .github/skills/color-scale/color-scale-OKLCH.js "#色碼"

# 3 色模式
echo '{"colors":["#深色HEX","#中色HEX","#淺色HEX"]}' | node .github/skills/color-scale/color-scale.js

# 2 色模式（自動計算 500 中間色）
echo '{"colors":["#深色HEX","#淺色HEX"]}' | node .github/skills/color-scale/color-scale.js
```

範例：

```bash
node .github/skills/color-scale/color-scale-OKLCH.js "#3366FF"
echo '{"colors":["#0f172a","#6366f1","#e0e7ff"]}' | node .github/skills/color-scale/color-scale.js
echo '{"colors":["#FFCC00","#00544A"]}' | node .github/skills/color-scale/color-scale.js
```

## 路由判斷

| 輸入色數 | Script | 色彩空間 | 輸入方式 |
| --- | --- | --- | --- |
| 1 色 | `color-scale-OKLCH.js` | OKLCH（設知均勻） | CLI argv |
| 2–3 色 | `color-scale.js` | RGB 線性插值 | stdin JSON |

**何時用 OKLCH？** 只有一個主色，希望色階在視覺感知上平滑漸進。

**何時用 RGB？** 已有多個錨點色（如設計師提供 900/500/100），需要精確對齊。

## 輸入規格

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `colors` | string[2\|3] | 2 或 3 個 HEX 顏色，任意順序，自動排序深淺 |

HEX 格式支援 `#rrggbb` 或 `#rgb`。

- 2 色模式：只提供最深與最淺，500（中間色）自動以兩色 RGB 中點計算。
- 3 色模式：三個錨點分別對應 900 / 500 / 100，顏色不需要有數學關係，可以是完全不同的色相。

## 輸出結構

三支 script（OKLCH／RGB／HSL）共用相同 per-stop 結構，缺值填 `null`：

```json
{
  "anchors": ["#HEX"],
  "detectedLevel": 500,
  "colorScale": {
    "900": { "hex": "#XXXXXX", "oklch": "oklch(L C H)", "rgb": null, "hsl": null },
    "500": { "hex": "#XXXXXX", "oklch": "oklch(L C H)", "rgb": null, "hsl": null },
    "100": { "hex": "#XXXXXX", "oklch": "oklch(L C H)", "rgb": null, "hsl": null }
  }
}
```

### 格式差異說明

| 欄位 | OKLCH 路由（1 色） | RGB 路由（2–3 色） | HSL 路由（1 色） |
| --- | --- | --- | --- |
| `anchors` | 包含 1 個元素的陣列 | 包含 2–3 個元素的陣列（深→淺） | 包含 1 個元素的陣列 |
| `detectedLevel` | 整數 100–900 | `null` | `null` |
| `colorScale[N].oklch` | oklch（...）字串 | `null` | `null` |
| `colorScale[N].rgb` | `null` | 整數陣列 `[r, g, b]` | `null` |
| `colorScale[N].hsl` | `null` | `null` | hsl（...）字串 |
| 頂層 `kind` | 無此欄位 | 無此欄位 | `locked` / `rotating` |

呼叫方需自行對 `null` 做檢查，不可假設欄位一定有值。`kind` 僅 HSL 路由存在，不屬於「缺值填 null」的欄位集合。

### OKLCH 範例輸出

```json
{
  "anchors": ["#3366FF"],
  "detectedLevel": 500,
  "colorScale": {
    "900": {
      "hex": "#091E66",
      "oklch": "oklch(0.279 0.129 265.3)",
      "rgb": null,
      "hsl": null
    },
    "500": {
      "hex": "#3366FF",
      "oklch": "oklch(0.573 0.234 265.3)",
      "rgb": null,
      "hsl": null
    },
    "100": {
      "hex": "#DAEDFF",
      "oklch": "oklch(0.944 0.058 265.3)",
      "rgb": null,
      "hsl": null
    }
  }
}
```

### RGB 範例輸出

```json
{
  "anchors": ["#0f172a", "#6366f1", "#e0e7ff"],
  "detectedLevel": null,
  "colorScale": {
    "900": { "hex": "#0f172a", "oklch": null, "rgb": [15, 23, 42], "hsl": null },
    "500": { "hex": "#6366f1", "oklch": null, "rgb": [99, 102, 241], "hsl": null },
    "100": { "hex": "#e0e7ff", "oklch": null, "rgb": [224, 231, 255], "hsl": null }
  }
}
```

## 插值策略

兩段線性 RGB lerp，各自獨立：

```text
900 ──── 800 ──── 700 ──── 600 ──── 500 ← lerp(dark, medium)
500 ──── 400 ──── 300 ──── 200 ──── 100 ← lerp(medium, light)
```

## 錯誤處理

### OKLCH 路由（1 色）

| 情況 | 行為 |
| --- | --- |
| 未提供 HEX 參數 | stderr 錯誤訊息，exit 1 |
| 非有效 HEX 格式 | stderr 錯誤訊息，exit 1 |
| 輸入色亮度超出 400–600 範圍 | stderr 錯誤訊息（含偵測到的階數），exit 1 |

### RGB 路由（2–3 色）

| 情況 | 行為 |
| --- | --- |
| stdin 非合法 JSON | stderr 錯誤訊息，exit 1 |
| `colors` 欄位缺少或非陣列 | stderr 錯誤訊息，exit 1 |
| `colors` 長度不等於 2 或 3 | stderr 錯誤訊息，exit 1 |
| 任一顏色非有效 HEX | stderr 錯誤訊息，exit 1 |

## Agent 使用指引

執行後將 stdout 的 JSON 物件直接用於：

- CSS token 生成：將 `colorScale` 各 key 對應為 `--color-brand-{stop}` CSS 變數
- 色票 UI 展示：迭代 `colorScale` 物件，依 stop 順序渲染色塊
- 設計系統審核：比對 `colorScale["500"].hex` 與設計稿的主色是否一致

若 exit code 為 1，讀取 stderr 取得原因，修正輸入後重試。

### 1 色模式亮度不符時的處理

若 `color-scale-OKLCH.js` 因輸入色亮度超出範圍而以 exit 1 退出，以問答方式向用戶提供兩個選項：

- A：換一個中性亮度的顏色，重新用單色模式產生色階
- B：AI 主動推薦一個互補錨點色，以 RGB 雙色模式搭配原色產生色階

**B 選項的錨點推薦規則：**

- 若原色偏深（亮度 < 400），推薦一個亮色錨點（接近 `#F5F5F5` 一帶的淺灰或帶色相的淺色）
- 若原色偏淺（亮度 > 600），推薦一個暗色錨點（接近 `#1A1A2E` 一帶的深灰或帶色相的深色）
- 推薦色應盡量與原色同色相或色調相近，避免突兀跳色
- 直接以 `echo '{"colors":["#原色","#推薦色"]}' | node color-scale.js` 格式附上可執行指令，讓用戶確認後直接跑

**回覆範本：**

---

您提供的 `#XXXXXX` 亮度落在第 N 階，超出單色模式的可接受範圍（400–600）。

請問要怎麼處理？

**A** — 換一個中性亮度的顏色
請提供新的主色（品牌色、主題色），我會重新產生色階。

**B** — 搭配 `#YYYYYY`，以雙色模式產生色階
`#YYYYYY` 是我根據您的顏色推薦的互補錨點。兩色會分別對應深端與淺端，以 RGB 插值產生完整九色階。
要試試嗎？

---

---

## HSL 路由（`color-scale-hsl.js`）

### 為什麼需要第三種路由

OKLCH 與 RGB 路由都無法表達**色相隨明度位移**。設計稿常見的手法是淺端偏黃、深端偏紅（暖移），OKLCH 鎖住錨點色相，RGB 插值只在給定錨點之間連線，兩者都產不出這個特徵。而混白／混黑會等比稀釋飽和度，中間調永遠不夠飽和。

把實際設計稿反解到 HSL 後，規律是三條曲線：

| 曲線 | locked 型（主色） | rotating 型（暖色副色） |
| --- | --- | --- |
| H 色相 | 鎖死（如 166°） | 隨明度暖移（39.5° → 20.8°） |
| S 飽和 | 中段拱起，兩端收斂 | 高檔微降（91 → 69） |
| L 亮度 | 由 500 錨點往兩端插值，接近線性 | 同左 |

還原度（對 `design-spec.json`）：locked 平均 RGB 距離 1.11、rotating 為 0.00（逐位元命中）。

### 用法

```bash
node .github/skills/color-scale/color-scale-hsl.js "#167E66" --kind locked
node .github/skills/color-scale/color-scale-hsl.js "#F0881F" --kind rotating
```

`--kind` 省略時預設 `locked`。輸出 50–950；其中 50 / 950 設計稿未定義，屬 token 需求的外推值。

### 選型

| 情境 | 路由 |
| --- | --- |
| 有既有設計稿要對齊 | `hsl`，依主色／暖色副色選 kind |
| 無設計稿，要數學上感知均勻 | `OKLCH` |
| 設計師已給深／中／淺三個錨點 | `color-scale.js` |

錨點亮度落在 400–600 之外時，OKLCH 路由的固定 `L_TARGETS` 會與相鄰階撞在一起產生倒轉色階（CLI 的 400–600 guard 即為此存在），此時應改走 HSL 路由——它的端點會依錨點自適應夾住。

### 跨 repo 契約

`design-spec.json` 是設計稿標註值，同時作為 `web-vue-template/VueTemplate.Client` 的驗收基準。兩邊各自對照它驗證，任一邊實作漂掉都會被自己的測試擋下。修改該檔等同修改設計約定，須有新版設計稿佐證。

`neutralStops`（如 Color01 的 800/900）標記設計稿在該處脫離主色相、收進中性灰，不由 ramp 產生，由呼叫端自行填入。

---

## 目錄結構

```text
.github/skills/color-scale/
├── SKILL.md
├── SKILL-DETAIL.md
├── design-spec.json          跨 repo 設計稿契約
├── color-scale.js            RGB 插值（2–3 錨點）
├── color-scale-OKLCH.js      OKLCH 感知均勻（1 錨點）
├── color-scale-hsl.js        HSL 設計稿規律（1 錨點）
└── tests/
    ├── color-scale.unit.test.js
    ├── color-scale-OKLCH.unit.test.js
    └── color-scale-hsl.unit.test.js
```

## 測試

- 執行：`npm run test:color-scale`
- 覆蓋率（門檻 99% line/branch/function）：`npm run test:color-scale:coverage`
- 三支腳本皆為純函式 + CLI 入口，測試涵蓋純函式單元測試、透過 subprocess 對 CLI stdin/argv 的錯誤分支驗證，以及 HSL 路由對 `design-spec.json` 的容差驗收

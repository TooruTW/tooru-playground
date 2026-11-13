# icon-generator：詳細規格

風格基準是 Lucide 官方設計語言；skill 名稱不綁定 Lucide，產出的 icon 必須能和 Lucide 原生 icon 混用。

**Last Updated:** 2026-10-15

## 來源與版本

- 設計規則：Lucide 官方「Lucide design language」（https://lucide.dev/contribute/icons/design-principles），2026-10-15 讀取
- 參考 SVG 與校準基準：`lucide-static@1.57.0`（2154 個 icon，ISC 授權）
- `validate-icon.js` 的門檻以上述全庫實測校準：2153/2154 個原生 icon 零 error；約 11% 有 warning，因此 warning 是提醒，不是退件條件

## SVG 模板

每個檔案一律從這份模板開始，只改 `class` 與子元素：

```svg
<svg
  class="lucide lucide-<name>"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="…" />
</svg>
```

- 子元素只用 `path`、`rect`、`circle`、`ellipse`、`line`、`polyline`、`polygon`
- 子元素不得帶 `fill`、`stroke`、`stroke-width`、`transform`、`style`、`class`、`id`、`opacity`
- 座標最多 3 位小數；能用整數或 .5 就不用其他小數

## 規則與檢查方式

| # | 規則 | 量化標準 | 檢查方式 |
| --- | --- | --- | --- |
| 1 | 畫布 | 24×24，viewBox `0 0 24 24` | 腳本 error |
| 2 | 安全區 | 路徑幾何落在 2–22（線寬 2 + 留白 1），容差 0.15 | 腳本 error |
| 3 | 線寬 | 2px，不混用 | 腳本 error |
| 4–6 | 線端與轉角 | round cap、round join、置中描邊 | 腳本 error |
| 7 | 圓角 | 寬或高達 8px 的形狀 rx=2，更小的 rx=1；兩條斜線直角相交用 2.41；三條以上線交會處不圓角 | rect 由腳本 warning，path 轉角人工 |
| 8 | 間距 | 不同元素之間、形狀內空隙至少 2px（放得進直徑 2 的圓） | 人工，看預覽放大圖 |
| 9 | 視覺重量 | 模糊後不明顯比 `circle`／`square` 深或淺；筆畫總長 > 110 提示 | 腳本 warning ＋ 預覽模糊測試 |
| 10 | 置中 | 幾何中心偏離 (12,12) 超過 1.5px 提示；不對稱形狀允許光學修正 | 腳本 warning ＋ 人工 |
| 11 | 密度 | 元素數 > 12 提示；16px 下看不出的細節要刪 | 腳本 warning ＋ 預覽 16px |
| 12 | 曲線 | 優先圓弧 `a` 與二次曲線，三次曲線控制點對齊 | 人工 |
| 13 | 像素格 | circle／rect／line 座標在 0.5 格上；斜線盡量 45° | 腳本 warning |
| 14 | 沿用既有形狀 | 變體完全保留基底 icon 的路徑，修飾符位置與尺寸照既有慣例 | 人工，對照 refs |

規則衝突時的優先序：可辨識 ＞ 視覺平衡 ＞ 與 Lucide 一致 ＞ 像素對齊。

## Lucide 慣用寫法

畫之前先找最接近的原生 icon，直接借用以下寫法：

| 需求 | 寫法 | 出處 |
| --- | --- | --- |
| 小圓點、水滴、噴霧 | `<path d="M12 17h.01" />` 或 `v.01` | `shower-head`、`spray-can` |
| 斜向握柄（工具） | `m14 12-8.381 8.38a1 1 0 0 1-3.001-3L11 9` | `axe`、`hammer` |
| 轉角 45° 的方塊頭 | 圓角半徑寫成 `1.205` | `axe`、`pickaxe`、`paint-bucket` |
| 圓柱、切面 | `<ellipse cx="12" cy="5" rx="9" ry="3" />` ＋ 側邊 `V19A9 3 0 0 0 21 19` | `cylinder`、`database` |
| 波浪邊（紙、齒） | 小幅度 `l.933.6a1.3 1.3 0 0 0 1.4 0` 重複 | `receipt` |
| 地面基線 | `M5 21h14` 或 `M2 22h20` | `sprout`、`plant-pot` |
| 勾號修飾符 | `m9 15 2 2 4-4`（依基底內部空間平移） | `calendar-check`、`file-check` |
| 加號修飾符 | `M12 10v6` ＋ `M9 13h6` | `folder-plus` |
| 停用修飾符 | `m2 2 20 20`，並在斜線兩側讓出 2px 缺口 | 各 `-off` icon |
| 輪子 | `<circle cx="7" cy="18" r="2" />` | `truck`、`tractor` |

## 構圖選擇

- 長形手持工具（鋸、刀、鏟、刷）一律用 45° 斜向，從左下往右上；水平擺放會又扁又小，視覺重量不足
- 容器、機具、建築用正面或側面平視，貼齊 2–22 的寬或高其中一邊
- 有方向性的物件（壺嘴、箭頭、車頭）預設朝右

## 誤讀陷阱（試畫實測）

每輪預覽都要逐條檢查：

| 陷阱 | 症狀 | 修法 |
| --- | --- | --- |
| 掛鎖效應 | 提把置中蓋在方形本體正上方，16–24px 看起來像鎖頭 | 提把移到後側或往前偏移，並讓本體明顯大於提把 |
| 疊方塊 | 提把和本體尺寸相近，看起來像兩個重疊的圓角方塊 | 提把壓扁（高 3–4px）或改成單線，本體加大 |
| 字母化 | 對稱的連續弧線或中央短直線讀成 Y、T 等字母 | 水與噴霧改用 `h.01` 點陣；細節線偏離中心 |
| 太扁 | bbox 高度不到 12px，在一排 icon 裡顯得特別小 | 改斜向構圖或放大到貼齊安全區 |
| 箭頭化 | 斜線末端加短垂直線，看起來像箭頭或 T 字 | 縮短末端線，或改成圓弧收尾 |

## 命名規則

- kebab-case，名詞在前、修飾在後：`watering-can`、`receipt-check`、`tractor-off`
- 修飾符沿用 Lucide 既有字尾：`-check`、`-plus`、`-minus`、`-x`、`-off`、`-2`（第二種造型）
- 檔名、`class="lucide lucide-<name>"` 與 `icons.json` 的 name 三者一致

## icons.json Schema

```json
[
  {
    "name": "watering-can",
    "label": "澆水壺",
    "metaphor": "圓角壺身＋後側提把＋45° 壺嘴，末端短線代表蓮蓬頭",
    "refs": ["droplet", "sprout", "paint-bucket"]
  }
]
```

- name：string，required，等於 SVG 檔名
- label：string，optional，介面上的中文名稱
- metaphor：string，required，一句話說明用了哪些形狀、為什麼
- refs：string[]，required，2–4 個 Lucide 原生 icon 名稱，預覽頁會和 `circle`、`square` 一起並排

## 腳本

| 指令 | 用途 | 結束碼 |
| --- | --- | --- |
| `node scripts/validate-icon.js <file.svg 或資料夾> [...]` | 輸出 JSON 報告：pass、errors、warnings、metrics（bbox、strokeLength、elements） | 有 error 為 1，否則 0 |
| `node scripts/build-preview.js --icons <dir> --out <file.html> [--title <文字>] [--lucide-dir <dir>]` | 選用。產出單檔預覽頁：總覽、8 倍像素格放大圖（含 1px 安全區與路徑中心線）、16–48px 尺寸、與 refs 並排、模糊測試、驗證結果、SVG 原始碼、介面情境 | 失敗為 1 |
| `node scripts/build-figma-code.js <file.svg 或資料夾> --page <頁面> [--size 16] [--prefix "icons / generated / "] [--section icon-generator] [--color #000000]` | 輸出一段交給 figma-console `figma_execute` 執行的程式碼；未通過驗證的 SVG 會直接拒絕 | 失敗為 1 |

腳本路徑相對於本 skill 目錄（`.github/skills/icon-generator/`）。預覽頁取參考 icon 的順序：`--lucide-dir` → 執行目錄的 `node_modules/lucide-static/icons` → jsDelivr `lucide-static@1.57.0`。

## 推到 Figma

前置條件：Figma Desktop 已開啟目標檔，並執行 figma-console 的 Desktop Bridge plugin。多個檔案同時連線時，先用 `figma_list_open_files` 確認作用中檔案，不對錯的檔案寫入。

1. 唯讀盤點：找出目標檔既有 icon component 或 instance，記錄尺寸、線寬、顏色、命名規則，以及母元件是否來自外部元件庫（`remote: true`）
2. 決定參數：size 沿用既有 icon（例如 16px 對應線寬 1.333，等於 24px 母稿 2px 等比縮小）；prefix 沿用既有命名的上層路徑，分類不明時用 `icons / generated / `
3. 產生程式碼：`node scripts/build-figma-code.js <outputDir> --page "<頁面>" --size <size>`，把 stdout 原樣交給 `figma_execute`（timeout 建議 15000）
4. 截圖確認：用 `figma_capture_screenshot` 拍 Section，必要時在 Section 內放既有 icon 的 instance 並排對照
5. 回報：component 名稱與 node id；母元件在外部元件庫時，說明新元件目前只在本檔，需設計師移到元件庫後發布

程式碼的行為：
- 找不到同名 Section 時，在頁面既有內容右側 200px 建立 Section，不覆蓋既有內容
- 每個 icon：`createNodeFromSvg` → 依 size 等比縮放 → 合併成單一 `Vector` → 圓頭圓角 stroke、constraints SCALE → 轉成 component，description 寫入 icons.json 的 label 與 metaphor
- Section 內已有同名 component 時略過，回報「已存在，未覆寫」
- 任何一步失敗都刪除本次建立的半成品再拋出錯誤

已知陷阱：
- 外部元件庫的 component 無法從使用端檔案寫入，只能在本檔建立
- 既有 icon 的 instance 可能被覆寫成白色線條（放在深色按鈕裡），拿來對照時要另外改成深色
- 抓參考 instance 時要確認 `getMainComponentAsync()` 是 icon 本身，不是外層按鈕
- 線條顏色預設 `#000000`，不會自動綁定顏色變數；檔案有 icon 顏色變數時，建立後再綁定

## 成功與失敗案例

- 成功：`receipt-check`。完全沿用 `receipt` 外框路徑，中央放 `calendar-check` 的勾號並平移到 (12,12)，一次就與原生 icon 無法區分
- 失敗後修正：`watering-can`。第一版提把置中蓋在壺身上，看起來像掛鎖；第二版提把太大，像兩個疊在一起的方塊；第三版改為後側小提把＋較高的壺身，辨識才成立
- 失敗後修正：`chainsaw`。水平構圖在 24px 只有 10px 高、像插頭；改 45° 斜向後才有工具感，仍需設計師微調握把前腳與鋸齒起點
- Figma 實測：`tree-stump` 以 16px 建成 component，線寬 1.333，和元件庫的 `file`、`search`、`calendar-days`、`upload` 並排時視覺重量一致；`watering-can` 縮到 16px 後提把又接近「疊方塊」，16px 用途需再加大壺身

## 診斷式錯誤格式

回報任何失敗時使用：

```text
問題：<哪個 icon、哪條規則>
可能原因：<1–2 個>
下一步：<具體修改或要使用者決定的事>
```

範例：

```text
問題：sprinkler 第一版在 16px 讀成字母 Y（誤讀陷阱：字母化）
可能原因：左右對稱的連續弧線從噴頭頂端分岔
下一步：水柱改為兩圈 h.01 點陣，重新產出預覽
```

## Top-down 除錯流程

1. 搜尋節點：是否確認過 Lucide 沒有？有疑慮先回報現成候選
2. 隱喻節點：metaphor 是否只用 2–4 個形狀講完？講不完就簡化概念
3. 幾何節點：`validate-icon.js` 是否零 error？只看失敗的 error 訊息修改
4. 辨識節點：預覽頁或 Figma 截圖的 16px 與 24px 是否觸發誤讀陷阱？只修觸發的那條
5. 一致性節點：並排與模糊測試是否明顯比鄰居重或輕？調整尺寸或刪細節

一次只展開失敗的節點；同一個 icon 迭代 3 輪仍不理想時，停止並列入「需設計師微調」。

## 0/1 驗收矩陣

| 檢查 | 0/1 |
| --- | --- |
| 已記錄 Lucide 與 Lucide Lab 搜尋結果 | |
| 每個 SVG root 屬性符合模板 | |
| 每個 SVG 通過 `validate-icon.js`（無 error） | |
| `icons.json` 每筆都有 metaphor 與 2–4 個 refs | |
| 實際截圖檢查過 16px 與 24px（preview 或 Figma 擇一） | |
| figma 目標：component 在 Section 內、未覆寫既有元件、已截圖確認 | |
| 回報中列出所有 warning 與需設計師微調的 icon | |
| 變體 icon 的基底路徑與原生 icon 完全相同 | |

## 邊界與不支援

- 不畫品牌 logo、文字或字母、國旗、實心或多色 icon：Lucide 不收這些類型
- 不保證能通過 Lucide 官方 PR 審查；要回饋上游時另依 lucide.dev 的貢獻流程
- 腳本無法自動判斷 2px 間距、視覺重量與光學置中，這三項一定要看預覽頁
- Figma 只支援 figma-console MCP（Desktop Bridge）；不寫入外部元件庫，也不自動發布
- 正式入庫或發布前，需設計師確認 Figma 截圖或預覽頁

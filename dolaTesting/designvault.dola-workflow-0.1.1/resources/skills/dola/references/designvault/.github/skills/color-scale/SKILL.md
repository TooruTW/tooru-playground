---
name: color-scale
description: 從錨點色展開完整色階。1 色走 OKLCH 感知均勻、2–3 色走 RGB 插值、要對齊既有設計稿走 HSL 規律；詳細規格與錯誤處理見 SKILL-DETAIL.md。
caller: la-design
---

# color-scale

從已決定的錨點色展開完整色階。錨點色由設計判斷決定，本 skill 不負責挑色。

## 何時用

- 需要從 1 個主色產生視覺均勻的完整色階
- 需要從設計師提供的 2–3 個錨點色補齊九色階
- 需要產出對齊既有設計稿的色階，或建立設計系統色彩 token

## 快速判斷

- 有設計稿要對齊：`color-scale-hsl.js "#HEX" --kind locked|rotating`，唯一能表達色相位移的路由
- 無設計稿、1 色：`color-scale-OKLCH.js`；已有 2–3 個錨點：`color-scale.js`
- 三種路由輸出同構 JSON，缺值填 `null`
- 錨點亮度不在 400–600 時 OKLCH 路由會產生倒轉色階，改走 HSL 路由

## 輸入契約

- colors: string[]，required，1-3 個 HEX 色碼（`#RRGGBB` 或 `#rgb`），順序無關，自動排序深淺
- kind: enum(locked / rotating)，optional，僅 HSL 路由適用，預設 locked

## 輸出契約

- 格式：JSON `{anchors, colorScale}`；OKLCH／RGB 路由為 100-900，HSL 路由為 50-950
- 必要欄位：anchors、colorScale；每個 stop 含 hex 欄位
- 降級行為：各路由未涵蓋的欄位（`oklch` / `rgb` / `hsl` / `detectedLevel`）一律填 `null`，呼叫方須自行檢查

## 驗收條件

- 0/1：是否依「有無設計稿 + 錨點色數」選對路由
- 0/1：缺值欄位是否明確填 `null` 而非省略欄位
- 0/1：HSL 路由產出是否通過 `design-spec.json` 的容差驗收

## 詳細說明

- 三種路由的取捨、規律來源、輸出範例與錯誤表：`SKILL-DETAIL.md`
- 設計稿契約：`design-spec.json`，與 VueTemplate.Client 共用
- 實作檔：`color-scale.js`、`color-scale-OKLCH.js`、`color-scale-hsl.js`

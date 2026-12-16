# 無障礙審查報告 — 網站無障礙規範 115.05

**掃描對象**：http://localhost:8765/（含已知問題的本機測試頁）
**掃描日期**：2026/11/4
**檢測依據**：數位發展部《網站無障礙規範》115.05 版（依 WCAG 2.2）
**檢測等級**：AA（含 A）
**規則來源**：`--standard tw`
**axe-core**：4.14.0

## 📋 合規狀態

❌ **不符合 AA 級** — 自動檢測發現違規，需修正

## 📊 檢查統計

| 項目 | 數量 |
|------|-----|
| 執行的自動檢查規則 | 27 |
| 違規規則（115.05／WCAG） | 10 |
| 🔴 High | 3 |
| 🟡 Medium | 5 |
| 🟢 Low | 2 |
| ✅ Pass（通過的規則） | 17 |
| 驗收慣例發現 | 2 |

| 規則來源 | 違規數 |
|--------|-----|
| axe-core（WCAG，含對應檢測碼） | 4 |
| 115.05 自建檢查 | 6 |
| 驗收慣例（ZH） | 2 |

## 🔍 自動檢測發現（115.05 檢測碼／WCAG）

### 🔴 High（必須修復）

**WCAG 1.4.3 — Elements must meet minimum color contrast ratio thresholds**
- 檢測規則：axe-core `color-contrast`
- 說明：Ensure the contrast between foreground and background colors meets WCAG 2 AA minimum contrast ratio thresholds
- 影響元素：1 個
  - `<p class="low">低對比文字</p>`（.low）
- 參考：https://dequeuniversity.com/rules/axe/4.14/color-contrast?application=axeAPI

**HM1110100C｜WCAG 1.1.1 — Images must have alternative text**
- 檢測規則：axe-core `image-alt`
- 115.05 檢測碼：HM1110100C：圖片<img>組件需有替代文字(alt)屬性
- 說明：Ensure <img> elements have alternative text or a role of none or presentation
- 影響元素：1 個
  - `<img src="photo.png">`（img[src$="photo.png"]）
- 參考：https://dequeuniversity.com/rules/axe/4.14/image-alt?application=axeAPI

**WCAG 2.5.8 — All touch targets must be 24px large, or leave sufficient space**
- 檢測規則：axe-core `target-size`
- 說明：Ensure touch targets have sufficient size and space
- 影響元素：1 個
  - `<a href="/news"><img src="icon.png" alt="最新消息"></a>`（a[href$="news"]:nth-child(13)）
- 參考：https://dequeuniversity.com/rules/axe/4.14/target-size?application=axeAPI

### 🟡 Medium（應盡快修復）

**HM1130100C｜WCAG 1.3.1 — Heading levels should only increase by one**
- 檢測規則：axe-core `heading-order`
- 115.05 檢測碼：HM1130100C：網頁中的標題<h1>-<h6>組件必須要按照正確的巢狀層次結構來配置
- 說明：Ensure the order of headings is semantically correct
- 影響元素：1 個
  - `<h3>跳級標題</h3>`（h3）
- 參考：https://dequeuniversity.com/rules/axe/4.14/heading-order?application=axeAPI

**HM1110106C｜WCAG 1.1.1 — 空替代文字的圖片不得有 title 屬性**
- 檢測規則：115.05 自建檢查
- 115.05 檢測碼：HM1110106C：替代文字(alt)屬性值為空字串的圖片<img>組件，不得有標題(title)屬性
- 說明：替代文字(alt)屬性值為空字串的圖片<img>組件，不得有標題(title)屬性
- 影響元素：1 個
  - `<img src="deco2.png" alt="" title="裝飾">`（html > body > main > img:nth-of-type(3)）
- 修復建議：裝飾圖維持 alt="" 並移除 title；若圖片有意義，改寫 alt 而非 title。

**HM1130104C｜WCAG 1.3.1 — 表單欄位僅以 placeholder 作為標籤**
- 檢測規則：115.05 自建檢查
- 115.05 檢測碼：HM1130104C：可見的表單控制元件均需有對應的標籤<label>組件，或有標題(title)屬性，且其內容或值均不得為空字串或空白
- 說明：可見的表單控制元件均需有對應的標籤<label>組件，或有標題(title)屬性，且其內容或值均不得為空字串或空白
- 影響元素：1 個
  - `<input type="text" placeholder="只有 placeholder">`（html > body > main > input:nth-of-type(3)）
- 修復建議：placeholder 輸入後即消失，不能取代標籤；請加上 <label for> 或 title。

**HM1130105C｜WCAG 1.3.1 — 欄位組 <fieldset> 缺少 <legend> 標題**
- 檢測規則：115.05 自建檢查
- 115.05 檢測碼：HM1130105C：表單控制元件組件以欄位組＜fieldset＞組件來分群，並以說明＜legend＞組件來提供標題
- 說明：表單控制元件組件以欄位組＜fieldset＞組件來分群，並以說明＜legend＞組件來提供標題
- 影響元素：1 個
  - `<fieldset><input type="checkbox" id="agree"><label for="agree">同意</label></fieldset>`（html > body > main > fieldset）
- 修復建議：在 <fieldset> 第一個子元素放入有文字的 <legend>。

**CS2140401C｜WCAG 1.4.4 — 字型尺寸使用絕對單位**
- 檢測規則：115.05 自建檢查
- 115.05 檢測碼：CS2140401C：任何CSS樣式規則均使用具名字型尺寸，或者使用百分比或em等相對字型尺寸單位
- 說明：任何CSS樣式規則均使用具名字型尺寸，或者使用百分比或em等相對字型尺寸單位
- 影響元素：1 個
  - `.note { font-size: 13px }`（<style>）
- 修復建議：font-size 改用 rem、em、% 或具名尺寸（如 small、large）。

### 🟢 Low（排入後續迭代）

**HM1240400C｜WCAG 2.4.4 — 毗鄰圖片與文字連結重複**
- 檢測規則：115.05 自建檢查
- 115.05 檢測碼：HM1240400C：連往相同資源的毗鄰圖片與文字，其由替代文字及文字內容產生之鏈結文字只能有一份
- 說明：連往相同資源的毗鄰圖片與文字，其由替代文字及文字內容產生之鏈結文字只能有一份
- 影響元素：1 個
  - `<a href="/news"><img src="icon.png" alt="最新消息"></a>`（html > body > main > a:nth-of-type(1)）
- 修復建議：把連往相同資源的圖片與文字合併成同一個 <a>，圖片改用 alt=""，避免連結文字重複朗讀。

**ME1320200C｜WCAG 3.2.2 — 下載檔案未提供開放格式**
- 檢測規則：115.05 自建檢查
- 115.05 檢測碼：ME1320200C：提供下載之檔案格式應為開放格式如ODF、PDF、HTML等檔案格式
- 說明：提供下載之檔案格式應為開放格式如ODF、PDF、HTML等檔案格式
- 影響元素：1 個
  - `<a href="/files/plan.docx">下載計畫書</a>`（html > body > main > a:nth-of-type(3)）
- 修復建議：Office 檔案（doc/xls/ppt）旁另提供 ODF 或 PDF 版本。

## 🧭 驗收慣例（非 115.05 條文）

以下為 DesignVault 的繁體中文驗收慣例，不屬於《網站無障礙規範》條文，不影響上方合規判定。

**ZH-02 — 全形標點符號一致性檢查**
- 檢測規則：驗收慣例檢查
- 說明：中文句子中應使用全形標點（，。；：！？），網址、數字與程式碼不在此限
- 影響元素：2 個
  - `中文,這裡用了半形`
  - `裡用了半形標點.`

**ZH-06 — 螢幕閱讀器測試 - 繁體中文相容性**
- 檢測規則：驗收慣例檢查
- 說明：測試 NVDA（繁體中文）和 JAWS 螢幕閱讀器的相容性
- 影響元素：1 個
  - `表單缺少標籤`

**需人工確認**

- [ ] ZH-01：繁體中文排版 - 行長與行高（約 15 分鐘）

## 🔶 人工稽核項目（115.05 稽核評量碼）

依檢測等級 AA（含 A），共 50 條成功準則、152 個稽核評量碼需人工稽核。
頁面未偵測到影音元件，略過 5 條準則：1.2.1、1.2.2、1.2.3、1.2.4、1.2.5。

| 成功準則 | 名稱 | 等級 | 稽核評量碼 |
|---------|------|-----|-----------|
| 1.1.1 | 非文字內容 | A | HM1110100E、HM1110101E、HM1110102E、HM1110103E、HM1110104E、HM1110105E、HM1110106E、GN1110107E、GN1110109E、GN1110110E、GN1110111E、HM1110112E、CS1110113E、CS1110114E |
| 1.3.1 | 資訊與關連性 | A | GN1130100E、GN1130101E、GN1130102E、CS1130103E、HM1130104E、HM1130105E、HM1130106E、HM1130107E、HM1130109E、HM1130110E、HM1130111E、HM1130112E、HM1130113E、FA1130114E |
| 1.3.2 | 有意義的序列 | A | GN1130200E、GN1130201E、CS1130202E、CS1130203E、FA1130204E |
| 1.3.3 | 知覺特徵 | A | GN1130300E |
| 1.3.4 | 螢幕方向 | AA | GN2130400E、FA2130401E、FA2130402E |
| 1.3.5 | 識別輸入目的 | AA | HM2130500E、FA2130501E |
| 1.4.1 | 色彩使用 | A | GN1140100E、CS1140101E、GN1140102E |
| 1.4.2 | 音訊控制 | A | GN1140200E |
| 1.4.3 | 對比值(最小) | AA | GN2140300E、GN2140301E、GN2140302E、GN2140303E |
| 1.4.4 | 調整文字尺寸 | AA | GN2140400E、GN2140401E、CS2140402E |
| 1.4.5 | 影像文字 | AA | CS2140500E |
| 1.4.10 | 流動排版 | AA | CS2141000E、CS2141001E、CS2141002E、CS2141003E、SC2141004E、GN2141005E、CS2141006E、CS2141007E、FA2141008E、GN2141009E |
| 1.4.11 | 非文字對比 | AA | GN2141101E、GN2141102E、GN2141103E |
| 1.4.12 | 文字間距 | AA | CS2141200E、CS2141201E、CS2141202E、CS2141203E、CS2141204E、FA2141205E |
| 1.4.13 | 懸浮或焦點內容 | AA | SC2141300E、FA2141301E |
| 2.1.1 | 鍵盤 | A | GN1210100E、FA1210102E |
| 2.1.2 | 無鍵盤操作陷阱 | A | GN1210200E |
| 2.1.4 | 快捷鍵 | A | FA1210401E |
| 2.2.1 | 計時調整 | A | GN1220100E、GN1220101E、FA1220102E |
| 2.2.2 | 暫停、停止和隱藏 | A | GN1220200E、GN1220201E、GN1220202E、GN1220204E、GN1220205E |
| 2.3.1 | 閃爍三次或低於閾值 | A | GN1230100E、GN1230101E |
| 2.4.1 | 跳過區塊 | A | GN1240100E、GN1240101E、GN1240102E、GN1240103E、GN1240104E、GN1240105E |
| 2.4.2 | 網頁標題 | A | HM1240200E |
| 2.4.3 | 焦點順序 | A | GN1240300E |
| 2.4.4 | 鏈結目的(脈絡) | A | HM1240400E、GN1240401E、HM1240402E、HM1240403E、HM1240404E、CS1240405E |
| 2.4.5 | 多種方式 | AA | GN1240500E |
| 2.4.6 | 標題和標籤 | AA | GN2240600E、GN2240601E |
| 2.4.7 | 焦點可視 | AA | CS2240700E、FA2240701E |
| 2.4.11 | 焦點不遮蔽(最小) | AA | FA2241100E |
| 2.5.1 | 指標手勢 | A | GN1250100E、GN1250101E、FA1250102E |
| 2.5.2 | 指標取消 | A | GN1250200E、GN1250201E、FA1250202E |
| 2.5.3 | 標籤名稱 | A | GN1250300E、GN1250301E、FA1250303E |
| 2.5.4 | 動作啟動 | A | GN1250400E、FA1250401E |
| 2.5.7 | 拖曳動作 | AA | FA2250700E |
| 2.5.8 | 目標尺寸(最小) | AA | CS2250800E |
| 3.1.1 | 網頁語言 | A | GN1310100E |
| 3.1.2 | 局部語言 | AA | HM2310200E |
| 3.2.1 | 焦點 | A | GN1320100E |
| 3.2.2 | 輸入 | A | GN1320200E、GN1320201E、GN1320202E |
| 3.2.3 | 一致的導覽 | AA | GN2320300E |
| 3.2.4 | 一致的識別 | AA | GN2320400E |
| 3.2.6 | 一致性幫助 | A | GN1320600E |
| 3.3.1 | 識別錯誤 | A | GN1330100E、GN1330101E、GN1330102E |
| 3.3.2 | 標籤或說明 | A | GN1330200E、GN1330201E、GN1330202E、GN1330203E、GN1330204E、GN1330205E、GN1330206E |
| 3.3.3 | 錯誤建議 | AA | GN2330300E、GN2330301E |
| 3.3.4 | 錯誤預防(法律、財務、個人資料) | AA | GN2330400E、GN2330401E、GN2330402E、GN2330403E |
| 3.3.7 | 冗餘輸入 | A | GN1330700E |
| 3.3.8 | 無障礙認證(最小) | AA | HM2330800E、FA2330801E |
| 4.1.2 | 名稱、角色和值 | A | GN1410200E |
| 4.1.3 | 狀態訊息 | AA | AR2410300E、AR2410301E、AR2410302E、FA2410303E |

未自動化的檢測碼（需人工確認）：HM1110103C、HM1130200C、HM1240102C

評量碼完整訊息見 `.github/skills/a11y/scan/references/tw-accessibility-115.05.json`。

## ✍️ 簽核區

| 項目 | 狀態 |
|------|------|
| 自動化檢測完成 | ☐ |
| 人工稽核完成 | ☐ |
| 最終簽核 | ☐ |

**審查員簽名**：________________  **日期**：________

## 📝 附註

1. 自動化檢測無法覆蓋所有無障礙問題，須搭配上方人工稽核項目
2. 人工稽核應由受過訓練的檢測人員搭配 NVDA 等螢幕閱讀器進行
3. 檢測依據：數位發展部《網站無障礙規範》115 年 5 月版，https://accessibility.moda.gov.tw/

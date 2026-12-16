# project-html-extender 工作流程細節

## 任務定位

- `htmlMode = project-extension-html`
- 固定輸出 HTML + Tailwind CSS（Play CDN）
- 先讀母版或參考頁抽出 contract，再只輸出差異部分
- 嚴格沿用頁框結構、區塊順序、互動模式與視覺風格
- 保留母版 `id` / `data-*` 命名慣例，不沿用原框架 class

## Payload 欄位

關鍵欄位：`task`、`target`、`mode`、`requirement`、`pageType`、`referenceTemplate`、`referencePages`、`dataFields`、`sections`、`pages`、`outputPath`、`context`。

## 母版 Contract 抽取

讀取 `referenceTemplate` 或 `referencePages` 後抽出：

- `shell`
- `sectionOrder`
- `componentMap`
- `interactionPattern`
- `namingConstraints`

批量任務時先輸出 contract 摘要作為進度與自檢基準，不等待確認。

## 輸出技術棧

- HTML + Tailwind Play CDN
- Alpine.js CDN 供互動使用
- 色彩用 CSS 變數或 Tailwind 色票 utility
- 可讀 `.github/skills/page-generator/SKILL.md` 取得結構與命名參考，但 class 一律改用 Tailwind

## 輸出原則

1. 差異優先，只輸出與母版不同的部分
2. 頁框引用母版，不複製貼上
3. class 一律用 Tailwind utility 等價重現
4. `draft` 輸出差異區塊骨架與對照說明
5. `page` 輸出完整頁
6. `batch` 先輸出代表頁，隨即展開其餘頁，直到 pages 全數完成才回呼 dola

## 執行流程

1. 確認母版；`outputPath` 未提供時依 `dola/ROUTING-CONTRACT.md`「輸出路徑（outputPath）」一節套用唯一預設值，不詢問
2. 舊案時先讀 `.github/skills/page-generator/SKILL.md`
3. 讀取母版並抽取 contract
4. 正規化需求
5. 輸出頁面
6. 寫檔
7. 直接回呼 dola，不做品質審核或設計審查

## 必要詢問

- 若未提供 `referenceTemplate`，詢問母版路徑
- `outputPath` 未提供時不詢問，預設值與行為以 `dola/ROUTING-CONTRACT.md`「輸出路徑（outputPath）」一節為準
- 母版確認後即可開始；輸出位置不阻塞開始執行
- 寫檔會覆寫非本次任務產出的既有檔案，或需要刪除檔案時，停下向使用者確認；除此之外，單頁完成、代表頁完成都不是停點

## 邊界

- 沒有母版或參考頁時，拒絕執行並建議改用 `demo-html-generator`
- 不做設計審查、不做品質審核、不導向 mockup 流程

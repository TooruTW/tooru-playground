# test-strategy 詳細說明

**Version:** 0.1
**Last Updated:** 2026-07-08

本文件定義 DesignVault 與實作任務的測試策略。目的不是追求表面 100% 覆蓋率，而是把測試資源集中在最容易造成錯誤、返工或風險的地方。

## 一句話原則

```text
Coverage 是訊號，不是品質本身。
```

## 不採用的規則

不要把下列句子寫成硬性規則：

```text
所有程式碼必須單元測試 100% 覆蓋。
```

原因：100% line coverage 只代表程式碼被執行過，不代表測試有驗證正確行為、邊界條件、錯誤流程、權限或安全性。

## 建議規則

```text
測試策略：
- 不以 100% coverage 作為唯一品質標準。
- 核心邏輯、資料轉換、權限判斷、錯誤處理與 validator 必須有測試。
- 修改既有邏輯時，需補上對應成功、失敗與邊界案例。
- 對於純文件、prompt、靜態規格，使用結構驗證或 checklist，不強制單元測試。
- 若要求 coverage，應同時說明哪些未覆蓋區域可接受，以及原因。
```

## 測試分層

| 層級 | 目標 | 優先度 |
| --- | --- | --- |
| Unit test | 測函式、資料轉換、判斷邏輯 | 高 |
| Integration test | 測多模組協作、檔案讀寫、CLI script | 中高 |
| Validator test | 測規則是否能擋錯與放行正確案例 | 高 |
| Snapshot / structure check | 測文件、prompt、generated artifact 的必要結構 | 中 |
| Manual checklist | 測設計一致性、視覺偏移、a11y 審查 | 中 |

## 必測項目

- 核心商業邏輯
- 權限判斷
- 驗證規則
- 狀態轉換
- 資料轉換
- 錯誤處理
- validator 成功 / 失敗案例
- 會影響 generated artifact 的腳本
- 曾經出過錯的 scar tissue 案例

## 不強制單元測試的項目

- 純文件
- prompt 說明文字
- 靜態規格
- 單純樣式調整
- 低風險文案修改
- 純展示用 HTML，除非有複雜互動邏輯

上述項目仍應視情況使用 checklist、structure validator 或人工審查。

## 給 AI 的指令模板

```text
請補單元測試，但不要為了追求 100% coverage 寫無意義測試。

優先測：
1. 核心邏輯
2. 權限判斷
3. 錯誤處理
4. 邊界條件
5. 資料轉換
6. validator 成功 / 失敗案例

請輸出：
- 新增或修改的測試檔案
- 測試涵蓋的情境
- 尚未覆蓋但可接受的區域
- 若 coverage 未達 100%，請說明原因
```

## PR / Review Checklist

```text
- 是否新增或修改核心邏輯？
- 是否涉及權限、驗證、狀態或資料轉換？
- 是否有成功案例？
- 是否有失敗案例？
- 是否有邊界案例？
- 是否只為了 coverage 寫了空泛 assertion？
- 是否說明可接受的未覆蓋範圍？
```

## Coverage 例外說明格式

```markdown
## Coverage Notes

- Current coverage:
- Target coverage:
- Not covered:
- Reason:
- Risk:
- Follow-up:
```

## DesignVault 特別適用

| 對象 | 建議驗證方式 |
| --- | --- |
| `e2e/validate-*.js` | 單元測試或 fixture-based integration test |
| `admin-html-generator-kit/generated/*.md` | structure validator + checklist |
| `base-template.html` | shell marker check + visual checklist |
| `AI-MANIFEST.md` / `AI-RULES.md` | required section check |
| `agents/*.agent.md` | frontmatter + handoff target check |
| `skills/*/SKILL.md` | frontmatter + line length + required sections |

# 無障礙決策矩陣 (A11y Decision Matrix)

**Last Updated:** 2026-11-06

## 用途

本檔是 a11y 簽核判準與優先度定義的**唯一真相**。gate 模式（`/a11y <路徑> --mode G`）在 review 層 4 之後依本檔輸出簽核結果；其他文件只指向本檔，不另寫判準。

簽核結果只有三態：**Allow／Block／Defer**。需要補充說明時寫在附註，不另立子狀態。

---

## 最終簽核規則

先把「第三方／無法由本專案修復」的項目分出來（見下方該節），這類項目只依該節判斷，不進下列規則 1、3；其餘項目依序判斷，命中即停：

1. 任一 🔴 High 項未通過（含掃描 ❌、人工 ❌、或人工 ⚠️ 尚未確認）→ **Block**
2. 層 2 有 ❌ 嚴重副作用，或修復後出現新的 High 問題 → **Block**
3. 任一 🟡 Medium 項未通過：符合下方 Defer 條件 → **Defer**；不符合 → **Block**
4. 其餘（只剩 🟢 Low 或全部 ✅ Pass）→ **Allow**，Low 項寫入附註並列入 backlog

修復率只作為報告資訊，不單獨作為判準。

**第三方項目**：High 未取得書面 waiver 時等同規則 1，結果為 Block；其餘第三方項目不影響結果，只寫附註。

**缺截圖的 visual 項目**：修復對照報告中缺修改後截圖或標「無法擷取（無預覽環境）」的 visual 項目，不得算 Pass，視同人工「⚠️ 待確認」，再依該項優先度套上方規則（High → Block；Medium 依 Defer 條件）。補齊截圖並確認後才可改判。

---

## 優先度定義

嚴重度四級：🔴 High／🟡 Medium／🟢 Low／✅ Pass（Pass 為已通過，不需決議）。

### 🔴 High（24 小時 SLA）

**定義**：直接影響無障礙操作，無其他方式迴避

**典型項目**

- 視覺焦點指示缺失
- Modal 焦點陷阱（無法退出）
- 重要互動元件無障礙標籤
- 色彩對比 < 3:1（大文字）或 < 4.5:1（一般文字）
- 鍵盤操作完全不可行

**簽核者**：設計總監 + QA 無障礙專員
**可用結果**：Allow 或 Block（High 不得 Defer）

| 自動掃描 | 人工審查 | 結果 | 行動 |
| --- | --- | --- | --- |
| ✅ Pass | ✅ Pass | Allow | 可合併 |
| ✅ Pass | ⚠️ 待確認 | Block（附註：待確認） | 確認通過後重新簽核 |
| ✅ Pass | ❌ Fail | Block | 必須修復 |
| ⚠️ Warning | ✅ Pass | Allow（附註：已人工確認警告不影響） | 可合併 |
| ⚠️ Warning | ⚠️ 待確認 | Block（附註：待確認） | 確認通過後重新簽核 |
| ⚠️ Warning | ❌ Fail | Block | 必須修復 |
| ❌ Fail | 任何 | Block | 必須修復 |

---

### 🟡 Medium（72 小時 SLA）

**定義**：影響無障礙使用體驗，但有替代方案或可接受

**典型項目**

- 複選框／單選按鈕標籤缺失（但有視覺標籤）
- ARIA 屬性不同步（功能仍可操作）
- 表單欄位標籤缺失（但有 placeholder）
- 焦點順序非最優但邏輯可理解

**簽核者**：QA 無障礙專員 + 產品經理
**可用結果**：Allow／Block／Defer

| 自動掃描 | 人工審查 | 替代方案完整度 | 使用者影響 | 結果 |
| --- | --- | --- | --- | --- |
| ✅ Pass | ✅ Pass | — | 最小 | Allow |
| ✅ Pass | ⚠️ 待確認 | > 50% | 低 | Allow（附註說明待確認項） |
| ✅ Pass | ⚠️ 待確認 | 約 50% | 中等 | Defer |
| ✅ Pass | ❌ Fail | < 50% | 高 | Block |
| ⚠️ Warning | ✅ Pass | 完整 | 最小 | Allow |
| ⚠️ Warning | ⚠️ 待確認 | > 50% | 低 | Defer |

**Defer 條件**（全部滿足才可 Defer，否則 Block）：

1. 已建立 Issue 並明確指派 owner
2. Issue 優先度設為 High（無障礙待修項）
3. 已排入下一個衝刺
4. 產品經理同意
5. 在 audit-report 記錄理由與期限

---

### 🟢 Low（無 SLA）

**定義**：增強無障礙體驗，但非必要

**典型項目**

- 頁面標題結構不完美（功能正常）
- 連結文案最佳化（如「詳細資訊」vs「點擊這裡」）
- 額外 ARIA label 建議
- 風格增強（如 focus visible 寬度調整）

**簽核者**：QA 無障礙專員
**可用結果**：Allow（除非發現該項其實屬 High／Medium 而被誤分類）

| 建議實施難度 | 結果 |
| --- | --- |
| 簡單（< 1 小時） | Allow（附註：建議本次順手修） |
| 中等（1–2 小時） | Allow（附註：列入 backlog） |
| 複雜（> 2 小時） | Allow（附註：建立 Epic） |

---

## 第三方／無法由本專案修復

**定義**：問題來源檔不屬於本專案、專案規定不得手改，修復只能靠升級、覆寫或更換套件。

**判定依據**（任一成立，以專案規則為準）：來源檔位於 `lib/`、`vendor/`、`node_modules/`、`third-party/`，或來自外部網域。專案自己的樣式覆寫第三方元件所造成的問題，來源在專案檔，不算第三方。

**報告**：另列「第三方問題」一節（位置見 UNIFIED-ENTRY.md Step 3），每項寫套件名與版本、影響範圍、可行替代：

- 升級套件版本
- 專案內覆寫樣式（需專案同意，並承擔日後維護）
- 更換元件

**優先度與簽核**：優先度仍依上方「優先度定義」判定，不因是第三方而降級；只有簽核處理不同，結果仍只有 Allow／Block／Defer。

| 優先度 | 結果 | 條件 |
| --- | --- | --- |
| 🔴 High | Block | 預設。High 不得 Defer |
| 🔴 High | Allow（附註：第三方，已有書面 waiver） | 簽核者（設計總監＋QA 無障礙專員）書面同意，並在 audit-report 記錄套件名與版本、影響、替代與重新評估期限 |
| 🟡 Medium | Allow（附註：第三方，已建立 backlog Issue） | 已建立 backlog Issue 並指派 owner；不需符合 Defer 條件，也不排入下一衝刺 |
| 🟢 Low | Allow（附註：第三方，列入 backlog） | 無 |

- 第三方 Medium 未建立 backlog Issue 或未指派 owner 時，結果為 Block，補齊後重新簽核
- 取捨：不新增「第三方」簽核狀態，避免破壞三態；High 的放行走原本就有的「書面 waiver」，不新開 Defer 例外
- 同一個檢測碼同時有專案來源與第三方來源時，拆成兩項分別判定；專案來源那項照一般規則

---

## 使用場景

### 場景 1：High 項有 Warning

```text
狀況：焦點指示器修復中
自動掃描：⚠️ Warning（需手動測試焦點）
人工審查：⚠️ 不確定所有元件都已修復

決策流程：
1. 要求開發者提供「修復檢查清單」
2. QA 逐個元件用鍵盤測試
3. 全部通過 → Allow
4. 仍有元件未確認或失敗 → Block（附註列出未完成元件與 24 小時 SLA）
```

### 場景 2：Medium 項考慮 Defer

```text
狀況：5 個表單欄位缺少 label
自動掃描：⚠️ Warning（5 個 input 無 label）
人工審查：⚠️ 已有 placeholder，使用者可理解，但螢幕閱讀器無標籤

決策流程：
1. 評估 placeholder 是否足以替代 label
2. 可替代且符合 Defer 條件 → Defer（Issue 已建立、下一衝刺修復）
3. 不可替代或不符合 Defer 條件 → Block，修復後重新跑 gate
```

### 場景 3：High + Medium 混合

```text
狀況：修復包含焦點指示器（High）與表單標籤（Medium）

1. 先判 High：任何焦點缺失 → 整體 Block
2. High 全部通過後再判 Medium：符合 Defer 條件 → Defer，否則 Block
3. 結果：High Pass + Medium Defer → Defer；High Pass + Medium 不符合 Defer → Block
```

---

## 簽核前檢查清單

```text
□ 掃描已依本次 standard／level 完整執行
□ 掃描結果已匯出（報告）
□ 層 3 有命中的補充清單已檢查（設計系統／台灣在地／誤判／視覺回歸）
□ 螢幕閱讀器測試已執行（NVDA ≥ 2024，繁體中文）
□ 焦點測試：Tab 遍歷全部互動元件
□ 200% 縮放測試：無水平捲動
□ 所有 High 項已修復，或取得簽核者書面 waiver
□ Medium 項已修復或符合 Defer 條件
□ Low 項已評估，列入附註或 backlog
□ audit-report 已完整填寫，責任人與期限已記錄
```

---

## 簽核者權限與責任

| 角色 | 權限 | 責任 |
| --- | --- | --- |
| **QA A11y 專員** | Allow／Block／Defer | 技術審查，遵循決策矩陣 |
| **設計總監** | Allow／Block（High） | High 最終簽核 |
| **產品經理** | Allow／Defer（Medium） | 商業影響評估 |
| **開發主管** | 提出 Block 技術回饋 | 修復可行性確認 |

---

## 常見異議處理

### 異議 1：「這個 High 不夠嚴重，應該能 Defer」

- High 不得 Defer；若認為誤分類，提出異議並重新分類為 Medium，再依 Medium 規則判斷
- waiver 需簽核者書面同意並記錄理由

### 異議 2：「修復時間超過 SLA，但已接近完成」

- Medium 已接近完成且符合 Defer 條件 → Defer（下一衝刺必完）
- 其餘情況 → Block，完成後重新跑 gate

### 異議 3：「自動掃描結果不準確，有誤判」

- 參考 [../checklist/false-positives.md](../checklist/false-positives.md) 核對是否已知誤判
- 新類型誤判記錄並更新 false-positives.md
- 提出異議時附證據（截圖 + NVDA 測試結果）

---

## 版本歷史

| V | Date | Changes |
| --- | --- | --- |
| 1.0 | 2026-03-27 | 初版發佈，基於 human-decisions.md，3 優先度層級 |
| 1.1 | 2026-11-04 | 收斂為 Allow／Block／Defer 三態，Hold、Allow w/ Note、Allow w/ Promise 等子型別併入附註或 Defer；新增最終簽核規則 |
| 1.2 | 2026-11-04 | 新增缺截圖的 visual 項目判定 |
| 1.3 | 2026-11-04 | 新增「第三方／無法由本專案修復」類別與簽核規則 |

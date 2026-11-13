# La-Quality 固定審查清單

本檔在 `mode: code`、`mode: design-match`、`mode: full` 時讀取。  
`mode: fast-gate` 時**不讀本檔**，只執行主 prompt 的三類急症檢查。

---

## 程式碼審核

- [ ] 邏輯正確性：功能行為符合需求說明
- [ ] 程式碼結構：組件拆分合理，無過度耦合
- [ ] Vue 細則（條件式）：僅 `code`／`full` 且實際受審範圍含 Vue 實作時，依 [vue-development/SKILL-DETAIL.md](../../skills/vue-development/SKILL-DETAIL.md) 審核本次改動或使用者明確指定的 Vue 行為；審核邊界與例外依 [WORKFLOW-CONTRACT.md](./WORKFLOW-CONTRACT.md) 的「Vue 細則參考」段落，不觸發實作 skill
- [ ] 可維護性：命名清楚，無不必要的複雜度
- [ ] 技術棧合規：依 `.agents/skills/designvault-constraints/SKILL.md` §1 目標專案優先原則（審核時現讀），以目標專案已確立的技術棧為基準並附檔案證據；只有本次變更未經授權新引入、移除或遷移框架、UI 元件庫、CSS 方案或語言（如 JS 專案新增 `lang="ts"`）才列為問題，目標專案原本未採用 DesignVault 預設的部分不算違規；受審範圍外的既有落差分開標示，不使本次失敗。審核 DesignVault 本體或新建專案時，以 §1 預設清單為基準
- [ ] 色彩變數：依 §2 適用前提決定比對對象——有 Tailwind 或 PrimeVue 時比對 DesignVault token 且無硬寫 HEX / RGB；兩者皆無時比對目標專案既有變數，不要求改用 DesignVault 命名
- [ ] 無明顯安全漏洞（XSS、注入等）

---

## 對照設計稿確認實作一致性

- [ ] 五態行為符合設計稿規格：Normal / Hover / Focus / Disabled / Error
- [ ] RWD 表現符合設計稿斷點規格：mobile / tablet / desktop
- [ ] 間距、色彩、字體與設計稿一致（使用設計 token；token 比對對象依 `designvault-constraints` §2 適用前提決定）
- [ ] 互動動線與設計稿流程一致

---

## 已知問題確認（pitfall 讀取程序）

開始審查前執行：

1. 載入 `memory/cold/pitfalls/` 所有 `resolution: active` 的檔案
2. 依 `scope` 過濾，只保留與本次審查目標相關的條目
3. 提取每條的 `la-quality 檢查點` 欄位，加入本次審查清單
4. 若無相關 pitfall，跳過此步驟
5. 檔案只有舊欄位 `status` 而無 `resolution` 時，視為未遷移：在回報中指出該檔案路徑，不得把 `status` 值當作 `resolution` 解讀

> 目的：把團隊已知的錯誤模式自動轉為每次審查的主動檢查項目。

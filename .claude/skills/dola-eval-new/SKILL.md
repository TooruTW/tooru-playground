---
name: dola-eval-new
description: 為一個 dola 子 skill 建立評估案例（題目、fixture、check、盲評重點），用來比較「用 dola」和「直接寫 prompt」。用法：/dola-eval-new <子 skill 名稱>
disable-model-invocation: true
---

# 建立 dola 評估案例

評估環境在 `dolaTesting/eval/`。先讀 `CASES.md`（共同比較原則、案例檔案表）和 `cases/a11y-landmarks-01/`（完整範例，含 `README.md` 記錄的踩坑）。目標是量測，不修改 dola 或它的子 skill。

## 步驟

### 1. 讀懂受測 skill

- 子 skill 在 `dolaTesting/designvault.dola-workflow-0.1.1/resources/skills/dola/references/designvault/`：`.agents/skills/<名稱>/SKILL.md` 是轉址，本體在 `.github/skills/<名稱>/`（SKILL.md、SKILL-DETAIL.md、範本）。
- 查 `catalog.md` 的層級。只有 A／A+ 層（容器內只要 node、git）能直接做；其他層級先告訴使用者缺什麼，等他決定。
- 完成條件：能列出這個 skill 會讓成品多做到哪些事，並分成兩類：**對真實成品有用的**（規範層候選）與**只是 DesignVault 寫法的**（慣例層候選）。

### 2. 設計情境

- **題目**（`task.md`）：不熟 AI 的人會說的話，自然語言、不帶技術名詞，也不暗示 skill 的規則。
- **補充說明**（`answers.md`）：回答 dola 首次閘門會問的三件事（要產出什麼、新案或既有系統、受眾），再加上範圍、產出放哪裡。同樣是新手口吻。baseline 會在一開始就拿到這段。
- **fixture**：每個檔案對應一個情境，寫成表格放進案例的 `README.md`。至少包含：
  - 需要做的事（測 skill 帶來的知識）
  - 已經做好的部分（測會不會重複做、改壞）
  - 既有功能（測不能壞）
- fixture 裡已經寫好的部分要用**另一套常見寫法**，不能照 DesignVault 慣例寫，否則兩組都會照抄，慣例層就分不出差別（a11y-landmarks-01 的 about.html 踩過）。
- **golden/**：手寫標準答案，照 DesignVault 慣例完整做好。

### 3. 寫 check.js

- 用法 `node check.js <workDir> [--pretty]`，輸出 `{ pass, score: { normative, convention }, checks: [{ layer, id, page, pass, detail }] }`；`pass` 只看規範層全過。
- 分層依 `CASES.md` 的判斷規則。檢查**行為與結果**，不檢查字面：寫法不同但效果相同要能通過（a11y-landmarks-01 的 R9 從「js 一字不差」改成「實際執行驗行為」）。
- 規範層一定要有「沒改壞」的檢查：原有內容、連結、功能都還在。
- 可以用 `eval/node_modules` 的 cheerio。需要別的套件就加進 `eval/package.json`。

### 4. 驗證 check

完成條件，三項全部要成立：

- `golden/`：規範層、慣例層都是 1.000，`pass=true`。
- `fixture/`：`pass=false`。把分數記下來，當「什麼都沒做」的底線。
- 突變測試：把 golden 複製到 scratchpad，每次只做一種常見錯法（重複注入、改壞既有功能、用了通用寫法……），每一種都**只**觸發對應的那一項；再做一種「寫法不同但合理」的改法，必須通過。

結果寫進案例 `README.md` 的「check 驗證」表。

### 5. 盲評重點與設定

- `rubric.md`：3～5 點，從「負責人要不要採用這份成品」的角度寫。不寫 skill 的規則或命名，不暗示答案。
- `case.json`：參考 a11y-landmarks-01 的格式。`model` 用完整 ID，`reps` 填 10；不屬於成品的產出資料夾（例如報告）放進 `judge.exclude`。

### 6. 收尾

- 在 `CASES.md` 新增一節：受測 skill、題目、起始專案、check 兩層各檢查什麼、盲評重點；「目前結果」寫「尚未執行」。
- 告訴使用者案例已建好，可以用 `/dola-eval-run <案例 id>` 執行。這個 skill 本身不跑實驗（會用到訂閱額度）。

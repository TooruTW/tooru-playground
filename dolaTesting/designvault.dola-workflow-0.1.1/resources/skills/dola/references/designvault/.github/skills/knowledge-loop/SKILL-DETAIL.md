# Knowledge Acquisition Loop (KAL) — 詳解

> **Principle 0：「知道自己不知道」優先於「零幻覺」。**
> 答不出來就說答不出來，不編。每個決策都掛 source citation。

借鑑 MindForge 零幻覺六道防線，應用於 AI 輔助開發的規劃與審查階段。

## 何時觸發

- **@planning** 產出 proposal / design / specs 前 → **強制執行**
- **@la-quality** 審查前 → **可選用**（蒐集 codebase pattern 比對）
- **tasks 產出** → **不觸發**（tasks 基於 specs 推導，不需額外蒐集）
- **使用者明確說「不要搜尋，直接規劃」** → **跳過 KAL**

## 三步驟流程

```
Search ──→ Distill ──→ Verify ──→ 產出 Artifact
  ↑                        │
  └── 知識不足時回到 Search ←┘
```

### Step 1: Search（搜尋蒐集）

根據需求關鍵字，蒐集 codebase 中的相關知識：

- `semantic_search` — 找出語意相關的程式碼、模組、設計模式
- `grep_search` — 精確搜尋特定名稱、常數、enum、設定值
- `read_file` — 深入閱讀搜尋結果中的關鍵檔案

**搜尋目標**：

- 類似功能的既有實作（怎麼做的？用什麼 pattern？）
- 相關 Entity / Service / Controller 的現有結構
- 命名慣例與分層慣例
- 可能受影響的上下游程式碼

### Step 2: Distill（蒸餾分類）

將搜尋結果分為兩類：

**Fact（事實）** — 有程式碼佐證，必須標註 source：

```
[Fact] NewsService 使用 IApplicationDbContext 注入，實作 IQueryListService<NewsListQuery, NewsListSearchRequest>
       — WebTemplate.Server/Services/NewsService.cs#L20
```

**Assumption（假設）** — 無直接佐證，需確認：

```
[假設] 新功能應繼承 BaseApiController — 需確認是否為 API 端點
```

**產出格式**：

| 類型 | 描述 | Source |
|------|------|--------|
| Fact | NewsService 用 IApplicationDbContext pattern | Services/NewsService.cs#L20 |
| Fact | Controller 繼承 BaseApiController | Controllers/NewsController.cs#L5 |
| 假設 | 新功能需要獨立的自訂驗證邏輯 | 需確認 |

### Step 3: Verify（驗證收斂）

自問以下問題判斷知識是否充足：

1. **關鍵決策都有 Fact 支撐嗎？** — 架構選擇、命名、分層依據
2. **有沒有可能影響設計但還不知道的事？** — 外部依賴、權限模型、資料流
3. **Assumption 的風險可接受嗎？** — 高風險假設必須確認，低風險可先推進

**判斷**：

- **知識充足** → 進入 artifact 產出，每個決策附 citation
- **知識不足** → 針對具體缺口回到 Step 1（Search），不重複搜尋已知部分
- **完全無結果**（全新功能）→ 全部標記為 Assumption，告知使用者：「codebase 無類似實作，以下設計為假設，請確認」
- **多輪仍不足** → 用 askQuestions 請使用者提供缺失資訊，不猜

## Artifact 產出規則

KAL 完成後產出的 artifact 中：

- 每個架構決策**必須**附帶 citation 或標記為 Assumption
- Proposal 的 "What Changes" 每項標註 source
- Design 的每個 Decision 說明依據哪些 Facts
- Specs 的 Requirements 參照既有行為（若有）

## 反模式

- ❌ 跳過 Search 直接寫 proposal → 高幻覺風險
- ❌ 搜尋了但不分類 Fact/Assumption → 無法區分事實與臆測
- ❌ Assumption 太多但不回 Search → 知識不足就動手 = 返工
- ❌ 過度搜尋已知的事 → 浪費 token，知識充足就停止

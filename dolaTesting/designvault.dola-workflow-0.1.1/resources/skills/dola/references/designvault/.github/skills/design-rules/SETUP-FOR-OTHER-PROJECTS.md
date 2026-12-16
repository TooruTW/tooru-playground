# Design Rules Skill — 跨專案複用指南

本 Skill 的規則與檢查清單是為 DesignVault 設計的，但核心結構可複用於其他設計系統。

---

## 📋 複用的三個層級

### Level 1: 複用文檔結構（最簡單）

```
從 DesignVault 複製這些檔案到你的專案：
├── docs/rules-hard.md            → 修改規則值，保留結構
├── docs/design-philosophy.md     → 修改理由與背景
├── checklist/design-review.md    → 修改清單項目
└── examples/                      → 加入你的正負例
```

**工作量**：2-3 小時。改一改數值與例子即可。

### Level 2: 客製化規則（中等）

1. **審視你的設計系統基礎**
   - Token 值（色彩、間距、排版）
   - 無障礙標準（WCAG / 在地規範）
   - 現有的設計模式與限制

2. **決定 Hard Rules**
   - 哪些是不能碰的邊界？（通常：尺寸、色彩系統、對比度）
   - 哪些由於技術限制必須統一？（圓角、陰影、動畫時長）

3. **決定 Soft Rules**
   - 推薦但可例外的做法？
   - 新人容易搞錯的地方？

4. **定義 Free Zone**
   - 設計師完全自主的空間

**工作量**：1-2 天。需要與設計師團隊討論。

### Level 3: 整合進 OpenSpec（進階）

若你的專案也用 OpenSpec：

```
openspec/specs/
└── design-system-rules/
    ├── spec.md              # Skill 的需求定義
    └── token-constraints.md # Token 約束規格
```

這樣 Design Rules 成為有版本管理的系統規格。

---

## 🔄 複用檢查清單

### 必改的地方

| 項目 | 例子 |
|-----|------|
| **最小文字** | DesignVault: 12px → 你的值: ? |
| **圓角值** | DesignVault: 4/8/16/9999 → 你的值: ? |
| **色彩系統** | DesignVault: brand / semantic / base → 你的值: ? |
| **間距基準** | DesignVault: 4px → 你的值: ? |
| **對比度** | DesignVault: WCAG AA → 你的值: ? |

### 可保留的地方

- 結構與分層邏輯（Hard / Soft / Free）
- 檢查清單格式（勾選框、Hard/Soft 標記）
- 自查流程說明
- 例外申請流程

---

## 📝 客製化步驟

### Step 1: 複製檔案到你的專案

```bash
cp -R skills/design-rules/ /your-project/skills/
# 或在你的 repo 根目錄新建 skills/design-rules/
```

### Step 2: 更新 docs/rules-hard.md

```markdown
## Typography Rules

### Requirement: Minimum Font Size
- **Value**: 12px  ← 改成你的最小值
- **Applies to**: All text
- **Level**: Hard
- **Reason**: WCAG 2.2 AA compliance, ensure readability for low-vision users
```

編輯清單中的所有數值與理由。

### Step 3: 更新 checklist/design-review.md

```markdown
### Typography

- [ ] **[HARD]** 所有文字 ≥ 12px  ← 改成你的最小值
- [ ] **[HARD]** 色彩對比度 ≥ 4.5:1 (正文) / 3:1 (圖表)
```

逐項對應到你的規則。

### Step 4: 新增你的正負例

```markdown
在 examples/design-rules-applied.md 中加入你的真實設計稿截圖或 Figma 連結
```

### Step 5: 與設計師團隊同步

- 發佈新規則
- 請新手試用並回報不清晰的地方
- 迭代改進

---

## 🔗 整合進 OpenSpec（可選）

若你的專案也用 OpenSpec，可以這樣做：

```bash
# 在你的 openspec/specs 中新建
mkdir openspec/specs/design-system-rules
cp openspec/changes/add-design-rules-skill/specs/design-system-rules/spec.md \
   openspec/specs/design-system-rules/spec.md
```

這樣規則就有版本控制 + 變更記錄。

---

## ⚠️ 注意事項

### 1. Token 一致性

硬規則應與 `tokens.json` / `tokens.css` 一致。若改了規則值，也要更新 Token：

```json
{
  "constraints": {
    "typography": {
      "min-font-size": {
        "value": "你的最小值",  ← 修改
        "level": "hard"
      }
    }
  }
}
```

### 2. 無障礙標準

改規則時，檢查是否仍符合當地的無障礙要求（WCAG、台灣規範等）。若降低標準要謹慎。

### 3. 設計師共識

最好先與設計團隊討論，而非單方面決定。「為什麼是這個值」的共識很重要。

### 4. 逐步推行

不要一次式全面改規則。建議：
- Week 1: 發佈新規則 + 文檔
- Week 2: 請新人試用
- Week 3: 修正不清晰的地方
- Week 4: 應用於新設計

---

## 📞 需要幫助？

- 改不了詞彙或不確定如何客製化 → 看同級目錄的原始檔案做參考
- 不確定某個規則是否合理 → 讀 docs/design-philosophy.md 的理由
- 想新增自動化檢查 → 參考 DesignVault 的 agent-skills/ 目錄（未來計畫）

---

## 版本

Design Rules Skill v1.0  
最後更新**：2026-06-23

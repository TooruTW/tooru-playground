# 設計規則 Skill — 快速開始（1 分鐘版）

**如果你只有 1 分鐘**，看這個 👇

---

## 3 層規則系統

### 🔴 Hard Rules（硬規則 — 不能違反）
- **排版**：文字 ≥ 12px、對比度 ≥ 4.5:1
- **色彩**：CTA 按鈕必須 `--color-brand-primary`、語意色必須用對
- **圓角**：只能 4px / 8px / 16px / 9999px
- **間距**：所有值必須 4px 倍數
- **互動**：不能連續閃爍

❌ 違反 = PR 打回，無法合併

---

### 🟡 Soft Rules（軟規則 — 推薦做法）
- **推薦排版層級**：12/14/16/18/20/24/28/32/36px
- **推薦互動時序**：Hover 150-200ms，Modal 300-400ms
- **推薦元件狀態**：4 種（Normal/Hover/Focus/Disabled）

⚠️ 不符合？可以申請例外，Design Lead 評估

---

### 🟢 Free Zone（完全自由）
- 版式編排、微互動、圖片選擇、文案風格
- 設計師 100% 主權，無需遵守

✅ 盡量發揮創意吧！

---

## 快速自查（5 分鐘）

**新設計完成後，快速檢查一遍**：

```
□ 排版：所有文字 ≥ 12px？色彩對比 ≥ 4.5:1？
□ CTA：按鈕用 --color-brand-primary 了嗎？
□ 圓角：只用了 4/8/16/9999px？
□ 間距：所有 margin/padding 都是 4px 倍數？
□ 互動：沒有連續閃爍，Hover ≤ 200ms？

全部✅？可以提 PR 了！
```

❓ 如果有軟規則不符？→ 填 `templates/exception-request.md` 說明理由

---

## 詳細文檔在這裡

| 文件 | 用途 | 時間 |
|------|------|------|
| **[SKILL.md](SKILL.md)** | 完整說明 + FAQ | 10 分鐘 |
| **[checklist/design-review.md](checklist/design-review.md)** | 詳細檢查清單 | 5 分鐘（自查時用） |
| **[docs/rules-hard.md](docs/rules-hard.md)** | 硬規則詳解 + WCAG 依據 | 15 分鐘 |
| **[docs/rules-soft.md](docs/rules-soft.md)** | 軟規則詳解 | 10 分鐘 |
| **[docs/exceptions.md](docs/exceptions.md)** | 例外申請流程 | 5 分鐘 |
| **[examples/design-rules-applied.md](examples/design-rules-applied.md)** | 正確 vs 錯誤範例 | 10 分鐘 |

---

## 常見問題

**Q: 我的設計違反了 Hard Rule，怎麼辦？**  
A: 不行，必須改。Hard Rule 是無可商量的底線。

**Q: Hard Rule 太嚴格了，我想要例外**  
A: 說明理由，填 `exception-request.md`，但批准的機率很低（<10%）

**Q: Soft Rule 不符合，可以例外嗎？**  
A: 可以，填表說理由，Design Lead 通常會批准（>80%）

**Q: 還有其他自由的地方嗎？**  
A: 有的！自由空間包括：版式編排、微互動、圖片、文案、特效。盡量創新吧 ✨

---

## 下一步

👉 **新設計要開始了？**
1. 先讀這份 Quick Start
2. 用 `design-review.md` 自查一遍（5 分鐘）
3. 提 PR，Design Lead 會複查

👉 **想深入了解規則由來？**
- 讀 `design-philosophy.md` 瞭解每條規則的科學根據

👉 **需要例外？**
- 看 `exceptions.md` 瞭解申請流程

---

**準備好了嗎？** 開始設計吧！🎨

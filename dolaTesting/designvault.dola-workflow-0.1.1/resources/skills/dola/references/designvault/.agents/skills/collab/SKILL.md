---
name: collab
description: "多代理人協作工作流。核心是適才適用與上下文節流；worker 依任務類型選擇 Claude / Codex / Gemini，避免高階模型讀取不必要上下文；支援 division / review / debate、Mission Brief 確認、Tier 可見、.coord/ 持久化黑板、CLI 偵測與 fallback 鏈。"
---

# collab（Codex adapter）

這是 Codex 的 project skill entry；完整規則仍以 canonical skill 為準。

## 執行

1. 先讀 `.github/skills/collab/SKILL.md`。
2. 需要完整流程、範本或除錯規則時，再讀同目錄的 `SKILL-DETAIL.md`（若存在）。
3. 完全依 canonical skill 執行，不在 adapter 複製或改寫規則。

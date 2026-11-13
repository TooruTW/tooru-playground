# 在其他專案使用 a11y

**Last Updated:** 2026-11-06

DesignVault 只在本機保留一份，不複製、不以 submodule 掛進其他專案。其他專案要做無障礙檢驗時，從 DesignVault 呼叫並把目標指向該專案路徑。

## 使用方式

在 DesignVault 工作區開啟 Claude Code 或 GitHub Copilot，執行：

```text
/a11y <其他專案的絕對路徑>
```

或交給 `/dola`，由 dola 依 `.github/agents/dola/A11Y-ENTRY.md` 路由。選單、參數與報告格式見 [UNIFIED-ENTRY.md](./UNIFIED-ENTRY.md)。

| 目標 | 指令 |
| --- | --- |
| 交付前簽核 | `/a11y <路徑> --mode G` |
| 只看問題 | `/a11y <路徑> --mode S` |
| 修復 | `/a11y <路徑> --mode F` |
| 已部署網站 | `/a11y https://...` |

## 注意事項

- 修復模式會寫入目標專案，不會寫入 DesignVault；目標專案應為 git repo，修改前先保留 commit
- 目標專案自己的 `AGENTS.md`／`CLAUDE.md` 慣例優先，修復須是該專案既有架構的自然延伸
- 呼叫工具的檔案存取範圍若限制在目前 workspace，請以 multi-root workspace 同時開啟 DesignVault 與目標專案
- `.github/` 經 lcaipack 部署到其他專案的情境，前置條件見 [.github/agents/SETUP-FOR-OTHER-PROJECTS.md](../../agents/SETUP-FOR-OTHER-PROJECTS.md)

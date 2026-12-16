---
description: 載入 Dola 主調度，派發並續跑多代理工作流程到終態
---

完整讀取並遵守 `.agents/skills/dola/SKILL.md`，將 `/dola` 後的文字視為使用者需求。

使用 VS Code 目前可用的原生 agent 能力實際派發並等待 callback；若不可用，依 canonical skill 明示 inline fallback。不得只報告路由，必須續跑到 `done`、`ask-user` 或 `fail`。

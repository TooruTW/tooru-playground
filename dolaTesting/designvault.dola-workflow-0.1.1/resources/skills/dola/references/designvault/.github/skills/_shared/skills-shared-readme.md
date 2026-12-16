# Skills 共享资源

本目录包含跨 Skill 共用的范例与模板。

---

## 📁 目录结构

```
_shared/
├── examples/          # 通用范例（跨 Skill 参考）
│   └── common-report-structure.md
└── templates/         # 通用模板（可复用结构）
    └── audit-report.template.md
```

---

## 使用指引

### Examples（范例）

用于展示最佳实践、常见模式、参考案例。

**使用场景**：
- 新成员学习时参考
- 跨 Skill 的标准化示范
- 记录成功案例

### Templates（模板）

用于快速启动新的检查报告、文档。

** 使用方式**：
```bash
# 复制模板到你的工作目录
cp skills/_shared/templates/audit-report.template.md \
   ./my-audit-report.md
```

---

## Skill 特定资源

各 Skill 的专属 examples/templates 仍保留在其目录下：

| Skill                      | 特定资源位置                        |
| -------------------------- | ----------------------------------- |
| `a11y-website-audit`       | `skills/a11y-website-audit/examples/` |
| `code-review`              | `skills/code-review/templates/`     |
| `design-rules`             | `skills/design-rules/templates/`    |
| `design-system`            | `skills/design-system/templates/`   |
| `rwd-mobile-first-auditor` | `skills/rwd-mobile-first-auditor/templates/` |

---

## 新增共享资源

若发现多个 Skill 使用相同模式，欢迎提交至 `_shared/`：

1. 确认至少 3 个 Skill 需要此资源
2. 抽象化为通用版本（移除 Skill 特定细节）
3. 更新此 README
4. 在各 Skill 的文档中引用共享资源

---

**维护者**：@Anonymous  
**最后更新**：2026-04-09

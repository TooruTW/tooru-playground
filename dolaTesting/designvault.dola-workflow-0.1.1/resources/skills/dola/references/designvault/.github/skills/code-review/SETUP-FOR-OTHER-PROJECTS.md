# Code Review Skill 整合指南

> 📖 **通用安裝步驟**：先閱讀 [Skills 通用整合指南](../COMMON-SETUP-GUIDE.md)  
> 本文檔僅包含 `code-review` **特定配置**

**最後更新**：2026-06-23

---

## CI/CD 自動化配置

### 步驟 1：複製 Workflow 文件

```bash
cp skills/code-review/ci/code-review.yml .github/workflows/
cp skills/code-review/ci/runner.sh .github/scripts/
chmod +x .github/scripts/code-review-runner.sh
```

### 步驟 2：配置觸發條件

編輯 `.github/workflows/code-review.yml`：

```yaml
on:
  pull_request:
    types: [opened, synchronize]
  workflow_dispatch:
```

### 步驟 3：選擇報告輸出方式

**Option A：作為 PR 評論**

```yaml
- uses: actions/github-script@v6
  with:
    script: |
      const fs = require('fs');
      const report = fs.readFileSync('code-review-*.md', 'utf8');
      github.rest.issues.createComment({
        issue_number: context.issue.number,
        owner: context.repo.owner,
        repo: context.repo.repo,
        body: report
      });
```

**Option B：作為 Artifact 保存**

```yaml
- uses: actions/upload-artifact@v3
  with:
    name: code-review-report
    path: code-review-*.md
```

# 複製執行 script
cp path/to/DesignVault/skills/code-review/ci/runner.sh \
   .github/scripts/code-review-runner.sh
chmod +x .github/scripts/code-review-runner.sh
```

### 步驟 2：配置 Workflow 觸發條件

編輯 `.github/workflows/code-review.yml`，設定何時觸發：

```yaml
on:
  pull_request:
    types: [opened, synchronize] # PR 開啟或更新時
  workflow_dispatch: # 手動觸發
```

### 步驟 3：檢查 Git 設定

確保 workflow 能訪問 git 資訊：

```yaml
- uses: actions/checkout@v3
  with:
    fetch-depth: 0 # 完整 git 歷史
```

### 步驟 4：配置報告輸出

Workflow 會在專案根目錄產生 `code-review-{YYYY-MM-DD}.md`。

**選項A：存檔到 repo**

```yaml
- name: Commit report
  run: |
    git add code-review-*.md
    git commit -m "chore: add code-review report" || true
    git push
```

**選項B：作為 Artifact 保存**

```yaml
- uses: actions/upload-artifact@v3
  with:
    name: code-review-report
    path: code-review-*.md
```

**選項C：附加到 PR Comment**

```yaml
- uses: actions/github-script@v6
  with:
    script: |
      const fs = require('fs');
      const report = fs.readFileSync('code-review-*.md', 'utf8');
      github.rest.issues.createComment({
        issue_number: context.issue.number,
        owner: context.repo.owner,
        repo: context.repo.repo,
        body: report
      });
```

### 步驟 5：測試

建立一個測試 PR 或手動觸發 workflow：

```bash
gh workflow run code-review.yml
```

---

## 自訂 Review 規則

如果你想調整 review 的嚴格程度：

1. **修改**「問題與建議」的分類
   - 例：移除某些 🟢 改善建議
   - 或加強 🔴 嚴重問題 的檢查清單

2. **保存並測試**

---

## 常見問題

### Q1：Copilot 能自動抓 git diff 嗎？

**A：** 目前 Copilot Chat 無法直接執行 git 命令。建議手工複製 diff：

```bash
git diff origin/main...HEAD --stat -- ':!*.md'
```

然後貼到 Chat 中。

### Q2：CI/CD 速度會很慢嗎？

**A：** 不會。Skill 只分析代碼，無需構建或測試，通常 < 1 分鐘。

### Q3：能在私有 repo 中使用嗎？

**A：** 可以。沒有網路依賴，純本地執行。

### Q4：報告存放多久？

**A：**

- **Artifact 模式**：GitHub 預設保留 90 天
- **Commit 模式**：永久保留在 repo 歷史中
- **PR Comment 模式**：與 PR 同壽命

---

## 獲得更新

如果 DesignVault 發布了新版本（見 `.meta.yaml` 中的 version），可重新複製最新檔案：

```bash
# 檢查版本
cat path/to/DesignVault/skills/code-review/.meta.yaml | grep version

# 若有更新，重新複製
cp path/to/DesignVault/skills/code-review/ci/*.* .github/scripts/
```

---

## 需要協助？

- 查看 DesignVault 的 [`skills/code-review/examples/`](examples/) 中的範例報告
- 閱讀相關 Skill 文檔：[`skills/code-review/README.md`](../../README.md)
- 提交 Issue：DesignVault GitHub repo

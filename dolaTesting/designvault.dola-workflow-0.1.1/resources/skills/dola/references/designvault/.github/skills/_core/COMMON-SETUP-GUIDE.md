# Skills 通用整合指南

**Version:** 1.0  
**Last Updated:** 2026-06-23  
**適用於**：DesignVault 所有 Skills（a11y、code-review、defensive-design 等）

---

## 概覽

DesignVault Skills 是一組可複用的檢查與審查工具，可整合至任何專案。每個 Skill 都支援：

- ✅ **GitHub Copilot Chat** — 對話式互動
- ✅ **Claude Code** — 結構化工作流程
- ✅ **CI/CD Pipeline** — 自動化檢查（部分 Skill）

---

## 🚀 通用安裝方式

### 方式 1：完整複製（推薦給需要自訂的團隊）

```bash
# 在你的專案根目錄下
mkdir -p skills
cp -r /path/to/DesignVault/skills/<skill-name> ./skills/

# 如果該 Skill 有依賴，安裝它們
cd skills/<skill-name>
npm install  # 或 pip install -r requirements.txt
```

**優點**：完全控制、可自訂  
**適用**：長期使用、需要調整規則的團隊

---

### 方式 2：符號連結（推薦給多專案共用）

```bash
# 在你的專案根目錄下
mkdir -p skills
ln -s /path/to/DesignVault/skills/<skill-name> ./skills/
```

**優點**：單一來源、自動更新  
**適用**：同團隊多專案、不需自訂規則

---

### 方式 3：Git Submodule（推薦給開源協作）

```bash
git submodule add https://github.com/your-org/DesignVault.git vendor/DesignVault
ln -s vendor/DesignVault/skills/<skill-name> ./skills/
```

**優點**：版本鎖定、可追蹤更新  
**適用**：需要追蹤上游更新的專案

---

## 🔧 Copilot Chat 整合

### 步驟 1：創建 Prompts 目錄

```bash
mkdir -p .github/prompts
```

### 步驟 2：複製 Skill 文件

**Option A: 直接參考（推薦）**

編輯 `.vscode/settings.json`：

```json
{
  "github.copilot.chat.codeGeneration.instructions": [
    {
      "file": "skills/<skill-name>/SKILL.md"
    }
  ]
}
```

**Option B: 複製到 prompts（若需自訂）**

```bash
cp skills/<skill-name>/SKILL.md .github/prompts/<skill-name>.prompt.md
```

然後配置：

```json
{
  "github.copilot.chat.codeGeneration.instructions": [
    {
      "file": ".github/prompts/<skill-name>.prompt.md"
    }
  ]
}
```

### 步驟 3：重啟 VS Code

關閉並重新打開編輯器，讓 Copilot 重新載入配置。

### 步驟 4：測試

在 Copilot Chat 中輸入：

```
使用 /<skill-name> 檢查我的程式碼
```

---

## 🤖 Claude Code 整合

### 步驟 1：確保 Skills 可讀取

Claude Code 會自動掃描工作區的 `skills/` 目錄。

### 步驟 2：使用 Slash Command

在 Claude Code 介面輸入：

```
/<skill-name>
```

例如：
- `/a11y` — 無障礙檢查
- `/code-review` — 程式碼審查
- `/defensive-design` — UI 韌性審查

---

## 🔄 CI/CD 整合（支援 Skill 列表）

以下 Skills 支援 CI/CD 自動化：

| Skill                  | CI Support | 配置文件位置                         |
| ---------------------- | ---------- | ------------------------------------ |
| `code-review`          | ✅         | `skills/code-review/ci/`             |
| `a11y-website-audit`   | ✅         | `skills/a11y-website-audit/bin/`     |
| `rwd-mobile-first-auditor` | ⚠️ 計劃中 | -                                    |

### GitHub Actions 範例

```yaml
# .github/workflows/code-review.yml
name: Code Review

on: [pull_request]

jobs:
  review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Run Code Review
        run: |
          npm install
          npm run code-review
```

詳細配置見各 Skill 的 `ci/` 目錄。

---

## 📦 Skill 特定配置

每個 Skill 可能有獨特的配置需求（規則檔、Token、API Key 等）。

**請參考各 Skill 的 `SKILL.md` 文件：**

- 📖 [a11y](./a11y/SKILL.md) — 無障礙檢查配置
- 📖 [a11y-website-audit](./a11y-website-audit/SKILL.md) — 網站審計設定
- 📖 [code-review](./code-review/SKILL.md) — 程式碼審查規則
- 📖 [defensive-design](./defensive-design/SKILL.md) — UI 韌性檢查清單
- 📖 [design-rules](./design-rules/SKILL.md) — 設計系統規則
- 📖 [rwd-mobile-first-auditor](./rwd-mobile-first-auditor/SKILL.md) — RWD 審查
- 📖 [page-generator](./page-generator/SKILL.md) — 切版頁面產生器

---

## 🔐 機密資料管理（若 Skill 需要 API Key）

部分 Skill 需要外部服務（如 AI 模型、API）：

### 開發環境

創建 `.env` 檔案（**不要提交到 Git**）：

```env
# .env
OPENAI_API_KEY=sk-...
GITHUB_TOKEN=ghp_...
```

### CI/CD 環境

在 GitHub Settings → Secrets 新增：

```
OPENAI_API_KEY
GITHUB_TOKEN
```

在 workflow 中使用：

```yaml
env:
  OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
```

---

## 📚 相關資源

- 📘 [.github/AI-RULES.md](../../.github/AI-RULES.md) — 共用 AI 決策規則
- 📚 [OpenSpec README](../../openspec/README.md) — Spec-Driven 工作流程
- 🎨 [README.md](../../README.md) — DesignVault 專案概覽
- 🛠️ [.github/copilot-instructions.md](../README.md) — Copilot 專案規則

---

## 🆘 故障排除

### Copilot 沒有載入 Skill

**解法**：

1. 確認 `.vscode/settings.json` 路徑正確
2. 重啟 VS Code
3. 檢查 Copilot 日誌：`CMD+Shift+P` → "Developer: Show Logs" → "GitHub Copilot"

### Claude Code 找不到 Skill

**解法**：

1. 確認 `skills/` 目錄在工作區根目錄
2. 確認 `SKILL.md` 檔案存在
3. 重新載入工作區

### CI/CD 執行失敗

**解法**：

1. 檢查 GitHub Secrets 是否正確設定
2. 確認 Node.js/Python 版本符合需求
3. 查看各 Skill 的 `ci/README.md` 獲取詳細配置

---

## 版本歷史

| Version | Date       | Changes                                    |
| ------- | ---------- | ------------------------------------------ |
| 1.0     | 2026-04-09 | 初版發布：整合通用安裝步驟與 Skill 索引 |

---

## 貢獻與回饋

發現問題或有改進建議？

- 提交 [GitHub Issue](https://github.com/your-org/DesignVault/issues)
- 直接聯繫 @Anonymous

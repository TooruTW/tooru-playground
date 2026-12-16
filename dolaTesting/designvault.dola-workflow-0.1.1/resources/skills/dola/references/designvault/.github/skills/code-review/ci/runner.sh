#!/bin/bash

# Code Review Runner Script
# 用於在 CI/CD 環境或本地執行 code review 邏輯

set -e

# 顏色定義
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 函數：打印帶顏色的消息
log_info() {
  echo -e "${BLUE}ℹ️  $1${NC}"
}

log_success() {
  echo -e "${GREEN}✓ $1${NC}"
}

log_warning() {
  echo -e "${YELLOW}⚠️  $1${NC}"
}

log_error() {
  echo -e "${RED}✗ $1${NC}"
}

# 檢查 git 是否可用
if ! command -v git &> /dev/null; then
  log_error "git 未安裝"
  exit 1
fi

# 取得當前分支名
BRANCH=$(git branch --show-current 2>/dev/null || echo "HEAD")
log_info "分支：$BRANCH"

# 取得日期
TODAY=$(date +%Y-%m-%d)
log_info "日期：$TODAY"

# 取得 git diff（排除 .md 檔）
log_info "取得代碼差異..."
if git diff --quiet; then
  DIFF=$(git diff origin/main...HEAD --stat -- ':!*.md' 2>/dev/null || git diff HEAD~1 --stat -- ':!*.md' 2>/dev/null || echo "no changes")
else
  DIFF=$(git diff HEAD -- ':!*.md')
fi

# 統計改動
FILE_COUNT=$(git diff --name-only -- ':!*.md' | wc -l)
ADDED_LINES=$(git diff --numstat -- ':!*.md' | awk '{s+=$1} END {print s}')
DELETED_LINES=$(git diff --numstat -- ':!*.md' | awk '{s+=$2} END {print s}')

log_success "檢測到 $FILE_COUNT 個檔案改動"
log_info "新增行數：${ADDED_LINES:-0}，刪除行數：${DELETED_LINES:-0}"

# 產出報告檔案名
REPORT_FILE="code-review-${TODAY}.md"
log_info "生成報告：$REPORT_FILE"

# 檢查 markdown 檔案是否被排除
MD_FILES=$(git diff --name-only | grep -c '\.md$' || true)
if [ "$MD_FILES" -gt 0 ]; then
  log_warning "$MD_FILES 個 .md 檔案在分析中被忽略"
fi

# 輸出：返回 diff 和檔案名給調用者
echo "BRANCH=$BRANCH"
echo "TODAY=$TODAY"
echo "REPORT_FILE=$REPORT_FILE"
echo "FILE_COUNT=$FILE_COUNT"
echo "ADDED_LINES=${ADDED_LINES:-0}"
echo "DELETED_LINES=${DELETED_LINES:-0}"

log_success "Code review runner 執行完成"
exit 0

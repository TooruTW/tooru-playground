#!/usr/bin/env bash
# Mac 專用引導腳本：從一台乾淨的 Mac 到 figma-console MCP 設定齊全。
#
# 依序確保 Homebrew → Node.js → Figma 桌面版都存在，缺哪個裝哪個，最後
# 接上既有的 setup-figma-console-mcp.js 完成 MCP 設定與 Desktop Bridge
# plugin 解壓。全程只在你自己的終端機執行時才會動作，不會被靜默呼叫。
#
# 做不到、Figma 沒有 CLI/API 能繞過的事，仍要人工：
# - 第一次登入 Figma 桌面版帳號
# - Plugins → Development → Import plugin from manifest…
# - 每個 Figma session 手動執行一次剛匯入的 plugin，直到面板顯示 Connected
#   （這一步是 Figma 桌面版原生選單，不是網頁，OpenCLI 的瀏覽器自動化
#   碰不到，也沒有其他 CLI/API 能操作）

set -euo pipefail

if [[ "$(uname -s)" != "Darwin" ]]; then
  echo "此腳本只支援 macOS；其他平台請直接執行 setup-figma-console-mcp.js。" >&2
  exit 1
fi

TOKEN="${1:-${FIGMA_ACCESS_TOKEN:-}}"
if [[ -z "$TOKEN" ]]; then
  echo "未提供 Figma token，這次只會裝好 Homebrew／Node.js／Figma 桌面版，不會設定 MCP。"
  echo "拿到 token 後可重跑：$0 <FIGMA_PERSONAL_ACCESS_TOKEN>"
  echo "（或設成環境變數 FIGMA_ACCESS_TOKEN，避免 token 明文留在 shell history 裡）"
fi
# 去掉前後空白/換行：從 Figma 網頁複製 token 常見帶尾隨換行，寫進
# setup-figma-console-mcp.js 產出的 config.toml 若不清乾淨會是無效 TOML。
TOKEN="$(printf '%s' "$TOKEN" | tr -d '[:space:]')"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "== 檢查 Homebrew =="
if ! command -v brew >/dev/null 2>&1; then
  # 這是 Homebrew 官方文件本身教的安裝法（brew.sh），會跑一段從
  # GitHub HEAD 即時抓下來、未經 pin commit／checksum 的安裝腳本，且需要
  # sudo 才能建立 /opt/homebrew 或 /usr/local 底下的目錄——不是本腳本另外
  # 加的風險，是使用官方安裝方式本身就有的信任面，明講出來讓使用者（或
  # 代替使用者執行的 AI）在真的下手前知道這一步會發生什麼。
  echo "未偵測到 Homebrew，開始安裝（會提示輸入你的 macOS 密碼，跑的是 Homebrew 官方安裝腳本）..."
  /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
  # Apple Silicon 上 brew 裝在 /opt/homebrew，Intel 上是 /usr/local——裝完
  # 當次 shell 的 PATH 都還沒吃到，不手動 eval 的話下面的 brew 指令會
  # 立刻找不到指令。只處理其中一個路徑（過去只顧到 Apple Silicon）會讓
  # Intel Mac 在這裡直接斷掉。
  if [[ -x /opt/homebrew/bin/brew ]]; then
    eval "$(/opt/homebrew/bin/brew shellenv)"
  elif [[ -x /usr/local/bin/brew ]]; then
    eval "$(/usr/local/bin/brew shellenv)"
  fi
else
  echo "✓ Homebrew 已安裝"
fi

echo "== 檢查 Node.js =="
if ! command -v node >/dev/null 2>&1; then
  echo "未偵測到 Node.js，執行 brew install node..."
  brew install node
else
  echo "✓ Node.js 已安裝：$(node --version)"
fi

echo "== 檢查 Figma 桌面版 =="
if [[ ! -d "/Applications/Figma.app" ]]; then
  echo "未偵測到 Figma 桌面版，執行 brew install --cask figma..."
  brew install --cask figma
else
  echo "✓ Figma 桌面版已安裝"
fi

if [[ -n "$TOKEN" ]]; then
  echo "== 設定 figma-console MCP（Claude Code／Claude Desktop／Codex，偵測到哪個裝哪個）=="
  node "$SCRIPT_DIR/setup-figma-console-mcp.js" "$TOKEN"
fi

cat <<'EOF'

剩餘手動步驟（Figma 桌面版沒有 CLI/API 能做這些）：
  1. 開啟 Figma 桌面版，第一次要手動登入你的帳號
  2. Plugins → Development → Import plugin from manifest…
     → 選 ~/.figma-console-mcp/plugin/manifest.json
  3. 執行剛匯入的 plugin，每個 Figma session 都要重跑一次，直到面板顯示「Connected」
EOF

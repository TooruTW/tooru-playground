<#
Windows 專用引導腳本：從一台乾淨的 Windows 到 figma-console MCP 設定齊全。

依序確保 winget → Node.js → Figma 桌面版都存在，缺哪個裝哪個，最後接上
既有的 setup-figma-console-mcp.js 完成 MCP 設定與 Desktop Bridge plugin
解壓。跟 Mac 版 bootstrap-mac.sh 是同一套引導邏輯，只是套件管理工具與
偵測路徑換成 Windows 對應的版本。

做不到、Figma 沒有 CLI/API 能繞過的事，仍要人工：
- 第一次登入 Figma 桌面版帳號
- Plugins -> Development -> Import plugin from manifest...
- 每個 Figma session 手動執行一次剛匯入的 plugin，直到面板顯示 Connected
  （這一步是 Figma 桌面版原生選單，不是網頁，OpenCLI 的瀏覽器自動化
  碰不到，也沒有其他 CLI/API 能操作）

用法: powershell -File bootstrap-windows.ps1 <FIGMA_PERSONAL_ACCESS_TOKEN>
#>

param(
    [Parameter(Position = 0)]
    [string]$Token
)

$ErrorActionPreference = 'Stop'

if ($env:OS -ne 'Windows_NT') {
    Write-Error "此腳本只支援 Windows；其他平台請跑 bootstrap-mac.sh 或直接執行 setup-figma-console-mcp.js。"
}

if (-not $Token) {
    Write-Host "未提供 Figma token，這次只會裝好 Node.js／Figma 桌面版，不會設定 MCP。"
    Write-Host "拿到 token 後可重跑：powershell -File $($MyInvocation.MyCommand.Path) <FIGMA_PERSONAL_ACCESS_TOKEN>"
    Write-Host "（或設成環境變數 `$env:FIGMA_ACCESS_TOKEN，避免 token 明文留在終端機歷史紀錄裡）"
}

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "== 檢查 winget =="
if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
    # winget（App Installer）在 Windows 10 1809+／Windows 11 是內建的；只有
    # 極舊版系統或被移除過才會缺，那種情況沒辦法用腳本補（winget 自己也要
    # 從 Microsoft Store 裝）。Write-Error 在上面 $ErrorActionPreference =
    # 'Stop' 下本身就是 terminating error，這裡不需要、也不該再補一個
    # exit（那會是永遠執行不到的死碼）。
    Write-Error "找不到 winget（App Installer）。請先到 Microsoft Store 安裝「App Installer」，安裝完重開終端機再重跑此腳本。"
}
Write-Host "✓ winget 已就緒"

# $ErrorActionPreference = 'Stop' only turns PowerShell terminating errors
# into a stop — it does NOT inspect a native exe's exit code. `winget` can
# fail (network error, package removed, user cancels a UAC prompt) and still
# return control to the script, which would otherwise sail on and print the
# "remaining manual steps" success message over a failed install.
function Invoke-Winget([string[]]$WingetArgs) {
    winget @WingetArgs
    if ($LASTEXITCODE -ne 0) {
        Write-Error "winget 執行失敗（exit code $LASTEXITCODE）：winget $($WingetArgs -join ' ')"
    }
}

# winget 裝完會更新機器/使用者層級的 PATH，但當前這個 PowerShell 行程的
# 環境變數不會自動重讀。這是 macOS 版 `eval "$(brew shellenv)"` 的對應
# 動作：直接從 .NET 的權威來源（跟 winget 寫入的是同一份登錄機碼）重組
# 當前 session 的 PATH，讓新裝好的指令立刻可用，不必逼使用者關掉終端機
# 重開一次再重跑整支腳本。
function Sync-EnvPath {
    $machine = [Environment]::GetEnvironmentVariable('Path', 'Machine')
    $user = [Environment]::GetEnvironmentVariable('Path', 'User')
    $env:Path = @($machine, $user) -join ';'
}

Write-Host "== 檢查 Node.js =="
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    # OpenJS.NodeJS（非 .LTS）是 winget 裡對應「目前最新版」的套件 ID；
    # Mac 那邊的 `brew install node` 本來就是裝最新版，這裡跟著一致，
    # 不特地釘在 LTS 軌道上。
    Write-Host "未偵測到 Node.js，執行 winget install OpenJS.NodeJS..."
    Invoke-Winget @('install', '--id', 'OpenJS.NodeJS', '-e', '--accept-package-agreements', '--accept-source-agreements')
    Sync-EnvPath
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
        Write-Host "Node.js 已安裝，但目前這個視窗還讀不到新的 PATH——請關閉這個終端機、開一個新的，再重跑這支腳本一次即可繼續（Figma 桌面版偵測與 MCP 設定這次還沒做）。"
        exit 0
    }
} else {
    Write-Host "✓ Node.js 已安裝：$(node --version)"
}

Write-Host "== 檢查 Figma 桌面版 =="
function Test-FigmaInstalled {
    $flatCandidates = @(
        "$env:LOCALAPPDATA\Figma\Figma.exe",
        "$env:ProgramFiles\Figma\Figma.exe",
        "${env:ProgramFiles(x86)}\Figma\Figma.exe"
    )
    foreach ($path in $flatCandidates) {
        if ($path -and (Test-Path $path)) { return $true }
    }
    # winget 的 machine-scope 安裝會落在 ...\Figma\app-<version>\Figma.exe
    # 這種帶版本號的子資料夾，不是直接落在 ...\Figma\Figma.exe，扁平路徑
    # 檢查會把已經裝好的 Figma 誤判成沒裝、再跑一次多餘的安裝。
    foreach ($root in @("$env:ProgramFiles\Figma", "${env:ProgramFiles(x86)}\Figma")) {
        if ($root -and (Test-Path $root)) {
            $found = Get-ChildItem -Path $root -Filter 'Figma.exe' -Recurse -Depth 2 -ErrorAction SilentlyContinue
            if ($found) { return $true }
        }
    }
    return $false
}
if (-not (Test-FigmaInstalled)) {
    Write-Host "未偵測到 Figma 桌面版，執行 winget install Figma.Figma..."
    Invoke-Winget @('install', '--id', 'Figma.Figma', '-e', '--accept-package-agreements', '--accept-source-agreements')
} else {
    Write-Host "✓ Figma 桌面版已安裝"
}

if ($Token) {
    Write-Host "== 設定 figma-console MCP（Claude Code／Claude Desktop／Codex，偵測到哪個裝哪個）=="
    node "$ScriptDir\setup-figma-console-mcp.js" $Token
}

Write-Host @'

剩餘手動步驟（Figma 桌面版沒有 CLI/API 能做這些）：
  1. 開啟 Figma 桌面版，第一次要手動登入你的帳號
  2. Plugins -> Development -> Import plugin from manifest...
     -> 選 %USERPROFILE%\.figma-console-mcp\plugin\manifest.json
  3. 執行剛匯入的 plugin，每個 Figma session 都要重跑一次，直到面板顯示「Connected」
'@

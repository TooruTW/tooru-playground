# accountHelper

目前版本：**1.1.0**

把測試帳密存進 Windows 認證管理員，並自動填入 Orca 瀏覽器的登入頁。AI 助理只需要知道帳號別名，不會接觸密碼。

## 適用範圍

| 項目 | 目前支援 |
|---|---|
| 作業系統 | Windows x64 |
| 瀏覽器 | Orca 內建瀏覽器（僅 `login` 需要） |
| 登入頁 | 各有一個名為「帳號」和「密碼」的文字欄位，結尾可帶必填星號，例如「帳號 *」 |

驗證碼、MFA 和送出登入由使用者自己完成。

## 功能

| 指令 | 說明 |
|---|---|
| `accountHelper setup` | 依提示輸入別名、帳號和密碼，新增或更新認證 |
| `accountHelper setup <別名>` | 同上，直接指定別名 |
| `accountHelper list` | 列出已儲存的別名，只包含 accountHelper 建立的認證 |
| `accountHelper show <別名>` | 顯示別名、帳號、建立時間和最後更新時間，不顯示密碼 |
| `accountHelper delete <別名>` | 確認後刪除認證 |
| `accountHelper login` | 依提示輸入登入網址和別名，填入帳密 |
| `accountHelper login <別名> --url <網址>` | 依網址尋找已開啟的分頁並填入帳密 |
| `accountHelper login <別名> --page <分頁ID>` | 詢問登入網址後，填入指定的 Orca 分頁 |
| `accountHelper --help` | 顯示說明 |

別名建議用「專案編號_帳號身分」，例如 `pj0000000_admin`、`pj1111111_client`。

## 快速開始

1. 執行 `accountHelper setup`，儲存一組測試帳號。
2. 在 Orca 開啟專案的登入頁。
3. 執行 `accountHelper login`，輸入登入頁的完整網址和別名。
4. 回到分頁輸入驗證碼，再按登入。

`login` 不會記住網址和別名的配對，每次都要指定。

## 發布

需要 .NET 10 SDK。在本目錄執行：

```powershell
dotnet publish -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:DebugType=none
```

產出的 `bin/Release/net10.0/win-x64/publish/accountHelper.exe` 是內含 .NET Runtime 的單一執行檔。

Claude 和 Codex 的全域 `orca-login` skill 使用各自資料夾裡的 `accountHelper.exe`。重新發布後，要再複製過去才會生效：

```powershell
$exe = 'bin/Release/net10.0/win-x64/publish/accountHelper.exe'
Copy-Item $exe "$HOME/.claude/skills/orca-login/"
Copy-Item $exe "$HOME/.agents/skills/orca-login/"
```

## 程式結構

| 檔案 | 內容 |
|---|---|
| `Program.cs` | 檢查作業系統、分派指令 |
| `SetupCommand.cs`、`ListCommand.cs`、`ShowCommand.cs`、`DeleteCommand.cs`、`HelpCommand.cs` | 各指令的實作 |
| `OrcaLogin.cs` | 尋找 Orca 分頁、辨識欄位並填表 |
| `CredentialManager.cs` | 讀寫 Windows 認證管理員 |

## 未來方向

以下尚未實作：

- 支援 Orca 以外的瀏覽器

## 版本紀錄

版本號以 `accountHelper.csproj` 的 `<Version>` 為準。更新版本時，請一併修改本文件開頭的版本號和下方紀錄。

### 1.1.0（2026-12-17）

- 新增 `list`，列出已儲存的別名

### 1.0.0（2026-12-16）

- 新增、更新、查詢和刪除 Windows 認證
- 在 Orca 登入頁填入帳密
- 登入欄位標籤可帶結尾的必填星號

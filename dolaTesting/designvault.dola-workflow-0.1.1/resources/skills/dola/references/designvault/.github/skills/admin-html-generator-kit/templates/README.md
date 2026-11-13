# Admin HTML Templates

本資料夾保留給未來的「標案後台公版範例頁 (Templates)」擴充使用。
由於標案後台常常需要重複產生特定情境的頁面，未來可以將標準化的高頻頁型放置於 `pages/` 中。

## 預期擴充頁型 (Future Roadmap)

- `pages/list-view.html`：標準資料列表頁（包含進階查詢列、資料表、分頁、大量操作 toolbar）。
- `pages/form-edit.html`：編輯內頁（包含分頁頁籤、必填欄位卡片、sticky 儲存按鈕列）。
- `pages/settings.html`：參數設定頁（包含左側錨點選單、多區塊設定卡片）。
- `pages/dashboard.html`：儀表板首頁（包含數據統計圖表區塊、近期操作動態）。

## 運作機制

當此目錄內放入實體 `.html` 範例頁後，`demo-html-generator` 可在產生新頁面時，將其作為結構參考基準（Canonical templates），進一步減少 AI 生成骨架時的幻覺與誤差。

目前 `admin-html-generator-kit` 的 `generated/admin-html-generation-spec.md` 已經規範了頁面佈局 (Shell) 與元件映射 (Component Map)，未來此處的範例將作為實際的程式碼展示 (Code Examples)。

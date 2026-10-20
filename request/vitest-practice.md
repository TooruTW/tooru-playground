# Vitest 練習需求

以下 10 題由淺到深。第 1、2 題練純函式，第 3～10 題練 Vue 3 元件。每題先寫 Vitest 測試，再實作功能；測試應驗證畫面、使用者互動或元件發出的事件。

| # | 需求 | 至少要測的情況 |
|---|---|---|
| 1 | `add(a, b)` 回傳兩個數字的和。 | 正數、負數、零。 |
| 2 | `getGrade(score)` 只接受 0–100 的數字整數；0–59 回傳 `F`、60–79 回傳 `C`、80–100 回傳 `A`。其他輸入一律拋錯，錯誤類型與訊息不限定。 | 0、59／60、79／80、100；-1、101、小數、數字字串、`NaN`。 |
| 3 | `GreetingCard.vue` 接收字串 `name` prop，預設為 `訪客`，畫面顯示 `你好，{name}`。 | 未傳 `name`、傳入 `小明`、更新 `name` prop 後畫面跟著改變。 |
| 4 | `CounterButton.vue` 初始顯示數字 `0`；每按一次按鈕，畫面上的數字加 `1`。 | 初始值、按一次、連按兩次。 |
| 5 | `ExpandPanel.vue` 接收 `title` prop 並顯示標題；預設不渲染預設 slot 的內容；按按鈕可切換展開與收合。 | 標題、初始內容不存在、展開後顯示 slot 內容、再次點擊後內容不存在。 |
| 6 | `TodoForm.vue` 有文字輸入框和提交按鈕；提交時去除頭尾空白。非空文字發出 `add` 事件，參數為處理後的文字，並清空輸入框；空白文字不發出事件，顯示 `請輸入待辦事項`。 | 有效輸入、頭尾空白、全空白輸入、成功後清空。 |
| 7 | `TodoList.vue` 接收 `items` prop，項目格式為 `{ id, text }`。空陣列顯示 `目前沒有待辦事項`；有項目時顯示各項文字與刪除按鈕。點擊刪除按鈕發出 `remove` 事件，參數為該項 `id`，不自行修改 `items`。 | 空清單、多筆項目、刪除事件的 `id`、原始 `items` 不變。 |
| 8 | `TodoPage.vue` 組合 `TodoForm` 與 `TodoList`，初始清單為空；新增後項目出現在清單，刪除其中一筆時其他項目仍保留。 | 初始空狀態、新增兩筆、刪除其中一筆後另一筆仍在、刪除最後一筆後恢復空狀態。 |
| 9 | `UserCard.vue` 接收 `userId` prop 與非同步函式 `loadUser(id)` prop；掛載時呼叫 `loadUser(userId)`。等待期間顯示 `載入中`；成功時顯示回傳物件的 `name`；失敗時顯示 `載入失敗`。 | 呼叫參數、等待狀態、成功結果、失敗狀態。 |
| 10 | `DebouncedSearch.vue` 有文字輸入框；最後一次輸入後滿 300 毫秒，若去除頭尾空白後非空，發出 `search` 事件，參數為處理後的文字。期間再輸入會重新計時；空白輸入不發出事件。 | 299 毫秒不發出、300 毫秒發出、連續輸入只發出最後內容、空白輸入。 |

第 3～8 題練習 props、slot、輸入與點擊、事件，以及父子元件整合；第 9 題練習非同步狀態與 mock；第 10 題練習假計時器。

## 參考資料

- [Vitest 寫測試指南](https://vitest.dev/guide/learn/writing-tests)
- [Vue Test Utils 入門](https://test-utils.vuejs.org/guide/)
- [Vue Test Utils 表單測試](https://test-utils.vuejs.org/guide/essentials/forms)
- [Vue Test Utils 非同步測試](https://test-utils.vuejs.org/guide/advanced/async-suspense)
- [假計時器](https://vitest.dev/guide/mocking/timers)

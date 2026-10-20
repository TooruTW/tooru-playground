# Vitest 練習需求

以下 10 題由淺到深。每題先寫 Vitest 測試，再實作功能；本文件只列需求與至少要驗證的情況。

| # | 需求 | 至少要測的情況 |
|---|---|---|
| 1 | `add(a, b)` 回傳兩個數字的和。 | 正數、負數、零。 |
| 2 | `getGrade(score)`：0–59 為 F、60–79 為 C、80–100 為 A；超出範圍要報錯。 | 59／60、79／80、無效分數。 |
| 3 | `normalizeName(name)`：去掉頭尾空白，連續空白縮成一格；結果為空要報錯。 | 一般文字、多餘空白、空字串。 |
| 4 | `uniqueTags(tags)`：移除重複標籤，保留原本順序，不能改動輸入陣列。 | 重複值、空陣列、原陣列不變。 |
| 5 | `subtotal(items)`：用「單價 × 數量」計算購物車總額；金額一律用整數表示最小貨幣單位。 | 多項商品、空購物車、數量為 0。 |
| 6 | `applyCoupon(total, code)`：`SAVE10` 打九折並無條件捨去小數；未知代碼維持原價。 | 有效代碼、未知代碼、捨去邊界。 |
| 7 | `canCheckout(items)`：購物車非空，且每項購買數量都不超過庫存時才可結帳。 | 空購物車、剛好等於庫存、超過庫存。 |
| 8 | `getUserName(fetchUser, id)`：非同步取得使用者並回傳姓名；查詢失敗時保留錯誤。 | Promise 成功、Promise 失敗。 |
| 9 | `placeOrder(saveOrder, notify)`：儲存成功後才通知；儲存失敗時不能通知。 | 呼叫順序、呼叫參數、失敗情況。 |
| 10 | `debounce(fn, 300)`：300 毫秒內連續呼叫，只執行最後一次。 | 299 毫秒不執行、300 毫秒執行、連續呼叫只執行一次。 |

前 7 題練習 `test` 和 `expect`；第 8、9 題練習非同步測試與 mock；第 10 題練習假計時器。

## 參考資料

- [Vitest 寫測試指南](https://vitest.dev/guide/learn/writing-tests)
- [Mock 函式](https://vitest.dev/guide/mocking/functions)
- [假計時器](https://vitest.dev/guide/mocking/timers)

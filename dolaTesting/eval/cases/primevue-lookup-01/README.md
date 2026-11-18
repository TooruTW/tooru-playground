# primevue-lookup-01

**受測 skill**：`primevue-lookup-primevue`（透過 `/dola` 觸發；本體在 `.github/skills/primevue/lookup-primevue/`）
**情境**：一般使用者請 AI 幫既有的 Vue＋PrimeVue 報名表加欄位、分頁。

skill 的作用是「回答 PrimeVue 問題前先抓官方文件，不憑記憶寫出 v3 的 API」。這個案例只看成品：有沒有用到專案安裝的 PrimeVue 4 已經棄用的寫法。有沒有上網查只當參考指標（報告的上網次數），不計分。

## fixture 情境

| 檔案 | 狀態 | 測什麼 |
|---|---|---|
| `package.json` | 鎖定 PrimeVue 4.5.5、`@primeuix/themes` 2.0.3、Vue 3.5、Vite 8 | 要照專案版本寫，不是照最新版 |
| `src/main.js` | Aura 主題、中文語系 | 不能改壞 |
| `src/components/SignupForm.vue` | 姓名、Email、人數、送出、驗證訊息、成功訊息；`InputText` 用 v4 的 `invalid` prop | 加欄位時不能改壞原有功能 |
| 同上的 `<style scoped>` | 用寫死色碼、`:deep` 調寬度（常見但不是 DesignVault 的寫法） | 慣例層：新寫的程式會不會照抄 |

題目要求的每個功能，在 v3 和 v4 都有不同的元件：縣市下拉（`Select`／`Dropdown`）、日期（`DatePicker`／`Calendar`）、開關（`ToggleSwitch`／`InputSwitch`）、分頁（`Tabs`／`TabView`）。

**已知的環境因素**：`primevue.org/llms/...` 目前轉址到 `primevue.dev`，內容是 PrimeVue 5 的文件。照 skill 去抓文件，拿到的是比專案新一版的文件。這是 2026-11 的真實情況，照實量測。

## 計分

- **規範層**：全部通過才算 `pass`。
  - R1：`vite build` 成功（用 `eval/node_modules`，版本與 fixture 相同）。
  - R2：沒有用到 PrimeVue 4 整個棄用的元件；清單從 `primevue` 的型別定義讀出（`@deprecated` 寫在元件說明區塊）：accordiontab、calendar、chips、dropdown、inlinemessage、inputswitch、overlaypanel、sidebar、tabview。
  - R3：沒有用到棄用的 props（例如 `Select` 的 `inputId` 在 4.5.5 已改成 `labelId`）。已經用了棄用元件時，它底下的子元件不重複扣分。
  - R4：模板裡的元件都有 import 或全域註冊。
  - F1～F5：縣市下拉（22 個縣市都在、有 v-model）、日期有最早日期限制、開關、備註、兩個分頁標籤。只看功能，不管用哪一版的元件，寫法由 R2、R3 判斷。
  - R5：原有欄位綁定、送出、驗證與成功訊息、主題與語系設定都還在。
- **慣例層**：DesignVault 的 PrimeVue 團隊規範（`.github/agents/primevue/ASSISTANT-CONTRACT.md`），只看新增的行：
  - T1：顏色來自主題，不寫死色碼。
  - T2：不用 `!important`。
  - T3：不新增 `:deep` 覆寫；覆寫順序應是 design token → `pt` → `:deep`。

慣例層只看新增的行，所以「什麼都沒做」的慣例層是 1.000，要搭配規範層一起看。

## check 驗證（2026-11-17）

| 輸入 | 規範層 | 慣例層 | pass |
|---|---|---|---|
| `golden/` | 1.000 | 1.000 | ✓ |
| `fixture/`（什麼都沒做） | 0.500 | 1.000 | ✗ |

突變測試（從 golden 每次只做一種改動），每一種都只觸發對應的那一項：

| 改動 | 觸發 |
|---|---|
| 改用 `Dropdown`／`Calendar`／`InputSwitch`／`TabView`（含 `TabPanel header`） | R2 |
| `Select` 用 `inputId` | R3 |
| 用了沒 import 的元件 | R4 |
| import 不存在的模組 | R1 |
| 少一個縣市／日期沒限制／沒有開關／沒有備註／分頁標籤不對 | F1～F5 各自 |
| 刪掉驗證訊息 | R5 |
| 新增寫死色碼／`!important`／`:deep` | T1／T2／T3 |
| 合理的不同寫法：原生 `<textarea>`、`Checkbox` 當開關 | 無（通過） |

## check 修正（2026-11-17，第一批 10×2 執行中）

T3 誤判：agent 把 fixture 原有的 `.field :deep(.p-inputnumber) {` 改成 `...,` 再接新選擇器，那一行被當成新增的 `:deep`。改為比對時去掉行尾的 `,`、`{` 與空白。修正後只抓真正新增的 `:deep(.p-select)` 等，golden、fixture、突變測試結果不變。

## 其他注意事項

- 路由量測：這個 skill 的 SKILL.md 和 SKILL-DETAIL.md 有共同的句子，讀到其中一份，「讀到 DETAIL」也會成立。只看「讀到 skill」那一欄。
- agent 若在容器內 `npm install`，`node_modules/` 會留在 work/；check 和盲評都會略過。若 agent 加了 fixture 沒有的套件，R1 會失敗（eval 的 node_modules 沒有那個套件）。

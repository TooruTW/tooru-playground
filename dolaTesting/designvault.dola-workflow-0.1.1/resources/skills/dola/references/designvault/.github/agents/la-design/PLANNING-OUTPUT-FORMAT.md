# 規劃模式產出格式

## 契約

輸入必須提供 `featureName`、`componentTree`、`visualSpec`、`stateSpec`、`breakpoints`；`pitfalls` 為 optional。

輸出必須使用本檔模板中的固定欄位名稱，且至少包含 `設計規範`、`組件樹`、`視覺規範`、`五態規格`、`RWD 斷點`；`避免已知問題` 只有在 `pitfalls` 非空時才可輸出。

## 驗收條件

- 0/1：是否輸出所有必要區塊且名稱完全一致
- 0/1：五態與 RWD 欄位是否完整
- 0/1：若無 pitfall，是否省略 `避免已知問題`

## 錯誤規則

- 禁止只回傳資料不足
- 必須指出缺少哪個輸入欄位、會影響哪個區塊，以及下一步該補什麼

```text
設計規範：{功能或頁面名稱}
組件樹：
  {PageName}
    ├── {ComponentA}
    └── {ComponentB}
視覺規範：
  色彩：{token 清單}
  間距：{token 清單}
  字體：{定義}
五態規格：
  Normal：{說明}
  Hover：{說明}
  Focus：{說明}
  Disabled：{說明}
  Error：{說明}
RWD 斷點：
  mobile（<768px）：{說明}
  tablet（768–1024px）：{說明}
  desktop（>1024px）：{說明}
避免已知問題（若有相關 pitfall）：
  ・{pitfall-name}：{正確做法}
  ・{pitfall-name}：{正確做法}
```

若無相關 pitfall，省略「避免已知問題」區段。

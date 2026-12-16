# tools

`parse_tw_spec.py` 把數位發展部《網站無障礙規範》轉成 `../tw-accessibility-115.05.json`（規則唯一真相，不要手改）。

來源 PDF 不進 repo，從 https://accessibility.moda.gov.tw/ 下載。

更新步驟：`python -m pip install pypdf` → `python -I parse_tw_spec.py <網站無障礙規範.pdf> ../tw-accessibility-115.05.json` → 驗證失敗會非零結束且不寫檔，成功後以 `git diff` 檢查差異並跑 `a11y-website-audit` 的 `npm test`。

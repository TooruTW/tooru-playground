/**
 * ZH 驗收慣例檢查（非 115.05 條文）
 *
 * 實作 ZH-01 ~ ZH-06、ZH-11 自訂檢查邏輯
 */

/* 頁面內的可見性判斷：排除 display:none、visibility:hidden、hidden 屬性、aria-hidden 祖先與零尺寸；sr-only（1px 裁切）仍視為可見 */
function isVisibleInPage(el) {
  if (el.closest('[hidden], [aria-hidden="true"]')) return false;
  if (el.getClientRects().length === 0) return false;
  const style = getComputedStyle(el);
  if (style.visibility === "hidden" || style.visibility === "collapse") return false;
  return el.offsetWidth > 0 && el.offsetHeight > 0;
}

/* 把 isVisible 注入頁面函式（以字串求值，不需 eval，CSP 不影響） */
function evaluateWithVisible(page, fn) {
  return page.evaluate(`(${fn})(${isVisibleInPage})`);
}

/**
 * ZH-01: 繁體中文排版 - 行長與行高檢查
 * @param {Page} page - Playwright Page 物件
 * @returns {Promise<Object>} 檢查結果
 */
export async function checkZH01ChineseTypography(_page) {
  return {
    id: "ZH-01",
    title: "繁體中文排版 - 行長與行高",
    category: "chinese-typography",
    impact: "moderate",
    automated: false,
    description:
      "繁體中文文字密度高，行長應保持 30-35 字/行，行高應為 1.6-1.8 倍字體大小",
    manualCheckRequired: true,
    estimatedTime: "15 分鐘",
    tools: ["NVDA", "Firefox Developer Tools"],
    instructions: `
1. 使用 Firefox Developer Inspector 檢查主要文案的 CSS（font-size、line-height）
2. 手動數一行的字數（繁體字每字占位不同），確認是否在 30-35 字
3. 驗證行高 = font-size × 1.6 ~ 1.8（例：18px × 1.7 = 30.6px）
4. 檢查全文的一致性，避免過長或過短的行
5. 特別檢查表格、清單、表單等區塊的排版
    `.trim(),
    exampleIssues: [
      "行長超過 40 字，閱讀重心難以回跳",
      "行高 < 1.5x，文字過密堆積",
      "部分段落排版不一致（如導航與內容）",
    ],
  };
}

/**
 * ZH-02: 全形標點一致性檢查
 * 透過正則表達式檢查英文標點符號的出現
 * @param {Page} page - Playwright Page object
 * @returns {Promise<Object>} 檢查結果
 */
export async function checkZH02Punctuation(page) {
  let invalidPunctuation;
  try {
    invalidPunctuation = await page
      .evaluate(() => {
        // 只抓夾在中文字之間或緊接中文字的半形標點，排除網址、數字、程式碼
        const PATTERN =
          /[㐀-鿿豈-﫿][,.;!?](?=\s|$|[㐀-鿿豈-﫿])|[㐀-鿿豈-﫿]:(?=[㐀-鿿豈-﫿])/g;
        const SKIP = "script, style, noscript, code, pre, kbd, samp, textarea, [contenteditable]";
        const found = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
          if (node.parentElement?.closest(SKIP)) continue;
          const text = node.textContent;
          for (const m of text.matchAll(PATTERN)) {
            const from = Math.max(0, m.index - 6);
            found.push(text.slice(from, m.index + 8).replace(/\s+/g, " ").trim());
            if (found.length >= 20) return found;
          }
        }
        return found;
      })
      .catch(() => []);
  } catch (error) {
    console.warn("ZH-02 檢查失敗:", error.message);
    invalidPunctuation = [];
  }

  return {
    id: "ZH-02",
    title: "全形標點符號一致性檢查",
    category: "chinese-typography",
    impact: "minor",
    automated: true,
    description: "中文句子中應使用全形標點（，。；：！？），網址、數字與程式碼不在此限",
    manualCheckRequired: false,
    foundIssues: invalidPunctuation,
    estimatedTime: "10 分鐘",
    tools: ["文件編輯器", "全文搜尋"],
    instructions: `
1. 依下方範例定位緊接中文字的半形標點（, . ; : ! ?）
2. 中文句子改用全形標點：「，」「。」「；」「：」「！」「？」
3. 網址、數字（1,234、3.14）、日期與程式碼維持半形，不需修改
4. 引號建議使用「」或『』
    `.trim(),
    exampleIssues: [
      "混用英文逗號和全形頓號",
      "使用英文連字號代替破折號",
      "引號使用不一致（半形與全形混用）",
    ],
  };
}

/**
 * ZH-03: 身分驗證無障礙 - 驗證碼替代方案檢查
 * @param {Page} page - Playwright Page 對象
 * @returns {Promise<Object>} 檢查結果
 */
export async function checkZH03CaptchaAccessibility(page) {
  const captchas = await evaluateWithVisible(page, (isVisible) =>
    [
      ...document.querySelectorAll(
        'img[src*="captcha"], img[alt*="驗證碼"], [role="img"][aria-label*="驗證碼"]',
      ),
    ].filter(isVisible).length,
  ).catch(() => 0);

  let audioOption = false;
  if (captchas > 0) {
    // 嘗試多種方式檢查音聲替代方案
    audioOption = await evaluateWithVisible(page, (isVisible) => {
        const WORDS = /語音|音聲|聲音|audio/i;
        const controls = [...document.querySelectorAll("a, button, [role='button'], input[type='button']")].filter(isVisible);
        const byText = [...controls].some((el) =>
          WORDS.test(
            [el.textContent, el.getAttribute("aria-label"), el.getAttribute("title"), el.value]
              .filter(Boolean)
              .join(" "),
          ),
        );
        const byAttr = !!document.querySelector(
          '[href*="audio"], [onclick*="audio"], [data-action*="audio"], audio',
        );
        return byText || byAttr;
      })
      .catch(() => false);
  }

  const hasViolation = captchas > 0 && !audioOption;

  return {
    id: "ZH-03",
    title: "身分驗證無障礙 - 驗證碼替代方案",
    category: "government-finance",
    impact: "serious",
    automated: true,
    description: "驗證碼不能只提供圖片形式，必須提供無障礙替代方案",
    foundCaptchas: captchas,
    hasAudioOption: audioOption,
    violation: hasViolation,
    estimatedTime: "5 分鐘",
    tools: ["頁面檢查器"],
    instructions: `
驗證碼檢測：
- 自動搜尋了 ${captchas} 個驗證碼圖片

無障礙替代方案檢查：
- 音聲替代方案：${audioOption ? "✅ 已建置" : "❌ 未找到"}

如果未找到替代方案，請：
1. 實作音聲選項（可使用 Google reCAPTCHA 音聲功能）
2. 或改用無障礙驗證方案（如邏輯題、滑塊驗證）
3. 或使用 reCAPTCHA v3（無感驗證，對視障用戶友善）
    `.trim(),
    exampleIssues:
      captchas > 0
        ? [
            `發現 ${captchas} 個驗證碼圖片`,
            "缺少音聲或其他替代方案",
            "視障用戶無法完成驗證",
          ]
        : [],
  };
}

/**
 * ZH-04: 政府/金融表單 - 日期與金額格式檢查
 * @param {Page} page - Playwright Page 對象
 * @returns {Promise<Object>} 檢查結果
 */
export async function checkZH04FormatStandards(page) {
  const [dateInputs, hasDateHint, amountInputs, hasAmountHint] = await evaluateWithVisible(page, (isVisible) => {
      // 逐欄比對該欄位自身的標籤、placeholder、說明文字是否含格式提示
      const describe = (el) => {
        const parts = [el.getAttribute("placeholder"), el.getAttribute("title"), el.getAttribute("aria-label")];
        for (const label of el.labels || []) parts.push(label.textContent);
        for (const id of (el.getAttribute("aria-describedby") || "").split(/\s+/)) {
          const ref = id && document.getElementById(id);
          if (ref) parts.push(ref.textContent);
        }
        return parts.filter(Boolean).join(" ");
      };
      // 原生 type=date 由瀏覽器提供日期選擇器，不需額外格式提示
      const dates = [...document.querySelectorAll(
        'input[data-type="date"], input[aria-label*="日期"], input[placeholder*="YYYY"], input[name*="date" i]:not([type="date"])',
      )].filter(isVisible);
      const amounts = [...document.querySelectorAll(
        'input[data-type="currency"], input[aria-label*="金額"], input[placeholder*="NT$"], input[name*="amount" i]',
      )].filter(isVisible);
      const DATE_HINT = /YYYY|yyyy|年|\d{2,4}[-/.]\d{1,2}/;
      const AMOUNT_HINT = /元|NT\$?|新[台臺]幣|TWD/;
      const missingDate = dates.filter((el) => !DATE_HINT.test(describe(el))).length;
      const missingAmount = amounts.filter((el) => !AMOUNT_HINT.test(describe(el))).length;
      return [dates.length, missingDate === 0, amounts.length, missingAmount === 0];
    })
    .catch(() => [0, false, 0, false]);

  const violations = [];

  if (dateInputs > 0 && !hasDateHint) {
    violations.push({
      type: "日期格式",
      count: dateInputs,
      message: "應提供格式說明（如 YYYY-MM-DD）",
    });
  }

  if (amountInputs > 0 && !hasAmountHint) {
    violations.push({
      type: "金額格式",
      count: amountInputs,
      message: "應明確標示新台幣單位和千分位規則",
    });
  }

  return {
    id: "ZH-04",
    title: "政府/金融表單 - 日期與金額格式",
    category: "government-finance",
    impact: "moderate",
    automated: true,
    description: "日期、金額等特殊格式應明確標示或使用標準格式",
    dateInputsFound: dateInputs,
    dateHintProvided: hasDateHint,
    amountInputsFound: amountInputs,
    amountHintProvided: hasAmountHint,
    violations: violations,
    estimatedTime: "10 分鐘",
    tools: ["頁面檢查器", "Firefox Developer Tools"],
    instructions: `
日期輸入框檢查（${dateInputs} 個找到）：
- ${hasDateHint ? "✅ 有格式說明" : "❌ 缺少格式說明"}
- 建議格式：YYYY-MM-DD（國際標準）或「民國 YYY 年 M 月 D 日」

金額輸入框檢查（${amountInputs} 個找到）：
- ${hasAmountHint ? "✅ 有單位說明" : "❌ 缺少單位說明"}
- 建議格式：「新台幣 1,234,567 元」（含千分位）

修正方式：
1. 為 input 元素添加 placeholder 或 aria-describedby
2. 使用 <label> 或 <span> 明確表示格式
3. 考慮使用輸入遮罩（Input Mask）幫助用戶
    `.trim(),
    exampleIssues: violations.map((v) => v.message),
  };
}

/**
 * ZH-05: 長者與慢性病患者 - 文字放大選項檢查
 * @param {Page} page - Playwright Page 對象
 * @returns {Promise<Object>} 檢查結果
 */
export async function checkZH05TextZoomOption(page) {
  const hasZoomControl = await page
    .evaluate(() => {
      // 搜尋各種文字放大控制方案
      const zoom = document.querySelector(
        '[class*="zoom"], [class*="text-size"], [aria-label*="放大"], [aria-label*="文字大小"], [title*="文字大小"], [data-action*="zoom"]',
      );

      // 檢查是否支持瀏覽器原生放大（Ctrl+滑鼠滾輪）
      // 檢查 viewport 設定中是否禁用了放大
      const metaVP = document.querySelector('meta[name="viewport"]');
      const allowZoom = !metaVP || !metaVP.content.includes("user-scalable=no");

      return !!zoom || allowZoom;
    })
    .catch(() => false);

  return {
    id: "ZH-05",
    title: "長者與慢性病患者 - 文字放大選項",
    category: "aging-accessibility",
    impact: "moderate",
    automated: true,
    description: "提供「放大文字」選項以支持長者和慢性病患者",
    hasZoomOption: hasZoomControl,
    violation: !hasZoomControl,
    estimatedTime: "5 分鐘",
    tools: ["瀏覽器檢查"],
    instructions: `
文字放大檢查結果：
- 專用放大控制：${hasZoomControl ? "✅ 有" : "❌ 無"}

改善方式：
1. **實作文字大小控制**
   - 提供 125%、150%、175% 等預設大小
   - 使用 CSS 變數存儲當前大小
   - 配合 localStorage 記憶用戶偏好

2. **確保瀏覽器縮放不被禁用**
   - 檢查 viewport meta 是否有 user-scalable=no
   - 移除此限制，允許用戶自由縮放

3. **測試可讀性**
   - 在 200% 放大後檢查排版是否正常
   - 確保不出現橫向滾動條（除非必要）
    `.trim(),
    exampleIssues: !hasZoomControl
      ? ["缺少文字放大控制選項", "viewport 設定禁用了瀏覽器縮放功能"]
      : [],
  };
}

/**
 * ZH-06: 螢幕閱讀器測試 - 繁體中文相容性
 * @param {Page} page - Playwright Page 對象
 * @returns {Promise<Object>} 檢查結果
 */
export async function checkZH06ScreenReaderCompatibility(page) {
  const issues = await evaluateWithVisible(page, (isVisible) => {
      const results = [];

      // 檢查表單標籤（只算可見元素；sr-only 視覺隱藏但可被朗讀者仍算）（認得 <label for>、包覆式 label、aria-label、title）
      const SKIP_TYPES = ["hidden", "submit", "button", "reset", "image"];
      const hasName = (el) =>
        [...(el.labels || [])].some((l) => l.textContent.trim()) ||
        (el.getAttribute("aria-label") || "").trim() ||
        el.getAttribute("aria-labelledby") ||
        (el.getAttribute("title") || "").trim();
      const unlinkedInputs = [...document.querySelectorAll("input, select, textarea")].filter(
        (el) => !SKIP_TYPES.includes((el.getAttribute("type") || "").toLowerCase()) && isVisible(el) && !hasName(el),
      );
      if (unlinkedInputs.length > 0) {
        results.push({
          issue: "表單缺少標籤",
          count: unlinkedInputs.length,
          severity: "high",
        });
      }

      // 檢查表格標頭（排除版面用表格）
      const tablesWithoutHeaders = [...document.querySelectorAll("table")].filter(
        (t) => !["presentation", "none"].includes(t.getAttribute("role")) && !t.querySelector("th") && isVisible(t),
      );
      if (tablesWithoutHeaders.length > 0) {
        results.push({
          issue: "表格缺少表頭",
          count: tablesWithoutHeaders.length,
          severity: "high",
        });
      }

      // 檢查按鈕名稱（有文字、aria-label、title 或帶 alt 的圖片即可）
      const unlabeledButtons = [...document.querySelectorAll("button")].filter(
        (b) =>
          isVisible(b) &&
          !b.textContent.trim() &&
          !(b.getAttribute("aria-label") || "").trim() &&
          !b.getAttribute("aria-labelledby") &&
          !(b.getAttribute("title") || "").trim() &&
          ![...b.querySelectorAll("img")].some((i) => (i.getAttribute("alt") || "").trim()),
      );
      if (unlabeledButtons.length > 0) {
        results.push({
          issue: "按鈕缺少名稱",
          count: unlabeledButtons.length,
          severity: "high",
        });
      }

      // 檢查標題結構
      const h1Count = document.querySelectorAll("h1").length;
      if (h1Count !== 1) {
        results.push({
          issue: `頁面 H1 數量異常（${h1Count} 個，應為 1 個）`,
          severity: "medium",
        });
      }

      return results;
    })
    .catch(() => []);

  return {
    id: "ZH-06",
    title: "螢幕閱讀器測試 - 繁體中文相容性",
    category: "screen-reader",
    impact: "serious",
    automated: true,
    description: "測試 NVDA（繁體中文）和 JAWS 螢幕閱讀器的相容性",
    foundIssues: issues,
    manualTestRequired: true,
    estimatedTime: "45 分鐘",
    tools: ["NVDA 繁體中文版", "JAWS", "Firefox + NVDA"],
    instructions: `
自動檢測結果：
${issues.length > 0 ? issues.map((i) => `- ⚠️ ${i.issue} (${i.count || ""})`).join("\n") : "- ✅ 未發現明顯問題"}

人工測試步驟：
1. **下載並安裝 NVDA**（免費螢幕閱讀器）
   - 下載：https://www.nvaccess.org/
   - 安裝繁體中文語音包

2. **啟動 NVDA 並打開本頁面**
   - 鍵盤快速鍵：
     - Insert + 向上箭頭：閱讀當前行
     - Insert + End：閱讀焦點
     - H：下一個標題
     - T：下一個表格
     - F：下一個表格單格

3. **檢查清單**
   - [ ] 標題結構清晰（H1 > H2 > H3）
   - [ ] 表單標籤正確關聯（<label for="id"> 或 aria-label）
   - [ ] 表格表頭明確（<th> 標籤）
   - [ ] 按鈕有明確標籤（非圖示按鈕需 aria-label）
   - [ ] 連結文字清晰（非「點擊這裡」）
   - [ ] 特殊字元（如「·」「【】」）朗讀正確
   - [ ] 繁體中文朗讀流暢無卡頓

4. **繁體中文特殊檢查**
   - 檢查破折號「——」朗讀是否為「破折號」
   - 檢查全形括號「「」「」『』『』【】」朗讀是否清晰
   - 檢查數字與單位（「1,234 元」）的朗讀連貫性
    `.trim(),
    exampleIssues:
      issues.length > 0
        ? issues.map((i) => i.issue)
        : ["（自動檢測未發現問題，建議進行人工測試）"],
  };
}

/**
 * ZH-11: 互動元件語意與 CSP 相容
 * @param {Page} page - Playwright Page 對象
 * @returns {Promise<Object>} 檢查結果
 */
export async function checkZH11InteractionCsp(page) {
  const issues = await page
    .evaluate(() => {
      const results = [];
      const sample = (els) =>
        els.slice(0, 5).map((el) => el.outerHTML.replace(/\s+/g, " ").slice(0, 120));
      const push = (issue, els) => {
        if (els.length > 0) results.push({ issue, count: els.length, examples: sample(els) });
      };
      const all = [...document.querySelectorAll("*")];

      push(
        "使用 javascript: 網址",
        [...document.querySelectorAll("a[href], area[href], iframe[src], form[action]")].filter((el) =>
          /^\s*javascript:/i.test(el.getAttribute("href") ?? el.getAttribute("src") ?? el.getAttribute("action")),
        ),
      );
      push(
        "使用行內事件屬性（onclick 等）",
        all.filter((el) => [...el.attributes].some((a) => /^on[a-z]+$/i.test(a.name))),
      );
      push(
        "導頁連結被標成按鈕（<a href> 加 role=\"button\"）",
        [...document.querySelectorAll('a[href][role="button"]')].filter(
          (el) => !/^\s*(javascript:|#\s*$)/i.test(el.getAttribute("href")),
        ),
      );
      push(
        "以 href=\"#\" 充當按鈕",
        [...document.querySelectorAll('a[href="#"]')],
      );
      return results;
    })
    .catch(() => []);

  return {
    id: "ZH-11",
    title: "互動元件語意與 CSP 相容",
    category: "interaction-semantics",
    impact: "serious",
    automated: true,
    description:
      "會換頁的元件用 <a href>，頁內動作用 <button type=\"button\">；不得使用 javascript: 網址與行內事件屬性（CSP 只允許 nonce 時會被瀏覽器擋下）",
    foundIssues: issues,
    estimatedTime: "15 分鐘",
    tools: ["DevTools Console", "全文搜尋"],
    instructions: `
自動檢測結果：
${issues.length > 0 ? issues.map((i) => `- ⚠️ ${i.issue}（${i.count} 處）\n${i.examples.map((e) => `    ${e}`).join("\n")}`).join("\n") : "- ✅ 未發現問題"}

修正方式：
1. 會換頁：<a href="實際網址">，不加 role="button"，讓中鍵與 Ctrl＋點擊可另開分頁
2. 頁內動作（開燈箱、展開、切換）：<button type="button">
3. 事件一律以 addEventListener 綁定，移除 onclick 等行內屬性與 javascript: 網址
4. 沒有網址時輸出純文字，不輸出空連結
    `.trim(),
    exampleIssues: issues.map((i) => `${i.issue}（${i.count} 處）`),
  };
}

/**
 * 整合所有 ZH 規則檢查
 * @param {Page} page - Playwright Page 對象
 * @returns {Promise<Array>} 包含所有檢查結果的陣列
 */
export async function runAllZHChecks(page) {
  const checks = [
    checkZH01ChineseTypography(page),
    checkZH02Punctuation(page),
    checkZH03CaptchaAccessibility(page),
    checkZH04FormatStandards(page),
    checkZH05TextZoomOption(page),
    checkZH06ScreenReaderCompatibility(page),
    checkZH11InteractionCsp(page),
  ];

  return await Promise.all(checks);
}

export default {
  checkZH01ChineseTypography,
  checkZH02Punctuation,
  checkZH03CaptchaAccessibility,
  checkZH04FormatStandards,
  checkZH05TextZoomOption,
  checkZH06ScreenReaderCompatibility,
  checkZH11InteractionCsp,
  runAllZHChecks,
};

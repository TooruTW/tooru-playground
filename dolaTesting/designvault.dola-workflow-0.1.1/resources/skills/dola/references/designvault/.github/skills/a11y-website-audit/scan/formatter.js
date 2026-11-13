/**
 * Formatter: Markdown / JSON 報告格式化
 */

const SEVERITY_SECTIONS = [
  { key: "High", heading: "### 🔴 High（必須修復）" },
  { key: "Medium", heading: "### 🟡 Medium（應盡快修復）" },
  { key: "Low", heading: "### 🟢 Low（排入後續迭代）" },
];

const LEVEL_LABEL = { A: "A", AA: "AA（含 A）", AAA: "AAA（含 A、AA）" };

const COMPONENT_LABEL = { nonText: "非文字內容", media: "影音", form: "表單" };

/* 違規標題：先列台灣檢測碼，再列 WCAG 成功準則 */
export function violationHeading(v) {
  const parts = [];
  if (v.checkCodes && v.checkCodes.length) parts.push(v.checkCodes.join("、"));
  if (v.wcag && v.wcag !== "-") parts.push(`WCAG ${v.wcag}`);
  if (parts.length === 0) parts.push(v.rule || v.id);
  return `${parts.join("｜")} — ${v.title}`;
}

const MAX_NODES = 20;

/* 違規的受影響節點（markdown 範例與 JSON nodes 共用同一份 details） */
export function violationNodes(v) {
  return (v.details || []).slice(0, MAX_NODES).map((d) => ({
    target: d.target || "",
    html: String(d.element || "").slice(0, 200),
    summary: d.summary || d.note || "",
    ...(d.sheet !== undefined
      ? {
          sheet: d.sheet,
          selector: d.selector,
          value: d.value,
          origin: d.origin,
          unused: d.unused ?? null,
          ...(d.zero ? { zero: true } : {}),
        }
      : {}),
  }));
}

function pushCssRuleSummary(lines, s) {
  lines.push(
    `- 規則來源：自有 ${s.own} 條規則、第三方 ${s.thirdParty} 條規則；未被目前頁面任何元素使用 ${s.unused} 條規則${s.unusedUnknown ? `（另 ${s.unusedUnknown} 條無法判定）` : ""}`,
  );
  if (s.zero > 0) {
    lines.push(`- 其中 ${s.zero} 條規則的值為 0（如 \`0px\`），仍依原判定列入，標示 zero: true`);
  }
  const fmt = (e) => `\`${e.selector || "@rule"} { font-size: ${e.value} }\`${e.unused === true ? "（未使用）" : ""}`;
  if (s.ownExamples.length > 0) {
    lines.push(`- 自有樣式表範例（共 ${s.own} 條規則，列前 ${s.ownExamples.length} 條）：`);
    s.ownExamples.forEach((e) => lines.push(`  - ${fmt(e)}`));
  }
  const third = s.bySheet.filter((x) => x.origin === "thirdParty");
  if (third.length > 0) {
    lines.push("- 第三方樣式表（依樣式表分組）：");
    third.forEach((x) => {
      lines.push(`  - \`${x.sheet}\`：${x.count} 條規則（未使用 ${x.unused} 條）`);
      x.examples.slice(0, 2).forEach((e) => lines.push(`    - ${fmt(e)}`));
    });
  }
}

function ruleLabel(v) {
  if (v.source === "axe") return `axe-core \`${v.rule}\``;
  if (v.source === "tw") return "115.05 自建檢查";
  return "驗收慣例檢查";
}

function pushViolation(lines, v) {
  lines.push(`**${violationHeading(v)}**`);
  lines.push(`- 檢測規則：${ruleLabel(v)}`);
  if (v.twMessage) lines.push(`- 115.05 檢測碼：${v.twMessage}`);
  if (v.description) lines.push(`- 說明：${v.description}`);
  if (v.unit === "rules") {
    lines.push(`- 違規樣式規則：${v.affectedCount ?? 0} 條規則（數量為樣式規則數，不是頁面元素數）`);
    if (v.summary) pushCssRuleSummary(lines, v.summary);
  } else {
    lines.push(`- 影響元素：${v.affectedCount ?? 0} 個`);
    violationNodes(v).slice(0, 3).forEach((n) => {
      const el = n.html.replace(/\s+/g, " ").slice(0, 120);
      lines.push(`  - \`${el}\`${n.target ? `（${n.target}）` : ""}`);
    });
  }
  if (v.note) lines.push(`- 備註：${v.note}`);
  if (v.fixSuggestion) lines.push(`- 修復建議：${v.fixSuggestion}`);
  if (v.helpUrl) lines.push(`- 參考：${v.helpUrl}`);
  lines.push("");
}

export class Formatter {
  constructor(formatType = "markdown") {
    this.formatType = formatType;
  }

  format(evaluatedResults) {
    if (this.formatType === "json") {
      return this.formatJSON(evaluatedResults);
    }
    return this.formatMarkdown(evaluatedResults);
  }

  formatMarkdown(results) {
    const lines = [];
    const stats = results.statistics || {};
    const level = results.wcagLevel || "AA";
    const spec = results.spec;

    lines.push("# 無障礙審查報告 — 網站無障礙規範 115.05");
    lines.push("");
    lines.push(`**掃描對象**：${results.url}`);
    lines.push(
      `**掃描日期**：${new Date(results.scannedAt).toLocaleDateString("zh-TW")}`,
    );
    if (spec) {
      lines.push(
        `**檢測依據**：${spec.publisher}《${spec.name}》${spec.version} 版（依 ${spec.basedOn}）`,
      );
    }
    lines.push(`**檢測等級**：${LEVEL_LABEL[level] || level}`);
    if (results.standard) lines.push(`**規則來源**：\`--standard ${results.standard}\``);
    if (results.axeVersion) lines.push(`**axe-core**：${results.axeVersion}`);
    lines.push("");

    lines.push("## 📋 合規狀態");
    lines.push("");
    if (results.failedSources && results.failedSources.length > 0) {
      lines.push("⚠️ **無法判定** — 有規則來源執行失敗，不得據此判定通過");
    } else if (results.compliant === null || results.compliant === undefined) {
      lines.push("➖ **未執行 115.05／WCAG 檢測**（本次只跑驗收慣例）");
    } else if (results.compliant) {
      lines.push(
        `✅ **自動檢測未發現 ${level} 級違規** — 仍須完成下方人工稽核項目才能判定符合`,
      );
    } else {
      lines.push(`❌ **不符合 ${level} 級** — 自動檢測發現違規，需修正`);
    }
    lines.push("");

    if (results.failedSources && results.failedSources.length > 0) {
      lines.push("## ⚠️ 掃描來源執行失敗");
      lines.push("");
      lines.push("以下規則來源未能完成執行，本報告的涵蓋範圍不完整：");
      lines.push("");
      results.failedSources.forEach((f) => {
        lines.push(`- \`${f.source}\`：${f.error}`);
      });
      lines.push("");
    }

    const sev = stats.bySeverity || {};
    const src = stats.bySource || {};
    lines.push("## 📊 檢查統計");
    lines.push("");
    lines.push("| 項目 | 數量 |");
    lines.push("|------|-----|");
    lines.push(`| 執行的自動檢查規則 | ${stats.rulesRun ?? "-"} |`);
    lines.push(`| 違規規則（115.05／WCAG） | ${stats.total ?? 0} |`);
    lines.push(`| 🔴 High | ${sev.High ?? 0} |`);
    lines.push(`| 🟡 Medium | ${sev.Medium ?? 0} |`);
    lines.push(`| 🟢 Low | ${sev.Low ?? 0} |`);
    lines.push(`| ✅ Pass（通過的規則） | ${sev.Pass ?? 0} |`);
    lines.push(`| 驗收慣例發現 | ${stats.conventions ?? 0} |`);
    if (stats.thirdParty) lines.push(`| 第三方樣式表違規規則數（已含於上方違規項目內） | ${stats.thirdParty} |`);
    lines.push("");
    lines.push("| 規則來源 | 違規數 |");
    lines.push("|--------|-----|");
    lines.push(`| axe-core（WCAG，含對應檢測碼） | ${src.axe ?? 0} |`);
    lines.push(`| 115.05 自建檢查 | ${src.tw ?? 0} |`);
    lines.push(`| 驗收慣例（ZH） | ${src.zh ?? 0} |`);
    lines.push("");

    const main = (results.violations || []).filter((v) => v.source !== "zh");
    if (main.length > 0) {
      lines.push("## 🔍 自動檢測發現（115.05 檢測碼／WCAG）");
      lines.push("");
      for (const section of SEVERITY_SECTIONS) {
        const group = main.filter((v) => v.severity === section.key);
        if (group.length === 0) continue;
        lines.push(section.heading);
        lines.push("");
        group.forEach((v) => pushViolation(lines, v));
      }
    }

    const conventions = (results.violations || []).filter((v) => v.source === "zh");
    const conventionChecks = results.conventionChecks || [];
    if (conventions.length > 0 || conventionChecks.length > 0) {
      lines.push("## 🧭 驗收慣例（非 115.05 條文）");
      lines.push("");
      lines.push(
        "以下為 DesignVault 的繁體中文驗收慣例，不屬於《網站無障礙規範》條文，不影響上方合規判定。",
      );
      lines.push("");
      conventions.forEach((v) => pushViolation(lines, v));
      if (conventionChecks.length > 0) {
        lines.push("**需人工確認**");
        lines.push("");
        conventionChecks.forEach((c) => {
          lines.push(`- [ ] ${c.id}：${c.title}${c.estimatedTime ? `（約 ${c.estimatedTime}）` : ""}`);
        });
        lines.push("");
      }
    }

    const audit = results.manualAudit;
    if (audit) {
      lines.push("## 🔶 人工稽核項目（115.05 稽核評量碼）");
      lines.push("");
      lines.push(
        `依檢測等級 ${LEVEL_LABEL[audit.level] || audit.level}，共 ${audit.totalCriteria} 條成功準則、${audit.totalAuditCodes} 個稽核評量碼需人工稽核。`,
      );
      if (audit.skipped.length > 0) {
        const reasons = [...new Set(audit.skipped.map((s) => COMPONENT_LABEL[s.reason] || s.reason))];
        lines.push(
          `頁面未偵測到${reasons.join("、")}元件，略過 ${audit.skipped.length} 條準則：${audit.skipped.map((s) => s.sc).join("、")}。`,
        );
      }
      lines.push("");
      lines.push("| 成功準則 | 名稱 | 等級 | 稽核評量碼 |");
      lines.push("|---------|------|-----|-----------|");
      audit.criteria.forEach((c) => {
        lines.push(`| ${c.sc} | ${c.title} | ${c.level} | ${c.auditCodes.join("、")} |`);
      });
      lines.push("");
      if (audit.unmappedCheckCodes.length > 0) {
        lines.push(
          `未自動化的檢測碼（需人工確認）：${audit.unmappedCheckCodes.map((c) => c.code).join("、")}`,
        );
        lines.push("");
      }
      lines.push(`評量碼完整訊息見 \`${audit.source}\`。`);
      lines.push("");
    }

    lines.push("## ✍️ 簽核區");
    lines.push("");
    lines.push("| 項目 | 狀態 |");
    lines.push("|------|------|");
    lines.push("| 自動化檢測完成 | ☐ |");
    lines.push("| 人工稽核完成 | ☐ |");
    lines.push("| 最終簽核 | ☐ |");
    lines.push("");
    lines.push("**審查員簽名**：________________  **日期**：________");
    lines.push("");

    lines.push("## 📝 附註");
    lines.push("");
    lines.push("1. 自動化檢測無法覆蓋所有無障礙問題，須搭配上方人工稽核項目");
    lines.push("2. 人工稽核應由受過訓練的檢測人員搭配 NVDA 等螢幕閱讀器進行");
    lines.push(
      "3. 檢測依據：數位發展部《網站無障礙規範》115 年 5 月版，https://accessibility.moda.gov.tw/",
    );
    lines.push("");

    return lines.join("\n");
  }

  formatJSON(results) {
    return JSON.stringify(
      {
        url: results.url,
        scannedAt: results.scannedAt,
        wcagLevel: results.wcagLevel,
        standard: results.standard,
        spec: results.spec || null,
        axeVersion: results.axeVersion || null,
        compliant: results.compliant,
        violations: (results.violations || []).map((v) => ({
          id: v.id,
          source: v.source,
          checkCodes: v.checkCodes || [],
          wcag: v.wcag,
          rule: v.rule,
          title: v.title,
          severity: v.severity,
          automated: v.automated,
          affectedCount: v.affectedCount,
          unit: v.unit || "elements",
          ...(v.summary ? { summary: v.summary } : {}),
          totalNodes: v.affectedCount ?? 0,
          nodes: violationNodes(v),
          description: v.description,
          fixSuggestion: v.fixSuggestion,
          helpUrl: v.helpUrl,
        })),
        conventionChecks: results.conventionChecks || [],
        manualAudit: results.manualAudit || null,
        failedSources: results.failedSources || [],
        statistics: results.statistics,
      },
      null,
      2,
    );
  }
}

export default Formatter;

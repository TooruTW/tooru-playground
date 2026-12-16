#!/usr/bin/env node
/**
 * scan-sa-html.js
 * SA 互動式 HTML 資料夾的靜態 inventory 掃描器。
 *
 * 只讀 HTML 標籤結構，不執行 JavaScript；不可當作 runtime 行為的證明。
 * Node 內建模組實作，移植自原版 scripts/scan_sa_html.py（Python 標準庫），
 * 欄位與行為對齊：forms / inputs / buttons / links / selects / inline
 * event handlers / data-* 屬性。
 *
 * 用法：
 *   node scan-sa-html.js <sa-folder> --format markdown
 *   node scan-sa-html.js <sa-folder> --format json
 */

import { readFileSync, statSync, readdirSync } from "node:fs";
import { join, relative, resolve, extname } from "node:path";

const TAG_RE = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)((?:\s+[^<>]*?)?)\s*(\/?)>/g;
const ATTR_RE = /([a-zA-Z_:][-\w:.]*)\s*(?:=\s*("([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

function parseAttrs(raw) {
  const attrs = {};
  let m;
  ATTR_RE.lastIndex = 0;
  while ((m = ATTR_RE.exec(raw))) {
    const name = m[1].toLowerCase();
    const value = m[3] ?? m[4] ?? m[5] ?? "";
    attrs[name] = value;
  }
  return attrs;
}

function scanText(html) {
  const forms = [];
  const inputs = [];
  const buttons = [];
  const links = [];
  const selects = [];
  const scripts = [];
  const events = [];
  const dataAttrs = [];

  let titleParts = [];
  let inTitle = false;
  let openButton = null;
  let openLink = null;
  let openOption = null;
  let currentSelect = null;

  let lastIndex = 0;
  let match;
  TAG_RE.lastIndex = 0;
  while ((match = TAG_RE.exec(html))) {
    const [full, closing, tagRaw, attrRaw] = match;
    const between = html.slice(lastIndex, match.index);
    lastIndex = match.index + full.length;
    if (between) {
      if (inTitle) titleParts.push(between);
      if (openButton) openButton.text += between;
      if (openLink) openLink.text += between;
      if (openOption) openOption.text += between;
    }
    if (full.startsWith("<!--")) continue;

    const tag = tagRaw.toLowerCase();
    if (closing) {
      if (tag === "title") inTitle = false;
      else if (tag === "button" && openButton) {
        openButton.text = openButton.text.trim().replace(/\s+/g, " ");
        buttons.push(openButton);
        openButton = null;
      } else if (tag === "a" && openLink) {
        openLink.text = openLink.text.trim().replace(/\s+/g, " ");
        links.push(openLink);
        openLink = null;
      } else if (tag === "option" && openOption) {
        openOption.text = openOption.text.trim().replace(/\s+/g, " ");
        if (selects.length) selects[selects.length - 1].options.push(openOption);
        openOption = null;
      } else if (tag === "select") {
        currentSelect = null;
      }
      continue;
    }

    const attrs = parseAttrs(attrRaw || "");

    if (tag === "title") inTitle = true;
    else if (tag === "form") {
      forms.push({ action: attrs.action || "", method: (attrs.method || "get").toLowerCase() });
    } else if (tag === "input" || tag === "textarea") {
      inputs.push({
        tag,
        name: attrs.name || "",
        type: attrs.type || (tag === "input" ? "text" : "textarea"),
        value: attrs.value || "",
        required: "required" in attrs,
        disabled: "disabled" in attrs,
        readonly: "readonly" in attrs,
        placeholder: attrs.placeholder || "",
      });
    } else if (tag === "button") {
      openButton = { type: attrs.type || "submit", name: attrs.name || "", text: "" };
    } else if (tag === "a") {
      openLink = { href: attrs.href || "", text: "" };
    } else if (tag === "select") {
      currentSelect = { name: attrs.name || "", required: "required" in attrs, options: [] };
      selects.push(currentSelect);
    } else if (tag === "option" && currentSelect) {
      openOption = { value: attrs.value || "", text: "", selected: "selected" in attrs };
    } else if (tag === "script" && attrs.src) {
      scripts.push(attrs.src);
    }

    for (const [key, value] of Object.entries(attrs)) {
      if (key.startsWith("on") && key.length > 2) events.push({ tag, event: key, handler: value });
      if (key.startsWith("data-")) dataAttrs.push({ tag, name: key, value });
    }
  }

  return {
    title: titleParts.join("").trim().replace(/\s+/g, " "),
    forms,
    inputs,
    buttons,
    links,
    selects,
    scripts,
    inline_events: events,
    data_attributes: dataAttrs,
  };
}

function walkHtmlFiles(root) {
  const out = [];
  const stack = [root];
  while (stack.length) {
    const dir = stack.pop();
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      const st = statSync(full);
      if (st.isDirectory()) stack.push(full);
      else if (st.isFile() && [".html", ".htm"].includes(extname(name).toLowerCase())) out.push(full);
    }
  }
  return out.sort();
}

function scanFolder(root) {
  const files = walkHtmlFiles(root);
  const pages = files.map((path) => {
    const html = readFileSync(path, "utf8");
    const result = scanText(html);
    result.file = relative(root, path).split("\\").join("/");
    return result;
  });
  return {
    root,
    html_file_count: pages.length,
    warning: "Static scan only; JavaScript-generated DOM and runtime transitions are not verified.",
    pages,
  };
}

function markdownReport(data) {
  const lines = [
    "# SA HTML Static Inventory",
    "",
    `- Root: \`${data.root}\``,
    `- HTML files: ${data.html_file_count}`,
    `- Note: ${data.warning}`,
    "",
  ];
  for (const page of data.pages) {
    lines.push(
      `## \`${page.file}\``,
      "",
      `- Title: ${page.title || "(none)"}`,
      `- Forms: ${page.forms.length}`,
      `- Inputs/textareas: ${page.inputs.length}`,
      `- Buttons: ${page.buttons.length}`,
      `- Links: ${page.links.length}`,
      `- Selects: ${page.selects.length}`,
      `- External/local script refs: ${page.scripts.length}`,
      `- Inline event handlers: ${page.inline_events.length}`,
      "",
    );
    if (page.buttons.length) {
      lines.push("### Buttons");
      for (const item of page.buttons) lines.push(`- \`${item.type}\` ${item.text || "(no text)"}`);
      lines.push("");
    }
    if (page.inputs.length) {
      lines.push("### Inputs");
      for (const item of page.inputs) {
        const flags = ["required", "disabled", "readonly"].filter((f) => item[f]);
        const flagText = flags.length ? ` (${flags.join(", ")})` : "";
        lines.push(`- \`${item.name || "(unnamed)"}\`: ${item.type}${flagText}`);
      }
      lines.push("");
    }
    if (page.selects.length) {
      lines.push("### Selects");
      for (const item of page.selects) {
        const options = item.options
          .slice(0, 20)
          .map((o) => o.value || o.text || "(empty)")
          .join(", ");
        lines.push(`- \`${item.name || "(unnamed)"}\`: ${options}`);
      }
      lines.push("");
    }
    if (page.links.length) {
      lines.push("### Links");
      for (const item of page.links.slice(0, 50)) lines.push(`- ${item.text || "(no text)"} → \`${item.href}\``);
      lines.push("");
    }
  }
  return lines.join("\n").replace(/\s+$/, "") + "\n";
}

function main() {
  const args = process.argv.slice(2);
  const folder = args.find((a) => !a.startsWith("--"));
  const formatIdx = args.indexOf("--format");
  const format = formatIdx >= 0 ? args[formatIdx + 1] : "markdown";

  if (!folder) {
    console.error("error: missing <sa-folder> argument");
    return 2;
  }

  const root = resolve(folder);
  try {
    if (!statSync(root).isDirectory()) throw new Error("not a directory");
  } catch {
    console.error(`error: folder not found or not a directory: ${root}`);
    return 2;
  }

  const data = scanFolder(root);
  if (format === "json") {
    process.stdout.write(JSON.stringify(data, null, 2) + "\n");
  } else {
    process.stdout.write(markdownReport(data));
  }
  return 0;
}

process.exit(main());

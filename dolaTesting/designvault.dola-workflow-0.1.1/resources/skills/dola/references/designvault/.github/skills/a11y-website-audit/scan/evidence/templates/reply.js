/* 提問回覆版型（左客戶截圖、右目前畫面） */

import { escapeHtml as e } from "../html.js";
import { FONT } from "./shared.js";

export function renderReply(view) {
  const css = `:root{--bg:#f5f6f2;--card:#fff;--ink:#1f2a24;--mute:#4f5a54;--line:#dfe3dc;--ok:#0f6e47;--warn:#9a4511;--chip:#e8efe9;--focus:#1b5fd1}
@media (prefers-color-scheme:dark){:root{--bg:#141a17;--card:#1d2521;--ink:#e8eee9;--mute:#a4b0a9;--line:#2f3a34;--ok:#5fd19b;--warn:#f0a066;--chip:#26332c;--focus:#8ab4ff}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 ${FONT}}
:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.skip{position:absolute;left:-999px;top:0;background:var(--card);color:var(--ink);padding:.5rem 1rem;z-index:10}
.skip:focus{left:8px;top:8px}
.wrap{max-width:1200px;margin:0 auto;padding:24px 16px 64px}
h1{font-size:28px;margin:8px 0 4px}
.sub{color:var(--mute);margin:0 0 24px}
section{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:20px;margin-bottom:24px}
h2{font-size:20px;margin:0 0 14px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.tag{font-size:13px;font-weight:700;padding:2px 10px;border-radius:99px;background:var(--chip);color:var(--ok)}
.tag.warn{color:var(--warn)}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start}
@media(max-width:820px){.cols{grid-template-columns:1fr}}
figure{margin:0 0 12px;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--bg)}
figcaption{padding:6px 12px;font-weight:700;font-size:14px;border-bottom:1px solid var(--line)}
figure img{display:block;max-width:100%;height:auto}
.stack figure:last-child{margin-bottom:0}
.reply{margin:0 0 14px;padding:8px 12px;border-radius:8px;background:var(--chip);font-size:15px}
.missing{padding:24px 12px;text-align:center;color:var(--warn);font-weight:700}
footer{color:var(--mute);font-size:14px}
@media print{.skip{display:none}body{background:#fff;color:#000}section{break-inside:avoid;border-color:#999}.cols{grid-template-columns:1fr 1fr}}`;

  const fig = (img, alt) =>
    img.src
      ? `<figure><figcaption>${e(img.caption)}</figcaption><img src="${img.src}"${img.width ? ` width="${img.width}" height="${img.height}"` : ""} alt="${e(alt)}"></figure>`
      : `<figure><figcaption>${e(img.caption)}</figcaption><div class="missing">無法判定（缺目前畫面截圖）</div></figure>`;
  const column = (imgs, altOf) => {
    if (!imgs.length) return `<div class="stack"><figure><div class="missing">未提供</div></figure></div>`;
    const html = imgs.map((img) => fig(img, altOf(img))).join("\n");
    return imgs.length > 1 ? `<div class="stack">\n${html}\n</div>` : html;
  };

  const sections = view.replies
    .map(
      (r) => `<section aria-labelledby="r-${e(r.anchor)}">
<h2 id="r-${e(r.anchor)}">${e(r.id)}. ${e(r.title)} <span class="tag${r.pass ? "" : " warn"}">${e(r.status || "待確認")}</span></h2>
<p class="reply">${r.circled ? `<b>圈選：${e(r.circled)}</b>\u3000` : ""}${r.showQuestion && r.question ? `提問「${e(r.question)}」\u3000` : ""}${e(r.answer)}</p>
<div class="cols">
${column(r.clientImages, (img) => `${r.title}${img.caption ? `（${img.caption}）` : ""}客戶截圖`)}
${column(r.current, (img) => `${r.title}目前畫面：${img.caption || ""}`)}
</div>
</section>`,
    )
    .join("\n\n");

  return `<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>${e(view.title)}</title>
<style>
${css}
</style>
</head>
<body>
<a class="skip" href="#main">跳到主要內容</a>
<main class="wrap" id="main">
<h1>${e(view.heading)}</h1>
<p class="sub">${e(view.sub)}</p>

${sections || "<p>本次沒有回覆項目。</p>"}

<footer>${e(view.footer)}</footer>
</main>
</body>
</html>
`;
}

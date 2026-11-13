/* 報告 HTML escape 與圖片內嵌 */

import fs from "node:fs";
import path from "node:path";

const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export function escapeHtml(value) {
  if (value === null || value === undefined) return "";
  return String(value).replace(/[&<>"']/g, (ch) => ENTITIES[ch]);
}

/* 只放行不帶屬性的 <code></code>，其餘一律 escape；開關數不對稱時全部 escape */
export function escapeWithCode(value) {
  const escaped = escapeHtml(value);
  const opens = escaped.split("&lt;code&gt;").length - 1;
  const closes = escaped.split("&lt;/code&gt;").length - 1;
  if (opens !== closes) return escaped;
  let depth = 0;
  let ok = true;
  escaped.replace(/&lt;(\/?)code&gt;/g, (_, slash) => {
    depth += slash ? -1 : 1;
    if (depth < 0 || depth > 1) ok = false;
    return "";
  });
  if (!ok) return escaped;
  return escaped.replace(/&lt;code&gt;/g, "<code>").replace(/&lt;\/code&gt;/g, "</code>");
}

const IMAGE_TYPES = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

/* 讀圖片轉 data URI；副檔名不在白名單或檔案不存在時回 null */
export function imageDataUri(file, baseDir) {
  if (!file) return null;
  const abs = path.isAbsolute(file) ? file : path.resolve(baseDir, file);
  const type = IMAGE_TYPES[path.extname(abs).toLowerCase()];
  if (!type || !fs.existsSync(abs) || !fs.statSync(abs).isFile()) return null;
  return `data:${type};base64,${fs.readFileSync(abs).toString("base64")}`;
}

export function isSupportedImage(file) {
  return !!IMAGE_TYPES[path.extname(String(file)).toLowerCase()];
}

/* 讀 PNG 寬高（IHDR） */
export function pngSize(buffer) {
  if (buffer.length < 24 || buffer.readUInt32BE(12) !== 0x49484452) return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

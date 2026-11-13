# a11y-landmarks

**無障礙定位點（導盲磚）注入器** — 掃描目標專案，依 WCAG 2.2 AA 自動注入 accesskey u/c/z 定位點與語意 HTML landmark。

## 快速使用

```
/a11y-landmarks /path/to/project
/a11y-landmarks /path/to/project --dry-run
```

## 注入內容

- 三個 accesskey 錨點：`u`（上方選單）、`c`（主要內容）、`z`（頁尾）
- 語意 HTML：`<header>`、`<main id="main-content">`、`<nav>`、`<footer>`
- `visually-hidden` + `.accesskey:focus` CSS（若尚未定義）
- Sitemap 頁無障礙快速鍵說明段落（若 Sitemap 存在）

## 支援的專案類型

- 靜態 HTML
- Vue 3（`App.vue` / Layout 元件）
- Nunjucks / Jinja2 / Handlebars 模板

詳細說明見 [SKILL.md](./SKILL.md)。

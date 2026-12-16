# figma-token-sync — Figma Token 同步

Figma 中的色彩、間距、字型更新後，同步到專案的 tokens.css，讓 AI 生成的程式碼自動引用設計規範。

## 什麼時候用

Figma 裡的 Token 有更新時，或新專案第一次設定時。

## 給什麼材料

- 從 Figma Tokens Studio 匯出的 JSON 檔（W3C DTCG 格式）

## 在 Copilot 裡說什麼

```
請協助同步 Figma Token 到 tokens.css
[貼上 tokens.json 內容]
```

## 會拿到什麼

更新後的 tokens.css，所有色彩、間距、字型轉為 CSS Custom Properties。

Pencil AI 生成程式碼時，不知道你在 Figma 定義的顏色、間距、字型規範，導致產出 hardcode 的 `#3366ff`、`16px` 等無法維護的值。

本 Skill 建立一條橋樑：

```
Figma Tokens Studio
  → tokens.json
    → tokens.css（CSS Custom Properties）
      → Pencil Variables Panel
        → AI 生成 code 時自動引用 var(--*)
```

## 使用前提

在開始之前，確認以下 Figma 設定：

1. **Tokens Studio 插件已安裝**
2. **Token Format 設為 W3C DTCG**（插件 → Settings）
3. **Token 命名遵守三層規範**（見 SKILL.md）

## 快速上手

```bash
# Step 1：安裝 Style Dictionary 與 sd-transforms
npm install -D style-dictionary @tokens-studio/sd-transforms

# Step 2：從 Figma 匯出 tokens.json
# Tokens Studio 插件 → Export → JSON（W3C DTCG 格式）
# 儲存至 tokens.json（專案根目錄）

# Step 3：執行轉換
npx style-dictionary build --config skills/figma-token-sync/config/style-dictionary.config.js

# Step 4：同步 Pencil Variables
# 在 Pencil 的 AI chat 輸入：
# "Sync Pencil variables from src/styles/tokens.css"
```

## 目錄說明

```
skills/figma-token-sync/
├── SKILL.md                     # 完整工作流程與使用規範
├── README.md                    # 本文件
├── SETUP-FOR-OTHER-PROJECTS.md  # 複用到其他專案的指引
├── config/
│   └── style-dictionary.config.js  # Style Dictionary 轉換設定
└── templates/
    └── tokens-template.css      # tokens.css 命名範本
```

## 與其他 Skill 的執行順序

```
figma-token-sync  →  a11y  →  defensive-design
（先同步 token）     （再做無障礙審查）  （最後做 UI 韌性審查）
```

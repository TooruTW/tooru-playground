/**
 * Style Dictionary 設定檔
 * 將 Figma Tokens Studio（W3C DTCG 格式）的 tokens.json
 * 轉換為 tokens.css（CSS Custom Properties）
 *
 * 使用方式：
 *   npx style-dictionary build --config skills/figma-token-sync/config/style-dictionary.config.js
 *
 * 依賴：
 *   npm install -D style-dictionary @tokens-studio/sd-transforms
 */

const { register, transforms } = require("@tokens-studio/sd-transforms");
const StyleDictionary = require("style-dictionary");

// 註冊 Tokens Studio 的 transforms（處理 DTCG 格式、dimension 單位轉換等）
register(StyleDictionary);

module.exports = {
  source: ["tokens.json"],

  preprocessors: ["tokens-studio"],

  platforms: {
    // ─── 輸出 1：CSS Custom Properties（tokens.css）───
    css: {
      transformGroup: "tokens-studio",
      transforms: [
        ...transforms,
        "name/kebab", // 確保變數名為 kebab-case（小寫 + 連字號）
      ],
      buildPath: "src/styles/",
      files: [
        {
          destination: "tokens.css",
          format: "css/variables",
          options: {
            outputReferences: false, // 輸出解析後的實際值，非 token 參照
            selector: ":root",
          },
        },
      ],
    },

    // ─── 輸出 2（可選）：Tailwind 相容的 JS token 檔 ───
    // 若專案使用 Tailwind CSS，取消以下註解
    // tailwind: {
    //   transformGroup: 'tokens-studio',
    //   buildPath: 'src/styles/',
    //   files: [
    //     {
    //       destination: 'tailwind.tokens.js',
    //       format: 'javascript/module-flat',
    //     },
    //   ],
    // },
  },
};

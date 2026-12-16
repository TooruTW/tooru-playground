import js from "@eslint/js";
import globals from "globals";

// 只啟用 recommended；scan/ 內有 page.evaluate 的瀏覽器端程式碼，故同時開 node 與 browser globals
export default [
    js.configs.recommended,
    {
        languageOptions: {
            globals: {
                ...globals.node,
                ...globals.browser,
            },
        },
        rules: {
            // 底線前綴的參數是為了維持呼叫介面一致而保留，刻意不使用
            "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
        },
    },
];

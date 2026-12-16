/**
 * registry.js
 * 全庫結構性知識的單一登錄處。
 *
 * 為什麼要有這個檔：先前 agent 分類、skill 豁免、adapter 清單、OPSX alias
 * 這些「字面名單」分散在 validate-agents / validate-designvault /
 * validate-platform-adapters / generate-workflow 各自的 const 裡，
 * 新增一個特殊 agent 要記得同時改三到四支 script，漏改的那支會靜默放行。
 *
 * 新增或改名 agent / skill / adapter 時，只改本檔。
 */

import { DIR_NAMES } from "./paths.js";

// ── Agent 分類 ────────────────────────────────────────────

/** 輔助 agent：不屬 dola 工作流，可不登錄 HIERARCHY */
export const AUXILIARY_AGENTS = new Set([
  "primevue-assistant", // 獨立 PrimeVue 專家
]);

/** 路由型 agent：只做分流，不是核心執行層，不要求 0/1 驗收與 handoff 回 dola */
export const ROUTER_AGENTS = new Set([
  "html-generator", // HTML 需求分流入口
  "fork-verifier", // 背景驗證
]);

/** frontmatter 不要求 model 欄位的 agent（非 AI model 調度，例如純 MCP 工具） */
export const AGENTS_WITHOUT_MODEL = new Set();

/**
 * Layer 1 agent——HIERARCHY.md 主架構圖中掛在 dola 底下那一層。
 *
 * demo-html-generator 與 project-html-extender 不在此列：它們是 html-generator
 * 底下的 Layer 2 執行者，html-generator 分流給它們是既有設計，不是 Layer1 互連。
 */
export const LAYER1_AGENTS = new Set([
  "la-design",
  "html-generator",
  "la-planning",
  "la-implementer",
  "la-quality",
]);

/**
 * HIERARCHY.md 硬規則「Layer 1 之間不得直接 handoff」的唯一例外白名單。
 *
 * 為什麼需要這份：稽核發現該硬規則零機械保障——la-implementer.agent.md 的
 * frontmatter handoffs 只宣告 dola，唯一例外只寫在 la-implementer/
 * WORKFLOW-CONTRACT.md 的散文裡，validator 完全看不到這條 edge。任何人新增
 * 違規的 Layer1→Layer1 都不會在 commit 時被擋下，只會在跑出錯誤路由時才發現。
 *
 * `documentedIn` 讓 validator 反向確認白名單本身沒有偷偷長大：每一筆都必須
 * 在 HIERARCHY.md 找得到對應敘述，否則白名單就成了繞過硬規則的後門。
 */
export const LAYER1_HANDOFF_ALLOWLIST = [
  {
    from: "la-implementer",
    to: "la-quality",
    condition: "a11y_mode: fix",
    documentedIn: ".github/agents/HIERARCHY.md",
  },
];

// ── Skill 分類 ────────────────────────────────────────────

/** 不是 skill 的 meta 目錄 */
export const SKILL_SKIP_DIRS = new Set(["_core", "_project", "_shared"]);

/** 豁免 SKILL.md 要求（子技能集合，由 agent 直接調度子 skill） */
export const SKILL_EXEMPT_NO_SKILL_MD = new Set(["primevue"]);

/**
 * primevue 子技能目錄名稱。
 *
 * 父目錄 primevue 本身豁免頂層 SKILL.md（見 SKILL_EXEMPT_NO_SKILL_MD），
 * 但這只表示「primevue 不是單一 skill」，底下每個子目錄仍是可被
 * primevue-assistant 獨立呼叫的 skill，理應符合 SKILL-FORMAT.md 全部要求。
 * getSkillDirs() 只回傳頂層目錄，看不到這裡，需要單獨登錄後掃描。
 */
export const PRIMEVUE_SUB_SKILLS = [
  "improve-checklist",
  "lookup-primevue",
  "preset-create",
  "preset-update",
  "theme-inspector",
];

/** 內嵌指令書型：行數豁免，改檢查 Validation checklist */
export const SKILL_INLINE_MANUAL = new Set([
  "figma-audit-design-system",
  "figma-extract-design-system",
]);

/** _core/ 下允許存在的既有檔案（防第六份標準文件增生） */
export const CORE_ALLOWED_FILES = new Set([
  "SKILL-TEMPLATE.md",
  "SKILL-WRITING-GUIDE.md",
  "SKILL-INVOCATION.md",
  "SKILL-METADATA-STANDARD.md",
  "README.md",
  "COMMON-SETUP-GUIDE.md",
]);

export const SKILL_MAX_LINES = 50;

/**
 * Codex 原生 skill：不是由 .github/skills/ canonical skill 產生的 adapter。
 * 新增 Codex-only skill 時必須在這裡明確登錄，避免孤兒入口靜默出現。
 */
export const CODEX_NATIVE_SKILLS = new Set([
  "designvault-constraints",
  "dola",
  "dola-lite",
  "playwright-cli",
  "quick-tunnel",
]);

/** OpenSpec CLI 產生的完整 Codex 入口，與 canonical skill 做 mirror 而非薄轉接。 */
export const CODEX_GENERATED_SKILLS = new Set([
  "openspec-apply-change",
  "openspec-archive-change",
  "openspec-explore",
  "openspec-propose",
]);

/**
 * Claude skill 入口的 ownership 登錄。
 *
 * claude-only：只供 Claude Code 使用，不要求 Codex adapter。目前無條目
 * （2026-09-04 裁決不採用 skill-forge，移除 create-skill/eval-skill/init-eval-infra 後淨空）。
 * platform-adapter：Claude 入口轉接到跨平台 canonical 契約。
 * mirrored：Claude 與 Codex 兩側必須保持檔案鏡射一致。
 */
export const CLAUDE_SKILL_REGISTRY = new Map([
  ["dola", { kind: "platform-adapter" }],
  ["dola-lite", { kind: "platform-adapter" }],
  ["extract-to-lcpack", { kind: "platform-adapter" }],
  ["icon-generator", { kind: "platform-adapter" }],
  ["playwright-cli", { kind: "mirrored" }],
  ["quick-tunnel", { kind: "mirrored" }],
]);

/** OPSX slash-command alias → 實際 skill 目錄名 */
export const OPSX_ALIASES = new Map([
  ["opsx:propose", "openspec-propose"],
  ["opsx:apply", "openspec-apply-change"],
  ["opsx:archive", "openspec-archive-change"],
  ["opsx:explore", "openspec-explore"],
]);

// ── 平台 adapter ──────────────────────────────────────────

export const ADAPTERS = [
  { path: "AGENTS.md", name: "Codex adapter" },
  { path: "CLAUDE.md", name: "Claude adapter" },
  { path: "GEMINI.md", name: "Gemini adapter" },
  { path: ".agents/agents.md", name: "Antigravity adapter" },
  { path: ".github/copilot-instructions.md", name: "Copilot adapter" },
];

export const ADAPTER_REQUIRED_REFERENCES = [
  ".github/AI-MANIFEST.md",
  ".github/AI-RULES.md",
  ".github/agents/HIERARCHY.md",
  `${DIR_NAMES.skills}/README.md`,
];

/** 各使用介面的 Dola 原生入口；只允許一份 canonical 執行契約。 */
export const DOLA_NATIVE_ENTRIES = [
  {
    path: ".agents/skills/dola/SKILL.md",
    name: "Codex App / CLI / VS Code",
    requiredReferences: [
      ".github/agents/dola/ROUTING-CONTRACT.md",
      ".github/agents/dola/CALLBACK-MATRIX.md",
      "SKILL-DETAIL.md",
    ],
    requiredMarkers: ["$dola", "inline-fallback", "不得只報告路由", "ask-user"],
  },
  {
    path: ".claude/skills/dola/SKILL.md",
    name: "Claude Code CLI / VS Code",
    requiredReferences: [".agents/skills/dola/SKILL.md"],
    requiredMarkers: ["inline fallback", "不得只報告路由"],
  },
  {
    path: ".github/prompts/dola.prompt.md",
    name: "GitHub Copilot / VS Code prompt",
    requiredReferences: [".agents/skills/dola/SKILL.md"],
    requiredMarkers: ["inline fallback", "不得只報告路由"],
  },
  {
    path: ".agents/workflows/dola.md",
    name: "Antigravity IDE / CLI workflow",
    requiredReferences: [
      ".agents/agents.md",
      ".agents/skills/dola/SKILL.md",
    ],
    requiredMarkers: ["/dola", "inline fallback", "不得只報告路由"],
  },
  // Gemini 沒有原生 skill / slash command 註冊機制，入口就是 adapter 本體那段
  // 「直接載入 canonical skill」的指示。稽核發現 GEMINI.md 曾寫「先走 /dola」
  // 卻沒有任何檔案指向，而本清單當時不含 Gemini，所以 validate:platforms 全綠
  // 也攔不到——入口缺失必須有對應條目才會被檢查看見。
  {
    path: "GEMINI.md",
    name: "Gemini / Gemini CLI",
    requiredReferences: [
      ".agents/skills/dola/SKILL.md",
      ".agents/skills/dola-lite/SKILL.md",
    ],
    requiredMarkers: ["inline-fallback", "不得只報告路由"],
  },
];

/**
 * 各使用介面的 dola-lite 入口。
 *
 * 與 DOLA_NATIVE_ENTRIES 分開，因為 dola-lite 是低成本 intake，
 * 不承載「派發／等待回呼／續跑到終態」的長跑契約，requiredMarkers 不同。
 * 稽核發現 /dola-lite 曾被 20 個檔案引用卻沒有任何平台註冊點，
 * 全平台都無法觸發，而當時沒有任何檢查涵蓋它。
 */
export const DOLA_LITE_NATIVE_ENTRIES = [
  {
    path: ".agents/skills/dola-lite/SKILL.md",
    name: "Codex / Gemini canonical dola-lite",
    requiredReferences: [".github/agents/dola-lite.agent.md"],
    requiredMarkers: ["Design Triage Packet", "fast-path-hit", "ask-user"],
  },
  {
    path: ".claude/skills/dola-lite/SKILL.md",
    name: "Claude Code CLI / 桌面 app / VS Code",
    requiredReferences: [".agents/skills/dola-lite/SKILL.md"],
    requiredMarkers: ["Design Triage Packet"],
  },
];

/** adapter 內不得出現的規則複寫特徵 */
export const ADAPTER_BANNED_PATTERNS = [
  /Frontend Framework/i,
  /Build Tool/i,
  /CSS Framework/i,
  /UI Component Library/i,
  /Accessibility Standard/i,
  /status:\s*pass\s*\|\s*needs-revision\s*\|\s*fail/i,
  /task:\s*<任務類型>/i,
  /mode:\s*<執行模式>/i,
  // 多段式路由鏈敘述（≥2 個箭頭＝≥3 節點），如「dola -> html-generator -> demo-html-generator」。
  // 這是 copilot-instructions.md 反向路由分叉的形狀——adapter 複述完整路由鏈本身就是分叉風險，
  // 即使當下內容碰巧與 canonical 一致，未來 canonical 改了也不會同步改到這裡。
  // 純指向句（如「路由規則見 HIERARCHY.md」）沒有箭頭鏈，不會誤觸。
  // 同時涵蓋 ASCII `->` 與全形 `→`，避免只擋一種箭頭寫法就被繞過。
  /([a-z][a-z0-9-]*\s*(?:->|→)\s*){2,}[a-z][a-z0-9-]*/i,
];

export const ADAPTER_MAX_LINES = 80;

/**
 * 未登記 adapter 偵測：ADAPTERS 只驗「已登記的」，這組常數補「該登記
 * 而沒登記的」——新平台入口檔若沒進 ADAPTERS，就不會被 core 生成與
 * 薄入口驗證涵蓋，等於治理外的分叉規則。
 */
export const ADAPTER_SCAN_DIRS = ["", ".github", ".agents"];
export const ADAPTER_FILENAME_PATTERNS = [
  // 各家 coding agent 的慣例入口檔名
  /^(CLAUDE|AGENTS|GEMINI|QWEN|GROK|CODEX|COPILOT)\.md$/i,
  /^copilot-instructions\.md$/i,
  /^\.(cursorrules|clinerules|windsurfrules)$/,
];
/** .md 檔 frontmatter 自述為 platform adapter 時，同樣必須登記 */
export const ADAPTER_FRONTMATTER_MARK = /^type:\s*Platform Adapter\s*$/m;

// ── 啟動順序必讀文件行數 ratchet ─────────────────────────────

/**
 * 啟動順序五份必讀文件的行數上限。
 *
 * 裁決見 openspec/changes/governance-consistency-gate/design.md
 * 「行數上限裁決」表格，此處直接抄錄，調高上限需先更新該表並附理由，
 * 不得只改這裡的數字。
 *
 * 只涵蓋無條件成本的入場稅文件。明確排除 HANDOFF-TEMPLATES.md、
 * CALLBACK-MATRIX.md、ROUTING-CONTRACT.md——這三份都有條件式載入
 * 註記（分別只在「實際派發」「收到回呼」「dola-lite 快路徑未命中」
 * 時才讀取），對它們設行數上限會懲罰正確的分層設計：把細節下放到
 * 按需讀取的子檔，本來就是 AI-MANIFEST.md 第 7 節最小讀取原則要的
 * 結果。比照既有 SKILL_MAX_LINES 的作法，但這組上限逐檔不同，用
 * Map 而非單一常數。
 */
export const STARTUP_DOC_MAX_LINES = new Map([
  [".github/AI-MANIFEST.md", 100],
  [".github/AI-RULES.md", 40],
  [".agents/skills/designvault-constraints/SKILL.md", 60],
  [".github/agents/HIERARCHY.md", 100],
  [`${DIR_NAMES.skills}/README.md`, 100],
]);

/**
 * 觸發行數上限 fail 時，指出「應下放到哪一份細節檔」——每份文件的正確
 * 卸載目標不同，籠統建議（如一律指向 HIERARCHY-DETAIL.md）會誤導人去改
 * 不相關的檔案。
 */
export const STARTUP_DOC_OFFLOAD_HINT = new Map([
  [
    ".github/AI-MANIFEST.md",
    "把細節下放到對應主題的既有 DETAIL/CONTRACT 檔（如 dola/ROUTING-CONTRACT.md、dola/RESUME-CONTRACT.md、dola/DESIGN-CONTROL-PACKET.md），本檔只留權威來源順序與硬規則本體",
  ],
  [
    ".github/AI-RULES.md",
    `把細節下放到 ${DIR_NAMES.skills}/ponytail/SKILL-DETAIL.md 或對應 skill 自己的 SKILL-DETAIL.md，本檔只留最小摘要與連結`,
  ],
  [
    ".agents/skills/designvault-constraints/SKILL.md",
    `把細節下放到對應主題的 skill（如 ${DIR_NAMES.skills}/tailwind-arbitrary-values/SKILL-DETAIL.md），本檔只留硬性約束清單本體`,
  ],
  [
    ".github/agents/HIERARCHY.md",
    "把細節下放到 .github/agents/HIERARCHY-DETAIL.md，本檔只留主架構與硬規則",
  ],
  [
    `${DIR_NAMES.skills}/README.md`,
    "把細節下放到各 skill 自己的 SKILL.md / SKILL-DETAIL.md，本檔只留索引",
  ],
]);

// ── 治理必備檔案 ──────────────────────────────────────────

export const GOVERNANCE_REQUIRED_FILES = [
  ".github/AI-MANIFEST.md",
  ".github/AI-RULES.md",
  ".github/agents/HIERARCHY.md",
  ".github/agents/dola-lite.agent.md",
  ".github/agents/dola/DESIGN-CONTROL-PACKET.md",
  ".github/agents/dola/routing-test-cases.md",
  `${DIR_NAMES.skills}/test-strategy/SKILL.md`,
  `${DIR_NAMES.skills}/test-strategy/SKILL-DETAIL.md`,
  "ROADMAP.md",
  "CHANGELOG.md",
];

export const ADMIN_HTML_REQUIRED_FILES = [
  `${DIR_NAMES.skills}/admin-html-generator-kit/SKILL.md`,
  `${DIR_NAMES.skills}/admin-html-generator-kit/generated/base-template.html`,
  `${DIR_NAMES.skills}/admin-html-generator-kit/generated/design-tokens.css`,
  `${DIR_NAMES.skills}/admin-html-generator-kit/generated/admin-html-generation-spec.md`,
  `${DIR_NAMES.skills}/admin-html-generator-kit/generated/sa-one-click-prompt.md`,
];

/** admin 公版 HTML 必須具備的 shell 結構標記 */
export const ADMIN_HTML_SHELL_MARKERS = ["sidebar", "topbar", "app-main"];

// ── WORKFLOW.html 顯示用 metadata ─────────────────────────

export const WORKFLOW_AGENT_META = {
  "dola-lite": { color: "ag-teal", displayName: "低成本需求初判（前置入口）" },
  dola: { color: "ag-blue", displayName: "主調度者（L0）" },
  "la-design": { color: "ag-purple", displayName: "設計規劃與審查（L1）" },
  "demo-html-generator": {
    color: "ag-yellow",
    displayName: "標案 HTML 生成（L1）",
  },
  "project-html-extender": {
    color: "ag-red",
    displayName: "既有頁面延伸（L1）",
  },
  "la-planning": { color: "ag-teal", displayName: "任務拆解（L1，中立）" },
  "la-implementer": { color: "ag-orange", displayName: "程式碼實作（L1）" },
  "la-quality": { color: "ag-green", displayName: "品質把關（L1）" },
  "fork-verifier": { color: "ag-blue", displayName: "非同步背景驗證（背景）" },
  "html-generator": { color: "ag-blue", displayName: "HTML 需求路由（L1）" },
  "primevue-assistant": {
    color: "ag-red",
    displayName: "PrimeVue 4 專家輔助（輔助）",
  },
};

/** Roster 卡片排除（純路由 agent，不是執行層） */
export const WORKFLOW_ROSTER_EXCLUDE = new Set(["html-generator"]);

/** Layer 2 清單排除 */
export const WORKFLOW_LAYER2_EXCLUDE = new Set(["html-generator"]);

export const WORKFLOW_CATEGORY_LAYER = {
  前置入口: "前置入口",
  主調度: "L0",
  核心: "L1",
  "HTML 執行": "L1",
  背景: "背景",
  輔助: "輔助",
};

export const WORKFLOW_SKILL_CATEGORY_COLORS = {
  常用: "ag-blue",
  "設計與 Figma": "ag-purple",
  品質與無障礙: "ag-green",
  文件與研究: "ag-yellow",
  OpenSpec: "ag-teal",
  "專用 / Legacy": "ag-red",
};

/**
 * 技術棧速查表的顯示註記。
 * 技術名稱與版本號一律從 owner 檔（designvault-constraints）讀出，
 * 本表只提供人看的補充說明，不得放版本號。
 */
export const STACK_ROW_NOTES = {
  "Frontend Framework": "Composition API、<script setup>",
  "CSS Framework": "色彩用 var(--color-*)，不寫死 HEX",
  "Accessibility Standard": "台灣無障礙規範同步適用",
};

/** 技術棧速查表的類別顯示名（比 owner 檔的欄位名短） */
export const STACK_ROW_LABELS = {
  "UI Component Library": "UI Component",
  "Accessibility Standard": "Accessibility",
};

// ── 事實所有權（Phase A 核心）──────────────────────────────

/**
 * 每個「事實」只能有一個檔案寫出字面值，其餘檔案必須引用。
 *
 * 為什麼需要機械檢查：2026-07-30 的 Tailwind v3→v4 遷移只改了
 * openspec/specs，執行鏈 7 處字面副本全留在 v3，la-quality 於是拿
 * v3 清單去驗照 v4 寫成的產出。根因是 openspec/specs/tech-stack/spec.md
 * 指向 openspec/config.yaml 這個「從未包含技術棧欄位」的空來源。
 * 補值不能防止再犯，唯一能防的是讓副本本身無法通過 commit。
 *
 * scope 只涵蓋「規範層」——agent contract、openspec/specs、_project 影本。
 * 刻意不涵蓋 design-rules / design-system-foundations / figma-token-sync
 * 這類教材與 token 產物：列舉允許值就是它們的職責，把它們改成指標會
 * 把 skill 內容掏空。
 */
export const FACT_OWNERSHIP = [
  {
    id: "tech-stack-version",
    label: "技術棧版本號",
    owner: ".agents/skills/designvault-constraints/SKILL.md",
    pattern: /Tailwind(?:\s+CSS)?\s+v?\d/i,
    scope: [".github/agents/", `${DIR_NAMES.skills}/`, "openspec/specs/"],
    allow: [
      {
        path: `${DIR_NAMES.skills}/a11y/scan/references/contrast.md`,
        reason: "描述 scanner 實際解析的 utility 語法，非規範宣告",
      },
    ],
  },
  {
    id: "design-token-radius",
    label: "圓角允許值",
    owner: ".agents/skills/designvault-constraints/SKILL.md",
    pattern: /9999px/,
    scope: [
      ".github/agents/",
      `${DIR_NAMES.skills}/_project/`,
      "openspec/specs/",
    ],
    allow: [],
  },
  {
    id: "tailwind-arbitrary-class",
    label: "Tailwind arbitrary value 四類分類定義",
    owner: `${DIR_NAMES.skills}/tailwind-arbitrary-values/SKILL-DETAIL.md`,
    // 為什麼需要這條：分類是「該替換／該建 token／該保留／該人工確認」的
    // 判斷基準，同時被生成時規則與稽核流程引用。一旦被複寫，兩份就會各自
    // 演化——A 類門檻鬆掉一次，就會有人把 w-[350px] 換成 w-80 而跑版。
    //
    // pattern 鎖 A 類門檻的字面敘述，不鎖分類代號或標籤。spec 必須能寫出
    // 「A（可安全替換成標準 utility）」這種標籤才讀得懂，那是命名不是定義；
    // 真正不能有第二份的是「什麼條件下才算安全」。四類中只有 A 會導致
    // 破壞性修改，因此把機械檢查押在它的門檻上。
    pattern: /computed value 完全一致/,
    scope: [".github/agents/", `${DIR_NAMES.skills}/`, "openspec/specs/"],
    allow: [],
  },
  {
    id: "callback-next-hint-enum",
    label: "next-hint 限定語彙",
    owner: ".github/agents/HIERARCHY.md",
    pattern: /verify_done/,
    scope: [".github/agents/", `${DIR_NAMES.skills}/`, "openspec/specs/"],
    // 只放行兩個「實際會被執行」的契約檔：verifier 通過時要原樣輸出的終態
    // 信號格式範本、dola 判讀該信號的對照列。換成指標會讓契約失去可執行性；
    // 其餘檔案（agent.md、HIERARCHY-DETAIL.md、spec）一律寫「終態信號」，
    // 不寫字面值。
    allow: [
      {
        path: ".github/agents/fork-verifier/WORKFLOW-CONTRACT.md",
        reason:
          "verifier 通過時要實際輸出的終態信號格式範本，不是列舉複述；換成指標會讓 LLM 契約失去可執行性",
      },
      {
        path: ".github/agents/dola/CALLBACK-MATRIX.md",
        reason:
          "dola 實際判讀的回呼訊號對照列，不是列舉複述；換成指標會讓回呼處理表失去可執行性",
      },
    ],
  },
  {
    id: "callback-status-triple",
    label: "回呼 status 三態列舉",
    owner: ".github/agents/HIERARCHY.md",
    pattern: /pass\s*\|\s*needs-revision\s*\|\s*fail/,
    // 只管 spec 層。agent contract 內的 `status: pass | needs-revision | fail`
    // 是該 agent 要實際輸出的格式範本，不是規則複述——換成指標會讓 LLM
    // 契約失去可執行性。spec 再宣告一次才是重複權威。
    scope: ["openspec/specs/"],
    allow: [],
  },
  {
    id: "agent-thinking-table",
    label: "per-agent thinking 等級表",
    owner: ".github/agents/HIERARCHY.md",
    // 要求同一個表頭列同時出現 Agent 欄與 thinking 欄，才算「每個 agent 的
    // thinking 等級表」。HIERARCHY-DETAIL.md 的 invocation mode × thinking 表
    // 沒有 Agent 欄，是另一張表，不在此列。
    pattern: /\|[^\n]*\bAgent\b[^\n]*\|[^\n]*thinking/i,
    scope: [".github/agents/", "openspec/specs/"],
    allow: [],
  },
  {
    id: "output-path-default",
    label: "outputPath 唯一預設值與未指定時的行為",
    owner: ".github/agents/dola/ROUTING-CONTRACT.md",
    // 這是「行為描述型事實」而非單純字面值：三份文件曾對同一個標案 HTML
    // 派發流程給出三種互斥的 outputPath 預設值與行為（必填強制詢問 vs.
    // 不傳靜默套預設 vs. 詢問另一個路徑），且六支既有驗證器全部綠燈——
    // 因為它們只鎖版本號、token 名這類字面值，沒有規則涵蓋「同一行為
    // 用不同措辭在多處重複描述」這種漂移。
    //
    // pattern 鎖「output/demo/{YYYY-MM-DD}/ 後面不緊跟 { 」，用意是只
    // 抓「這是預設目錄」的行為敘述，放行 project-html-extender.agent.md
    // 與 demo-html-generator.agent.md 的 artifact: 回呼範例——那兩處寫的
    // 是 output/demo/{YYYY-MM-DD}/{page-name}.html 完整檔案路徑範本，
    // 是回呼訊號的既有慣例，不是規則複述。
    pattern: /output\/demo\/\{YYYY-MM-DD\}\/(?!\{)/,
    scope: [
      ".github/agents/",
      `${DIR_NAMES.skills}/`,
      ".agents/skills/",
      "AGENTS.md",
      "CLAUDE.md",
      "GEMINI.md",
      ".agents/agents.md",
      ".github/copilot-instructions.md",
    ],
    allow: [],
  },
  {
    id: "html-generator-skip-condition",
    label: "何時跳過 html-generator 的判別條件",
    owner: ".github/agents/dola/ROUTING-CONTRACT.md",
    // 為什麼需要這條：openspec/specs/dola-routing-table/spec.md 的
    // 「快路徑與非快路徑的判別條件被複寫」Scenario 明文宣稱此情境
    // SHALL 由 validate:facts 回報失敗，但稽核發現 FACT_OWNERSHIP 從來
    // 沒有對應條目——唯一相關的 output-path-default 只管 outputPath 預設值，
    // 不管「何時跳過」。那條 spec 要求因此形同虛設：copilot-instructions.md
    // 曾寫出反向的無條件路由鏈，六支驗證器全綠。
    //
    // pattern 鎖「跳過／不經過 html-generator」這個行為敘述本身，不鎖
    // agent 名稱——單純提到 html-generator 是正常引用，只有把「什麼情況
    // 下略過它」再寫一份才是分叉來源。
    pattern: /(?:跳過|不經過)\s*`?html-generator/,
    // 不含 openspec/specs/：spec 層是需求定義層，該能力的 Scenario 本來就
    // 要寫出這個判別條件，把 spec 納入等於要求它不能陳述自己的需求。
    // 真正的分叉風險在執行鏈與 adapter——那是 copilot-instructions.md
    // 實際出事的位置。
    scope: [
      ".github/agents/",
      `${DIR_NAMES.skills}/`,
      ".agents/skills/",
      "AGENTS.md",
      "CLAUDE.md",
      "GEMINI.md",
      ".agents/agents.md",
      ".github/copilot-instructions.md",
    ],
    allow: [
      {
        path: ".github/agents/dola/HANDOFF-TEMPLATES.md",
        reason:
          "payload 樣板內的註解，說明這份樣板本身要送去哪，不是重新定義判別條件",
      },
      {
        path: ".github/agents/HIERARCHY-DETAIL.md",
        reason:
          "說明標案快路徑樣板為何沒有 target 欄位，附帶提及跳過行為；主張的是欄位適用性，非路由判別條件",
      },
      {
        path: ".github/agents/dola-lite.agent.md",
        reason:
          "Step 0 快路徑表由 e2e/generate-doc-blocks.js 從本規則的 owner 檔機械生成同步（FASTPATH-TABLE marker），不是人工複寫；drift 由 check-doc-blocks 擋，不需要事實所有權再管一次",
      },
    ],
  },
];

/**
 * 事實所有權檢查掃描的副檔名。
 * .html 不納入——WORKFLOW.html 的技術棧表格已改為 AUTO 生成段落，
 * 值來自 owner 檔，不是人工副本。
 */
export const FACT_SCAN_EXTENSION_RE = /\.md$/i;

// ── 文件路徑引用檢查 ──────────────────────────────────────

/**
 * 會被檢查「提到的路徑是否真的存在」的文件。
 * README.md 曾長期宣稱有 tools/ 與 e2e/_lib/ 兩個目錄而實際不存在，
 * 沒有任何 validator 抓得到。
 */
export const DOC_PATH_SCAN_TARGETS = [
  "README.md",
  ".github/README.md",
  "docs/local-validation.md",
  "docs/team-onboarding.md",
];

/**
 * 路徑存在性檢查的忽略樣式：範例值、佔位符、外部路徑。
 * 這些出現在文件裡是說明用途，不是對本 repo 檔案的引用。
 */
export const DOC_PATH_IGNORE_PATTERNS = [
  /^https?:/i,
  // 省略 scheme 的網址，如 `claude.ai/code`：第一段是 hostname 而非目錄
  /^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,6}\//i,
  /[<>{}*]/, // 佔位符或 glob，如 <path>/SKILL.md、.github/skills/*/
  /^~/,
  /^\$/,
  /^npm /,
  /^node /,
  // gitignored 執行期產物：clone 後未 npm install 時不存在，CI 也不安裝
  /^node_modules\/?$/,
  // 同上類：執行痕跡要等 hook 在真實 session 觸發過才存在，全新 clone 與 CI 上必然缺席
  /^\.trace\//,
  /^git /,
  /^pnpm /,
  /^var\(/,
];

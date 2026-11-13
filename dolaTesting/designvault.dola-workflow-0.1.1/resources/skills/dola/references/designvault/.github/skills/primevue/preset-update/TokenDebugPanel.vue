<script setup>
import { ref, computed } from "vue";
import { primitive, semantic } from "../../backStage/tokens.js"; // ← 根據專案路徑調整

// ── Token 引用解析 ────────────────────────────────────────────────────────────
function resolveRef(value, context = semantic, depth = 0) {
    if (depth > 10 || typeof value !== "string") return value;
    const match = value.match(/^\{(.+)\}$/);
    if (!match) return value;
    const parts = match[1].split(".");
    let resolved = context;
    for (const part of parts) {
        if (resolved == null || typeof resolved !== "object") return null;
        resolved = resolved[part];
    }
    return typeof resolved === "string" ? resolveRef(resolved, context, depth + 1) : resolved;
}

// ── 色彩群組（semantic 頂層，含 hex 值的物件，排除 colorScheme）──────────────
function isColorGroup(obj) {
    if (typeof obj !== "object" || obj === null || Array.isArray(obj)) return false;
    return Object.values(obj).some((v) => typeof v === "string" && /^#/.test(v));
}

const colorGroups = computed(() => {
    const NON_COLOR_KEYS = ["colorScheme", "focusRing", "shadow"];
    return Object.entries(semantic)
        .filter(([key, val]) => !NON_COLOR_KEYS.includes(key) && isColorGroup(val))
        .map(([key, shades]) => ({ key, shades }));
});

// ── colorScheme.light 語意角色 ────────────────────────────────────────────────
const colorSchemeLight = computed(() => {
    const light = semantic.colorScheme?.light ?? {};
    return Object.entries(light).map(([role, obj]) => ({
        role,
        entries: Object.entries(obj ?? {}).map(([k, v]) => ({
            key: k,
            raw: v,
            resolved: typeof v === "string" ? resolveRef(v) : null,
        })),
    }));
});

// ── Broken Refs ───────────────────────────────────────────────────────────────
const brokenRefs = computed(() => {
    const broken = [];
    function walk(obj, path) {
        if (typeof obj !== "object" || obj === null) return;
        for (const [k, v] of Object.entries(obj)) {
            const fullPath = path ? `${path}.${k}` : k;
            if (typeof v === "string" && /^\{.+\}$/.test(v)) {
                const resolved = resolveRef(v);
                if (resolved === null || typeof resolved === "object") {
                    broken.push({ path: fullPath, ref: v });
                }
            } else {
                walk(v, fullPath);
            }
        }
    }
    walk(semantic, "semantic");
    return broken;
});

const open = ref(false);
const activeTab = ref(0);
const tabs = ["色彩群組", "colorScheme.light", "Broken Refs"];
</script>

<template>
    <div class="fixed bottom-4 right-4 z-50 font-mono text-xs">
        <button v-if="!open" @click="open = true" class="bg-gray-900 text-white px-3 py-1.5 rounded-full shadow-lg hover:bg-gray-700 transition">🎨 Token Debug</button>

        <div v-else class="bg-white border border-gray-200 rounded-xl shadow-2xl w-[520px] max-h-[72vh] flex flex-col overflow-hidden">
            <!-- Header -->
            <div class="flex items-center justify-between px-4 py-2 bg-gray-900 text-white rounded-t-xl">
                <span class="font-bold text-sm">Token Debug Panel</span>
                <button @click="open = false" class="text-gray-400 hover:text-white transition">✕</button>
            </div>

            <!-- Tabs -->
            <div class="flex border-b border-gray-200">
                <button
                    v-for="(tab, i) in tabs"
                    :key="i"
                    @click="activeTab = i"
                    :class="['px-4 py-2 text-xs font-medium transition', activeTab === i ? 'border-b-2 border-blue-500 text-blue-600' : 'text-gray-500 hover:text-gray-800']">
                    {{ tab }}
                    <span v-if="i === 2 && brokenRefs.length" class="ml-1 bg-red-500 text-white rounded-full px-1.5 py-0.5">{{ brokenRefs.length }}</span>
                </button>
            </div>

            <!-- Content -->
            <div class="overflow-y-auto p-4 space-y-4">
                <!-- Tab 0: 色彩群組 -->
                <template v-if="activeTab === 0">
                    <div v-for="group in colorGroups" :key="group.key">
                        <div class="text-gray-500 uppercase tracking-wide mb-1">{{ group.key }}</div>
                        <div class="flex flex-wrap gap-1">
                            <div v-for="(hex, shade) in group.shades" :key="shade" :title="`${group.key}.${shade}: ${hex}`" class="flex flex-col items-center gap-0.5">
                                <div class="w-8 h-8 rounded border border-gray-200" :style="{ background: hex }" />
                                <span class="text-gray-400" style="font-size: 9px">{{ shade }}</span>
                            </div>
                        </div>
                    </div>
                </template>

                <!-- Tab 1: colorScheme.light -->
                <template v-if="activeTab === 1">
                    <div v-for="role in colorSchemeLight" :key="role.role">
                        <div class="text-gray-500 uppercase tracking-wide mb-1">{{ role.role }}</div>
                        <div class="space-y-0.5">
                            <div v-for="entry in role.entries" :key="entry.key" class="flex items-center gap-2">
                                <div v-if="entry.resolved && typeof entry.resolved === 'string'" class="w-4 h-4 rounded border border-gray-200 shrink-0" :style="{ background: entry.resolved }" />
                                <div v-else class="w-4 h-4 rounded border border-dashed border-gray-300 shrink-0" />
                                <span class="text-gray-600 w-36 shrink-0">{{ entry.key }}</span>
                                <span class="text-gray-400">{{ entry.raw }}</span>
                                <span v-if="entry.resolved && entry.resolved !== entry.raw" class="text-green-600"> → {{ entry.resolved }} </span>
                            </div>
                        </div>
                    </div>
                </template>

                <!-- Tab 2: Broken Refs -->
                <template v-if="activeTab === 2">
                    <div v-if="!brokenRefs.length" class="text-green-600">✅ 無 broken reference</div>
                    <div v-else class="space-y-1">
                        <div v-for="item in brokenRefs" :key="item.path" class="flex gap-2 text-red-600">
                            <span>❌</span>
                            <span class="text-gray-700">{{ item.path }}</span>
                            <span>{{ item.ref }}</span>
                        </div>
                    </div>
                </template>
            </div>
        </div>
    </div>
</template>

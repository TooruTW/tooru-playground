<script setup>
import { ref } from 'vue'
import FlowDemo from './components/FlowDemo.vue'
import OrgChart from './components/org/OrgChart.vue'

const demos = { org: '組織圖', flow: 'Vue Flow' }
const current = ref('org')
</script>

<template>
  <div class="flex h-screen flex-col">
    <nav class="flex gap-2 border-b border-slate-200 p-2">
      <button
        v-for="(label, key) in demos"
        :key="key"
        class="rounded px-3 py-1 text-sm"
        :class="current === key ? 'bg-slate-800 text-white' : 'text-slate-600 hover:bg-slate-100'"
        @click="current = key"
      >
        {{ label }}
      </button>
    </nav>
    <main class="min-h-0 flex-1 overflow-auto">
      <OrgChart v-if="current === 'org'" />
      <FlowDemo v-else />
    </main>
  </div>
</template>

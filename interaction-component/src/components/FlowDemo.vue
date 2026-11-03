<script setup>
import { ref } from 'vue'
import { VueFlow, useVueFlow } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import { Controls } from '@vue-flow/controls'
import { MiniMap } from '@vue-flow/minimap'

const nodes = ref([
  { id: '1', type: 'input', position: { x: 0, y: 0 }, data: { label: '開始' } },
  { id: '2', position: { x: -120, y: 120 }, data: { label: '步驟 A' } },
  { id: '3', position: { x: 120, y: 120 }, data: { label: '步驟 B' } },
  { id: '4', type: 'output', position: { x: 0, y: 240 }, data: { label: '結束' } },
])

const edges = ref([
  { id: 'e1-2', source: '1', target: '2', animated: true },
  { id: 'e1-3', source: '1', target: '3' },
  { id: 'e2-4', source: '2', target: '4' },
])

const { onConnect, addEdges } = useVueFlow()

onConnect(addEdges)

let nextId = 5

function addNode() {
  const id = String(nextId++)
  nodes.value.push({
    id,
    position: { x: Math.random() * 300 - 150, y: Math.random() * 200 + 300 },
    data: { label: `節點 ${id}` },
  })
}
</script>

<template>
  <div class="relative h-full w-full">
    <VueFlow
      v-model:nodes="nodes"
      v-model:edges="edges"
      fit-view-on-init
    >
      <Background />
      <Controls />
      <MiniMap />
    </VueFlow>

    <button
      class="absolute top-4 left-4 rounded bg-indigo-600 px-3 py-1.5 text-sm text-white shadow hover:bg-indigo-500"
      @click="addNode"
    >
      新增節點
    </button>
  </div>
</template>

<style>
@import '@vue-flow/core/dist/style.css';
@import '@vue-flow/core/dist/theme-default.css';
@import '@vue-flow/controls/dist/style.css';
@import '@vue-flow/minimap/dist/style.css';
</style>

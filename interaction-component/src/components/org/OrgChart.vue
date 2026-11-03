<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import OrgNode from './OrgNode.vue'
import { org } from './orgData'

// Must match mt-8 / gap-y-8 and pl-6 in OrgNode.vue.
const ROW_GAP = 32
const GUTTER = 24

const root = ref(null)
const paths = ref([])
// Changing the svg key remounts it, which restarts the CSS animation.
const replay = ref(0)

function measure(selector, box) {
  const r = root.value.querySelector(selector).getBoundingClientRect()
  return {
    left: r.left - box.left,
    top: r.top - box.top,
    bottom: r.bottom - box.top,
    cx: r.left - box.left + r.width / 2,
  }
}

function groupRows(rects) {
  const rows = []
  for (const r of [...rects].sort((a, b) => a.top - b.top)) {
    const row = rows.at(-1)
    if (row && Math.abs(row[0].top - r.top) < 1) row.push(r)
    else rows.push([r])
  }
  return rows
}

function linesFor(node, box) {
  if (!node.children?.length) return []

  const parent = measure(`[data-org-id="${node.id}"]`, box)
  const rows = groupRows(node.children.map((c) => measure(`[data-org-id="${c.id}"]`, box)))
  const busY = rows.map((row) => row[0].top - ROW_GAP / 2)
  const trunkX = measure(`[data-org-children="${node.id}"]`, box).left + GUTTER / 2
  const wrapped = rows.length > 1

  let d = `M${parent.cx} ${parent.bottom}V${busY[0]}`
  if (wrapped) d += `M${trunkX} ${busY[0]}V${busY.at(-1)}`

  rows.forEach((row, i) => {
    const xs = row.map((r) => r.cx)
    if (wrapped) xs.push(trunkX)
    if (i === 0) xs.push(parent.cx)
    d += `M${Math.min(...xs)} ${busY[i]}H${Math.max(...xs)}`
    for (const r of row) d += `M${r.cx} ${busY[i]}V${r.top}`
  })

  return [d, ...node.children.flatMap((c) => linesFor(c, box))]
}

function draw() {
  paths.value = linesFor(org, root.value.getBoundingClientRect())
}

let observer
onMounted(() => {
  observer = new ResizeObserver(draw)
  observer.observe(root.value)
})
onBeforeUnmount(() => observer.disconnect())
</script>

<template>
  <div
    ref="root"
    class="relative mx-auto w-full max-w-6xl p-6"
  >
    <button
      class="absolute top-2 right-2 z-10 rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-600 hover:bg-slate-50"
      @click="replay++"
    >
      重播動畫
    </button>
    <svg
      :key="replay"
      class="draw-down pointer-events-none absolute inset-0 h-full w-full text-slate-400"
      aria-hidden="true"
    >
      <path
        v-for="(d, i) in paths"
        :key="i"
        :d="d"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
      />
    </svg>
    <OrgNode :node="org" />
  </div>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .draw-down {
    animation: draw-down 1.2s ease-out;
  }
}

@keyframes draw-down {
  from {
    clip-path: inset(0 0 100% 0);
  }
  to {
    clip-path: inset(0);
  }
}
</style>

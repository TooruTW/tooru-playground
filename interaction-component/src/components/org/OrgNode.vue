<script setup>
defineProps({
  node: { type: Object, required: true },
})
</script>

<template>
  <div class="flex flex-col items-center">
    <div
      :data-org-id="node.id"
      class="w-32 rounded-lg border border-slate-300 bg-white px-3 py-2 text-center shadow-sm"
    >
      <p class="font-semibold text-slate-800">
        {{ node.name }}
      </p>
      <p class="text-xs text-slate-500">
        {{ node.title }}
      </p>
    </div>

    <!-- pl-6 leaves a gutter for the trunk line that links wrapped rows -->
    <div
      v-if="node.children?.length"
      :data-org-children="node.id"
      class="mt-8 flex flex-wrap items-start justify-center gap-x-4 gap-y-8 pl-6"
    >
      <OrgNode
        v-for="child in node.children"
        :key="child.id"
        :node="child"
      />
    </div>
  </div>
</template>

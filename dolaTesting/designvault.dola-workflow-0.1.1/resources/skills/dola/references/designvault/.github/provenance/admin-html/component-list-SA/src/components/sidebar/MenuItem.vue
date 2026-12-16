<script setup>
import { computed, ref, watch } from 'vue'
import Accordion from 'primevue/accordion'
import AccordionContent from 'primevue/accordioncontent'
import AccordionHeader from 'primevue/accordionheader'
import AccordionPanel from 'primevue/accordionpanel'
import MenuIcons from './MenuIcons.vue'

const props = defineProps({
  menuArray: {
    type: Array,
    default: () => [],
  },
  currentLevel: {
    type: Number,
    default: 1,
  },
  maxLevel: {
    type: Number,
    default: 3,
  },
  isFolded: {
    type: Boolean,
    default: false,
  },
  activeUrl: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['select', 'expand'])

const openValueArray = ref([])

const visibleMenus = computed(() =>
  props.menuArray.filter((menu) => menu?.isDisplay && menu?.permission),
)

const hasChildren = (menu) =>
  props.currentLevel < props.maxLevel && Array.isArray(menu.children) && menu.children.length > 0

const isLeafActive = (menu) => !!menu.permission?.url && props.activeUrl === menu.permission.url

const handleHeaderClick = () => {
  if (props.isFolded) {
    emit('expand')
  }
}

const handleClick = (menu) => {
  if (hasChildren(menu)) return
  emit('select', menu)
}

watch(
  () => props.isFolded,
  (folded) => {
    if (folded) openValueArray.value = []
  },
)
</script>

<template>
  <Accordion v-model:value="openValueArray" multiple class="menu-list">
    <template v-for="(menu, index) in visibleMenus" :key="menu.id">
      <AccordionPanel v-if="hasChildren(menu)" :value="String(index)">
        <AccordionHeader class="menu-header" @click="handleHeaderClick">
          <span class="menu-label" :class="{ 'menu-label--center': isFolded }">
            <MenuIcons :icon="menu.title" />
            <span v-if="!isFolded">{{ menu.title }}</span>
          </span>
        </AccordionHeader>
        <AccordionContent v-if="!isFolded">
          <MenuItem
            :menu-array="menu.children"
            :current-level="currentLevel + 1"
            :max-level="maxLevel"
            :is-folded="isFolded"
            :active-url="activeUrl"
            @select="$emit('select', $event)"
            @expand="$emit('expand')"
          />
        </AccordionContent>
      </AccordionPanel>

      <button
        v-else
        type="button"
        class="menu-leaf"
        :class="{ 'menu-leaf--active': isLeafActive(menu), 'menu-leaf--center': isFolded }"
        @click="handleClick(menu)"
      >
        <MenuIcons :icon="menu.title" />
        <span v-if="!isFolded">{{ menu.title }}</span>
      </button>
    </template>
  </Accordion>
</template>

<style scoped>
.menu-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.menu-label,
.menu-leaf {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 2.75rem;
  color: var(--p-gray-800);
}

.menu-label--center,
.menu-leaf--center {
  justify-content: center;
}

.menu-leaf {
  border: 0;
  border-radius: var(--p-border-radius-small);
  background: transparent;
  cursor: pointer;
  font: inherit;
  padding: 0 12px;
  text-align: left;
  transition:
    background-color 160ms ease,
    transform 160ms ease;
}

.menu-leaf:hover {
  background: var(--p-accordion-content-hover-background);
  transform: translateX(4px);
}

.menu-leaf--active {
  background: var(--p-accordion-content-active-background);
  color: var(--p-primary-color);
  font-weight: 700;
}

:deep(.p-accordionpanel) {
  border: 0;
}

:deep(.p-accordionheader) {
  min-height: 2.75rem;
  border-radius: var(--p-border-radius-small);
  padding: 0 12px;
}

:deep(.p-accordioncontent-content) {
  padding: 6px 0 0 18px;
}
</style>

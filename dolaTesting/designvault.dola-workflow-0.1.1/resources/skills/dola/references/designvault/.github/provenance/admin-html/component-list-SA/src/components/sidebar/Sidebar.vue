<script setup>
import { computed, ref } from 'vue'
import Button from 'primevue/button'
import MenuItem from './MenuItem.vue'
import { mockMenu } from './fake.js'

const isFolded = ref(false)
const activeUrl = ref(mockMenu[0]?.permission?.url || '')

const sidebarWidthClass = computed(() => (isFolded.value ? 'sidebar--folded' : 'sidebar--open'))

const toggleSidebar = () => {
  isFolded.value = !isFolded.value
}

const expandSidebar = () => {
  isFolded.value = false
}

const handleSelect = (menu) => {
  activeUrl.value = menu.permission?.url || ''
}
</script>

<template>
  <aside class="sidebar" :class="sidebarWidthClass">
    <header class="sidebar__header">
      <div v-if="!isFolded" class="sidebar__brand">
        <span class="sidebar__brand-mark" />
        <span class="sidebar__brand-title">後台系統</span>
      </div>

      <Button
        text
        rounded
        severity="secondary"
        :icon="isFolded ? 'pi pi-angle-double-right' : 'pi pi-angle-double-left'"
        aria-label="Toggle sidebar"
        @click="toggleSidebar"
      />
    </header>

    <nav class="sidebar__nav" aria-label="Sidebar">
      <MenuItem
        :menu-array="mockMenu"
        :is-folded="isFolded"
        :active-url="activeUrl"
        @select="handleSelect"
        @expand="expandSidebar"
      />
    </nav>
  </aside>
</template>

<style scoped>
.sidebar {
  position: sticky;
  top: 0;
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  align-self: flex-start;
  height: 100vh;
  overflow: hidden;
  border-right: 1px solid var(--p-gray-300);
  background: var(--p-basic-white);
  transition: width 180ms ease;
}

.sidebar--open {
  width: 260px;
}

.sidebar--folded {
  width: 64px;
}

.sidebar__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 72px;
  padding: 0 12px;
  border-bottom: 1px solid var(--p-gray-300);
}

.sidebar__brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.sidebar__brand-mark {
  width: 24px;
  height: 24px;
  flex: 0 0 auto;
  border-radius: 999px;
  background: var(--p-primary-color);
}

.sidebar__brand-title {
  overflow: hidden;
  color: var(--p-gray-900);
  font-size: 1.125rem;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sidebar__nav {
  flex: 1;
  overflow-y: auto;
  padding: 12px 10px;
}
</style>

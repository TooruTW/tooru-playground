<script setup>
import Breadcrumb from 'primevue/breadcrumb'

const breadcrumbHome = {
  icon: 'pi pi-home',
  label: '',
}

const breadcrumbModel = [
  { label: '後台' },
  { label: '元件展示' },
  { label: 'PrimeVue Theme' },
]
</script>

<template>
  <Breadcrumb :home="breadcrumbHome" :model="breadcrumbModel" class="navbar-breadcrumb">
    <template #item="{ item, props }">
      <span class="navbar-breadcrumb__item" v-bind="props.action">
        <i v-if="item.icon" :class="item.icon" aria-hidden="true" />
        <span v-if="item.label">{{ item.label }}</span>
      </span>
    </template>
  </Breadcrumb>
</template>

<style scoped>
.navbar-breadcrumb {
  background: transparent;
  padding: 0;
}

.navbar-breadcrumb__item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--p-text-contrast-color);
  font-size: 0.875rem;
  white-space: nowrap;
}

:deep(.p-breadcrumb-list) {
  align-items: center;
}

:deep(.p-breadcrumb-separator) {
  color: rgba(255, 255, 255, 0.72);
}
</style>

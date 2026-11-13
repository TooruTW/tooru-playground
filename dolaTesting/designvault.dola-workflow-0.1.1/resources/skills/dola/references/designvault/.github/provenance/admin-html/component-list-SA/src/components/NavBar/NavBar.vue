<script setup>
import { ref } from 'vue'
import Button from 'primevue/button'
import NavBarBreadcrumb from './NavBarBreadcrumb.vue'
import NavBarUserMenu from './NavBarUserMenu.vue'

const isUserMenuOpen = ref(false)
</script>

<template>
  <nav class="navbar">
    <NavBarBreadcrumb />

    <div class="navbar__desktop-menu">
      <NavBarUserMenu />
    </div>

    <Button
      class="navbar__mobile-toggle"
      text
      rounded
      icon="pi pi-cog"
      aria-label="Toggle user menu"
      @click="isUserMenuOpen = !isUserMenuOpen"
    />

    <div v-if="isUserMenuOpen" class="navbar__mobile-menu">
      <NavBarUserMenu />
    </div>
  </nav>
</template>

<style scoped>
.navbar {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 72px;
  padding: 0 24px;
  background: linear-gradient(90deg, var(--p-color01-500), var(--p-color01-400));
  box-shadow: 0 4px 17px rgba(156, 161, 186, 0.25);
}

.navbar__mobile-toggle {
  display: none;
  color: var(--p-text-contrast-color);
}

.navbar__mobile-menu {
  position: absolute;
  top: calc(100% + 8px);
  right: 16px;
  width: min(280px, calc(100vw - 32px));
  padding: 14px;
  border: 1px solid var(--p-gray-300);
  border-radius: var(--p-border-radius-medium);
  background: var(--p-basic-white);
  box-shadow: var(--p-shadow-level1);
}

@media (max-width: 900px) {
  .navbar {
    min-height: 64px;
    padding: 0 16px;
  }

  .navbar__desktop-menu {
    display: none;
  }

  .navbar__mobile-toggle {
    display: inline-flex;
  }
}
</style>

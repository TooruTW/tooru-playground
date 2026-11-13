<script setup>
import Button from 'primevue/button'
import NavBarFontSizeSwitch from './NavBarFontSizeSwitch.vue'

const currentUser = {
  userName: 'Demo Admin',
  email: 'admin@example.com',
}
</script>

<template>
  <nav class="nav-user-menu" aria-label="User menu">
    <NavBarFontSizeSwitch />
    <span class="separator" />
    <span class="nav-user-menu__hello">您好</span>
    <span class="nav-user-menu__user">
      <i class="pi pi-user" aria-hidden="true" />
      <span>{{ currentUser.userName }}</span>
      <span>({{ currentUser.email.split('@')[0] }})</span>
    </span>
    <span class="separator" />
    <Button label="前台" text severity="secondary" class="nav-user-menu__button" />
    <Button label="登出" icon="pi pi-sign-out" text severity="secondary" class="nav-user-menu__button" />
  </nav>
</template>

<style scoped>
.nav-user-menu {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--p-text-contrast-color);
}

.nav-user-menu__hello,
.nav-user-menu__user {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}

.nav-user-menu__button {
  color: var(--p-text-contrast-color);
}

.separator {
  width: 1px;
  height: 1rem;
  background: rgba(255, 255, 255, 0.72);
}

@media (max-width: 900px) {
  .nav-user-menu {
    align-items: stretch;
    flex-direction: column;
    color: var(--p-gray-800);
  }

  .nav-user-menu__button {
    justify-content: flex-start;
    color: var(--p-gray-800);
  }

  .separator {
    display: none;
  }
}
</style>

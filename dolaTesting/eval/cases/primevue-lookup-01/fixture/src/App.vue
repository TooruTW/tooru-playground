<script setup>
import SignupForm from './components/SignupForm.vue';
</script>

<template>
  <main class="page">
    <h1>2027 城市市集 活動報名</h1>
    <SignupForm />
  </main>
</template>

<style>
body {
  margin: 0;
  font-family: system-ui, 'Noto Sans TC', sans-serif;
  background: #f8fafc;
}
.page {
  max-width: 640px;
  margin: 0 auto;
  padding: 32px 16px;
}
</style>

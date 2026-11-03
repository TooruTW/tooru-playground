<script setup>
defineProps({
  name: {
    type: String,
    default: '訪客',
  },
})
</script>

<template>
  <p>你好，{{ name }}</p>
</template>

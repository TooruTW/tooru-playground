<script setup>
import { ref } from 'vue'

const fontSizeOptions = [
  { id: 'fs-lg', value: 'large', label: '大' },
  { id: 'fs-md', value: 'middle', label: '中' },
  { id: 'fs-sm', value: 'small', label: '小' },
]

const fontSizeType = ref('middle')
</script>

<template>
  <div class="font-size-switch" aria-label="Font size">
    <span class="font-size-switch__label">字級</span>
    <label
      v-for="option in fontSizeOptions"
      :key="option.value"
      class="font-size-switch__option"
      :class="{ 'font-size-switch__option--active': fontSizeType === option.value }"
      :for="option.id"
    >
      <input
        :id="option.id"
        v-model="fontSizeType"
        type="radio"
        name="fontSize"
        :value="option.value"
      />
      <span>{{ option.label }}</span>
    </label>
  </div>
</template>

<style scoped>
.font-size-switch {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.font-size-switch__label {
  font-size: 0.875rem;
}

.font-size-switch__option {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 999px;
  cursor: pointer;
  font-size: 0.875rem;
}

.font-size-switch__option input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
}

.font-size-switch__option--active {
  background: var(--p-text-contrast-color);
  color: var(--p-primary-color);
  font-weight: 700;
}
</style>

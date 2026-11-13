<script setup>
import { computed } from 'vue'

const props = defineProps({
  icon: {
    type: String,
    required: true,
  },
})

const ICON_MAP = {
  出貨管理: 'pi pi-truck',
  產銷履歷產品出貨: 'pi pi-qrcode',
  產銷履歷加工原料出貨: 'pi pi-box',
  一般出貨: 'pi pi-send',
  收成批次管理: 'pi pi-calendar',
  客戶資料管理: 'pi pi-users',
  標籤列印紀錄: 'pi pi-print',
}

const iconClass = computed(() => ICON_MAP[props.icon] || 'pi pi-circle')
</script>

<template>
  <i class="menu-icon" :class="iconClass" aria-hidden="true" />
</template>

<style scoped>
.menu-icon {
  width: 1.25rem;
  color: currentColor;
  text-align: center;
}
</style>

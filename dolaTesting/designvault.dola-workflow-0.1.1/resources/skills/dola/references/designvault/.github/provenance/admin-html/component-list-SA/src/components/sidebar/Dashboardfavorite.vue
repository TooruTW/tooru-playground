<template>
  <div>
    <!-- Header Section -->
    <div
      :class="[
        'favorite-header items-center px-3 py-3 cursor-pointer',
        isFolded ? 'flex justify-center  w-11 h-11' : 'grid grid-cols-[30px_auto_20px] ',
        { 'is-expanded': isExpanded },
      ]"
      @click="handleToggle"
      role="button"
      tabindex="0"
      :aria-label="`${isExpanded ? 'Close favorite section' : 'Open favorite section'}`"
      @keydown.enter="handleToggle"
      @keydown.space.prevent="handleToggle"
    >
      <span>
        <Heart
          size="20"
          stroke-width="1.5"
          @click.stop="handleModalOpen"
          :class="{ 'pointer-events-none': isFolded }"
        />
      </span>
      <span v-if="!isFolded" class="favorite-title">我的最愛</span>
      <span aria-hidden="true" class="flex justify-end">
        <template v-if="!isFolded">
          <template v-if="favoriteArray && favoriteArray.length > 0">
            <ChevronUp v-if="isExpanded" size="16" stroke-width="1.5" />
            <ChevronDown v-else size="16" stroke-width="1.5" />
          </template>
        </template>
      </span>
    </div>

    <!-- Collapsible Body Section -->
    <Transition name="slide-down">
      <div v-if="isExpanded" class="flex flex-col gap-0.5">
        <div
          v-for="item in favoriteArray"
          :key="item.permissionId"
          @click="handleItemClick(item)"
          @keydown.enter="handleItemClick(item)"
          @keydown.space.prevent="handleItemClick(item)"
          @mouseenter="hoveredItemId = getPermissionId(item)"
          @mouseleave="hoveredItemId = null"
          class="favorite-item grid grid-cols-[30px_auto] px-3 py-3.5"
          role="button"
          tabindex="0"
        >
          <span class="col-start-2 text-nowrap">
            <template v-if="hoveredItemId === getPermissionId(item) && item.permissionName">
              {{ item.permissionName }} - {{ item.mainPermissionName }}
            </template>
            <template v-else>
              {{ item.permissionName || item.mainPermissionName }}
            </template>
          </span>
        </div>
      </div>
    </Transition>

    <!-- Modal -->
    <Teleport to="body">
      <FavoriteUpsertModal
        ref="upsertModal"
        :node-select-array="nodeSelectArray"
        @updateSuccessEvent="emit('reload-favorite-event')"
      />
    </Teleport>
  </div>
</template>

<script setup>
import { ref, watch } from "vue";
import FavoriteUpsertModal from "./modals/FavoriteUpsertModal.vue";
import { useAuthStore } from "@/stores/auth.js";
import { useRouter } from "vue-router";
// icons
import {  ChevronDown, ChevronUp, Heart } from "@lucide/vue";

const props = defineProps({
  menuArray: Array,
  favoriteArray: Array,
  isFolded: {
    type: Boolean,
    default: false,
  },
});
const emit = defineEmits(["reload-favorite-event", "update:isFolded"]);
const upsertModal = ref(null);
const nodeSelectArray = ref([]);
const authStore = useAuthStore();
const isExpanded = ref(false);
const hoveredItemId = ref(null);
const router = useRouter();

const handleModalOpen = async () => {
  await upsertModal.value.openModalAsync(authStore.currentUser.id);
};

const handleToggle = () => {
  if (props.isFolded) {
    emit("update:isFolded", false);
    isExpanded.value = true; // 展開最愛區塊
    return;
  }
  isExpanded.value = !isExpanded.value;
};

const handleItemClick = (item) => {
  const url = item?.url || "";
  if (!url || url === "#") return;

  if (url.toLowerCase().startsWith("iframe:")) {
    router.push({ path: "/external-iframe", query: { url: url.substring(7) } });
    return;
  }

  router.push({ path: url });
  window.dispatchEvent(
    new CustomEvent("updateSidebarActive", {
      detail: { menuId: getPermissionId(item), url },
    }),
  );
};

const getPermissionId = (item) => (!item.permissionId ? item.mainPermissionId : item.permissionId);

watch(
  () => props.isFolded,
  (folded) => {
    if (folded) isExpanded.value = false;
  },
);

watch(
  () => props.menuArray,
  (newVal) => {
    if (newVal?.length > 0) {
      const nodeArray = [];
      newVal.forEach((item) => {
        if (item.children) {
          nodeArray.push(...item.children);
        }
      });
      nodeSelectArray.value = nodeArray;
    }
  },
  { immediate: true },
);
</script>

<style scoped>
.favorite-header {
  border-radius: var(--p-border-radius-small);
  transition:
    background-color 150ms ease,
    transform 150ms ease;

  .favorite-title {
    white-space: nowrap;
  }

  &:hover {
    background: var(--p-accordion-content-hover-background);
    transform: translateX(4px);
  }
  &.is-expanded {
    background: var(--p-primary-color);
    color: var(--p-basic-white);
    &:hover {
      background: var(--p-primary-hover-color);
      color: var(--p-text-contrast-color);
    }
  }
}

.favorite-item {
  border-radius: var(--p-border-radius-small);
  cursor: pointer;
  transition:
    background 0.2s ease,
    transform 0.2s ease;

  &:hover {
    background: var(--p-accordion-content-hover-background);
    transform: translateX(4px);
  }
}

.slide-down-enter-active,
.slide-down-leave-active {
  transition:
    max-height 0.5s ease,
    opacity 0.2s ease;
  overflow: hidden;
}
.slide-down-enter-from,
.slide-down-leave-to {
  max-height: 0;
  opacity: 0;
}
.slide-down-enter-to,
.slide-down-leave-from {
  max-height: 500px;
  opacity: 1;
}
</style>

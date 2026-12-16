<template>
  <Dialog
    v-model:visible="isShow"
    :header="editMode ? '編輯' : '新增'"
    :modal="true"
    :closable="true"
    :style="{ width: '50vw' }"
    :breakpoints="{ '960px': '75vw', '640px': '90vw' }"
    class="custom-modal"
    @hide="hideModal"
  >
    <form @submit.prevent="submitAsync">
      <div class="favorite-list-group">
        <draggable
          v-model="form.favoriteList"
          item-key="id"
          :handle="'.favorite-drag'"
          @change="resetSort"
        >
          <template #item="{ element, index }">
            <div class="favorite-row">
              <div class="favorite-drag">
                <i class="pi pi-bars" aria-hidden="true" />
              </div>
              <div class="grow w-0 flex flex-col gap-1">
                <Select
                  v-model="element.mainPermissionId"
                  :options="props.nodeSelectArray"
                  optionLabel="title"
                  optionValue="id"
                  :invalid="!!formErrors[`favoriteList[${index}].mainPermissionId`]"
                  placeholder="請選擇主選單"
                  class="w-full"
                  @update:modelValue="element.permissionId = ''"
                  @vue:mounted="
                    () => {
                      if (!element.mainPermissionId && props.nodeSelectArray.length > 0) {
                        element.mainPermissionId = props.nodeSelectArray[0].id;
                      }
                    }
                  "
                />
                <Message
                  v-if="formErrors[`favoriteList[${index}].mainPermissionId`]"
                  severity="error"
                  :closable="false"
                  class="mt-1"
                >
                  {{ formErrors[`favoriteList[${index}].mainPermissionId`] }}
                </Message>
              </div>
              <div class="grow w-0 flex flex-col gap-1">
                <template v-if="getChildOptions(element.mainPermissionId).length > 0">
                  <Select
                    v-model="element.permissionId"
                    :options="getChildOptions(element.mainPermissionId)"
                    optionLabel="title"
                    optionValue="id"
                    :invalid="!!formErrors[`favoriteList[${index}].permissionId`]"
                    placeholder="請選擇子選單"
                    class="w-full"
                  />
                  <Message
                    v-if="formErrors[`favoriteList[${index}].permissionId`]"
                    severity="error"
                    :closable="false"
                    class="mt-1"
                  >
                    {{ formErrors[`favoriteList[${index}].permissionId`] }}
                  </Message>
                </template>
              </div>
              <Button
                type="button"
                severity="danger"
                text
                @click="removeFavorite(index)"
                aria-label="移除此項目"
              >
                <X size="18" />
              </Button>
            </div>
          </template>

          <template #footer>
            <div class="flex justify-end pt-4 mt-4 border-t border-(--p-gray-300)">
              <Button type="button" severity="success" @click="addFavorite()" aria-label="新增項目">
                <Plus size="18" />
              </Button>
            </div>
          </template>
        </draggable>
      </div>
      <div class="flex justify-end gap-2 py-4 mt-4 border-t border-(--p-gray-300)">
        <Button
          type="button"
          label="返回"
          severity="secondary"
          outlined
          @click="hideModal"
          :disabled="submitting"
        />
        <Button
          type="submit"
          :label="submitting ? (editMode ? '更新中...' : '新增中...') : editMode ? '更新' : '新增'"
          :disabled="submitting"
        />
      </div>
    </form>
  </Dialog>
</template>

<script setup>
import { ref, nextTick, computed } from "vue";
import { X, Plus } from "@lucide/vue";
import { storeToRefs } from "pinia";
import { dashboardStore } from "@/stores/dashboardStore.js";
import NotificationService from "@/services/notificationService.js";
import { apiResponseStatus } from "@/enums/apiResponseEnum.js";
import { useFormValidation } from "@/composables/backstage/useFormValidation.js";
import draggable from "vuedraggable";
import { useAuthStore } from "@/stores/auth.js";

const props = defineProps({
  nodeSelectArray: Array,
});

const emit = defineEmits(["hide-modal-event", "update-success-event"]);

const isShow = ref(false);
const submitting = ref(false);

const store = dashboardStore();
const { form, editMode } = storeToRefs(store);
const updateSuccess = ref(false);
const authStore = useAuthStore();

const selectArray = computed(() => props.nodeSelectArray || []);
// === 使用通用表單驗證 ===
const {
  errors: formErrors,
  validate,
  clearErrors,
} = useFormValidation(store.getValidFormRule(selectArray));

/**
 * 提交表單
 */
const submitAsync = async () => {
  // 使用通用驗證
  const isValid = await validate(form.value);
  if (!isValid) {
    NotificationService.error("請檢查表單填寫是否正確");
    return;
  }
  try {
    submitting.value = true;

    // 準備 FormData
    const formData = new FormData();
    formData.append("userId", form.value.userId || "");
    form.value.favoriteList.forEach((item, index) => {
      formData.append(`favoriteList[${index}].sort`, item.sort);
      formData.append(`favoriteList[${index}].mainPermissionId`, item.mainPermissionId);
      formData.append(`favoriteList[${index}].permissionId`, item.permissionId);
    });

    // 發送請求
    const apiResponse = await store.submitAsync(formData);
    if (apiResponse.status === apiResponseStatus.Success) {
      NotificationService.success(apiResponse.message);
      updateSuccess.value = true;
      // 新增的時候關閉燈箱
      if (!editMode.value) {
        hideModal();
      }
      emit("update-success-event", { userId: form.value.userId });
    } else {
      const errorMessage = apiResponse.message || "儲存失敗，請查看錯誤訊息";
      NotificationService.error(errorMessage);
    }
  } catch (err) {
    console.error("Failed to submit news:", err);
    console.error("Error details:", err.response?.data?.errorList);
    NotificationService.error(err.response?.data?.message || "儲存失敗，請查看錯誤訊息");
  } finally {
    submitting.value = false;
  }
};

/**
 * 關閉燈箱觸發的事件
 */
const hideModal = () => {
  isShow.value = false;
  if (updateSuccess.value) {
    updateSuccess.value = false;
    emit("hide-modal-event", {
      updateSuccess: true,
    });
  } else {
    // 給普通關閉燈箱使用
    emit("hide-modal-event");
  }
};

/**
 * 開啟燈箱
 */
const openModalAsync = async (userId) => {
  nextTick(async () => {
    clearErrors();
    isShow.value = true;
    if ((userId || 0) === 0) {
      await store.createAsync();
    } else {
      form.value.userId = userId;
      await store.modifyAsync();
    }
  });
};

// 新增一組 favoriteList
const addFavorite = () => {
  if (!form.value.favoriteList) form.value.favoriteList = [];
  const index = form.value.favoriteList.length + 1;
  form.value.favoriteList.push({
    id: "",
    sort: index,
    mainPermissionId: "",
    permissionId: "",
  });
};

// 移除一組 favoriteList
const removeFavorite = (idx) => {
  if (form.value.favoriteList && form.value.favoriteList.length > idx) {
    form.value.favoriteList.splice(idx, 1);
    // 移除後重新編號 formErrors，避免錯誤訊息顯示在錯誤的列
    const newErrors = {};
    Object.keys(formErrors.value).forEach((key) => {
      const match = key.match(/^favoriteList\[(\d+)\](.*)$/);
      if (match) {
        const errorIdx = parseInt(match[1]);
        if (errorIdx < idx) {
          newErrors[key] = formErrors.value[key];
        } else if (errorIdx > idx) {
          newErrors[`favoriteList[${errorIdx - 1}]${match[2]}`] = formErrors.value[key];
        }
        // errorIdx === idx 的錯誤直接捨棄
      } else {
        newErrors[key] = formErrors.value[key];
      }
    });
    formErrors.value = newErrors;
  }
  resetSort();
};

const getChildOptions = (currentId) => {
  const currentNode = props.nodeSelectArray.find((p) => p.id === currentId);
  return (
    currentNode?.children.filter((item) => authStore.hasPermission(item.permission.code)) ?? []
  );
};

const resetSort = () => {
  form.value.favoriteList.forEach((item, index) => {
    item.sort = index + 1;
  });
};

// 這樣才能讓父層呼叫這個方法
defineExpose({
  openModalAsync,
});
</script>

<style scoped>
.favorite-list-group {
  border-top: 2px dotted var(--p-gray-300);
  padding: 0.5rem 0 0 0;
}

.favorite-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.favorite-drag {
  width: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--p-gray-500);
  cursor: grab;
  font-size: 1.2rem;
}

.favorite-drag:active {
  cursor: grabbing;
}

/* RWD: 小螢幕下調整欄位寬度 */
@media (max-width: 600px) {
  .favorite-row {
    flex-direction: column;
    align-items: stretch;
    gap: 0.2rem;
  }
}
</style>

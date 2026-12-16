<script setup>
import { reactive, ref } from 'vue';
import InputText from 'primevue/inputtext';
import InputNumber from 'primevue/inputnumber';
import Button from 'primevue/button';
import Message from 'primevue/message';

const form = reactive({
  name: '',
  email: '',
  people: 1,
});
const submitted = ref(false);
const errors = reactive({ name: false, email: false });

function onSubmit() {
  errors.name = form.name.trim() === '';
  errors.email = !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email);
  if (errors.name || errors.email) return;
  submitted.value = true;
}
</script>

<template>
  <form class="signup-form" @submit.prevent="onSubmit">
    <div class="field">
      <label for="name">姓名</label>
      <InputText id="name" v-model="form.name" :invalid="errors.name" />
      <small v-if="errors.name" class="error-text">請填寫姓名</small>
    </div>

    <div class="field">
      <label for="email">Email</label>
      <InputText id="email" v-model="form.email" type="email" :invalid="errors.email" />
      <small v-if="errors.email" class="error-text">Email 格式不正確</small>
    </div>

    <div class="field">
      <label for="people">報名人數</label>
      <InputNumber inputId="people" v-model="form.people" :min="1" :max="10" showButtons />
    </div>

    <Button type="submit" label="送出報名" />

    <Message v-if="submitted" severity="success" class="result">報名成功，我們會寄確認信給你。</Message>
  </form>
</template>

<style scoped>
.signup-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.field label {
  font-weight: 600;
  color: #334155;
}
.error-text {
  color: #dc2626;
}
.field :deep(.p-inputtext),
.field :deep(.p-inputnumber) {
  width: 100%;
}
.result {
  margin-top: 8px;
}
</style>

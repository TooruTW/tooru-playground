<script setup>
import { reactive, ref } from 'vue';
import InputText from 'primevue/inputtext';
import InputNumber from 'primevue/inputnumber';
import Button from 'primevue/button';
import Message from 'primevue/message';
import Select from 'primevue/select';
import DatePicker from 'primevue/datepicker';
import ToggleSwitch from 'primevue/toggleswitch';
import Textarea from 'primevue/textarea';
import Tabs from 'primevue/tabs';
import TabList from 'primevue/tablist';
import Tab from 'primevue/tab';
import TabPanels from 'primevue/tabpanels';
import TabPanel from 'primevue/tabpanel';

const counties = [
  '基隆市', '臺北市', '新北市', '桃園市', '新竹市', '新竹縣', '苗栗縣', '臺中市',
  '彰化縣', '南投縣', '雲林縣', '嘉義市', '嘉義縣', '臺南市', '高雄市', '屏東縣',
  '宜蘭縣', '花蓮縣', '臺東縣', '澎湖縣', '金門縣', '連江縣',
];

const today = new Date();
today.setHours(0, 0, 0, 0);

const form = reactive({
  name: '',
  email: '',
  people: 1,
  county: null,
  date: null,
  notify: true,
  note: '',
});
const submitted = ref(false);
const errors = reactive({ name: false, email: false });
const activeTab = ref('basic');

function onSubmit() {
  errors.name = form.name.trim() === '';
  errors.email = !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email);
  if (errors.name || errors.email) {
    activeTab.value = 'basic';
    return;
  }
  submitted.value = true;
}
</script>

<template>
  <form class="signup-form" @submit.prevent="onSubmit">
    <Tabs v-model:value="activeTab">
      <TabList>
        <Tab value="basic">基本資料</Tab>
        <Tab value="other">其他資訊</Tab>
      </TabList>
      <TabPanels>
        <TabPanel value="basic">
          <div class="panel-fields">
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

            <div class="field">
              <label id="county-label">居住縣市</label>
              <Select labelId="county" ariaLabelledby="county-label" v-model="form.county" :options="counties" placeholder="請選擇縣市" fluid />
            </div>
          </div>
        </TabPanel>

        <TabPanel value="other">
          <div class="panel-fields">
            <div class="field">
              <label for="date">想參加的日期</label>
              <DatePicker inputId="date" v-model="form.date" :minDate="today" dateFormat="yy/mm/dd" showIcon fluid />
            </div>

            <div class="field field-inline">
              <ToggleSwitch inputId="notify" v-model="form.notify" />
              <label for="notify">收到活動通知</label>
            </div>

            <div class="field">
              <label for="note">備註</label>
              <Textarea id="note" v-model="form.note" rows="4" autoResize fluid />
            </div>
          </div>
        </TabPanel>
      </TabPanels>
    </Tabs>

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
.panel-fields {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.field-inline {
  flex-direction: row;
  align-items: center;
  gap: 12px;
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

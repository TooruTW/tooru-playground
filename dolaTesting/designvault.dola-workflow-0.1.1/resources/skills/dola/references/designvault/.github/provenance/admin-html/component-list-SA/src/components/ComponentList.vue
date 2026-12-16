<script setup>
import { ref } from 'vue'
import Accordion from 'primevue/accordion'
import AccordionContent from 'primevue/accordioncontent'
import AccordionHeader from 'primevue/accordionheader'
import AccordionPanel from 'primevue/accordionpanel'
import Badge from 'primevue/badge'
import Breadcrumb from 'primevue/breadcrumb'
import Button from 'primevue/button'
import Card from 'primevue/card'
import Checkbox from 'primevue/checkbox'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Paginator from 'primevue/paginator'
import Password from 'primevue/password'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import TabPanel from 'primevue/tabpanel'
import TabPanels from 'primevue/tabpanels'
import Tabs from 'primevue/tabs'
import Tag from 'primevue/tag'
import Tree from 'primevue/tree'
import NavBar from './NavBar/NavBar.vue'
import Sidebar from './sidebar/Sidebar.vue'

const breadcrumbItems = [{ label: '後台' }, { label: '元件' }, { label: '元件展示' }]

const tableRows = [
  { name: '收成批次', category: '出貨管理', count: 12 },
  { name: '客戶資料', category: '基本資料', count: 8 },
  { name: '標籤列印', category: '出貨管理', count: 25 },
  { name: '系統設定', category: '管理', count: 3 },
  { name: '使用者角色', category: '權限', count: 17 },
  { name: '資料統計', category: '報表', count: 6 },
]

const treeNodes = [
  {
    key: '0',
    label: '出貨管理',
    children: [
      { key: '0-0', label: '產銷履歷產品出貨' },
      { key: '0-1', label: '一般出貨' },
    ],
  },
  { key: '1', label: '基本資料管理' },
]

const treeSelection = ref({})
const checkedA = ref(false)
const checkedB = ref(true)
const inputText = ref('')
const password = ref('')
const dialogVisible = ref(false)
</script>

<template>
  <div class="app-layout">
    <Sidebar />

    <div class="app-shell">
      <NavBar />

      <main class="app-content">
        <div class="component-list">
          <header class="component-list__header">
            <div>
              <p class="component-list__eyebrow">PrimeVue Theme</p>
              <h1>後台元件展示</h1>
            </div>
            <Button label="確認" icon="pi pi-check" />
          </header>

          <Card>
            <template #title>Accordion</template>
            <template #content>
              <Accordion value="0">
                <AccordionPanel value="0">
                  <AccordionHeader>展開內容</AccordionHeader>
                  <AccordionContent>這裡展示 Accordion 元件套用後台主題後的樣式。</AccordionContent>
                </AccordionPanel>
                <AccordionPanel value="1">
                  <AccordionHeader>主題設定</AccordionHeader>
                  <AccordionContent>展開狀態會套用 backStage/components.js 的設定。</AccordionContent>
                </AccordionPanel>
              </Accordion>
            </template>
          </Card>

          <Card>
            <template #title>Button</template>
            <template #content>
              <div class="component-list__row">
                <Button label="Primary" />
                <Button label="Secondary" severity="secondary" />
                <Button label="Danger" severity="danger" />
                <Button label="Help" severity="help" />
                <Button label="Info" severity="info" />
                <Button label="Success" severity="success" />
                <Button label="Small" size="small" />
              </div>
              <div class="component-list__row">
                <Button label="Outlined Primary" outlined />
                <Button label="Outlined Secondary" outlined severity="secondary" />
                <Button label="Outlined Danger" outlined severity="danger" />
              </div>
              <div class="component-list__row">
                <Button label="Text Primary" text />
                <Button label="Text Help" text severity="help" />
              </div>
            </template>
          </Card>

          <Card>
            <template #title>Breadcrumb</template>
            <template #content>
              <Breadcrumb :model="breadcrumbItems" />
            </template>
          </Card>

          <Card>
            <template #title>Tabs</template>
            <template #content>
              <Tabs value="0">
                <TabList>
                  <Tab value="0">頁籤 A</Tab>
                  <Tab value="1">頁籤 B</Tab>
                  <Tab value="2">頁籤 C</Tab>
                </TabList>
                <TabPanels>
                  <TabPanel value="0">頁籤 A 內容</TabPanel>
                  <TabPanel value="1">頁籤 B 內容</TabPanel>
                  <TabPanel value="2">頁籤 C 內容</TabPanel>
                </TabPanels>
              </Tabs>
            </template>
          </Card>

          <Card>
            <template #title>DataTable</template>
            <template #content>
              <DataTable :value="tableRows" striped-rows paginator :rows="5">
                <Column field="name" header="名稱" sortable />
                <Column field="category" header="分類" />
                <Column field="count" header="數量" />
              </DataTable>
            </template>
          </Card>

          <Card>
            <template #title>Paginator</template>
            <template #content>
              <Paginator :rows="10" :total-records="120" />
            </template>
          </Card>

          <Card>
            <template #title>Tag / Badge</template>
            <template #content>
              <div class="component-list__row">
                <Tag value="Primary" severity="primary" />
                <Tag value="Success" severity="success" />
                <Tag value="Danger" severity="danger" />
                <Tag value="Info" severity="info" />
                <Badge value="3" />
                <Badge value="99+" severity="primary" />
              </div>
            </template>
          </Card>

          <Card>
            <template #title>Tree</template>
            <template #content>
              <Tree
                v-model:selection-keys="treeSelection"
                :value="treeNodes"
                selection-mode="single"
                class="component-list__tree"
              />
            </template>
          </Card>

          <Card>
            <template #title>Checkbox</template>
            <template #content>
              <div class="component-list__stack">
                <div class="component-list__field">
                  <Checkbox v-model="checkedA" input-id="chk-a" binary />
                  <label for="chk-a">選項 A</label>
                </div>
                <div class="component-list__field">
                  <Checkbox v-model="checkedB" input-id="chk-b" binary />
                  <label for="chk-b">選項 B，預設勾選</label>
                </div>
              </div>
            </template>
          </Card>

          <Card>
            <template #title>InputText / Password</template>
            <template #content>
              <div class="component-list__form">
                <InputText v-model="inputText" placeholder="請輸入文字" />
                <Password v-model="password" placeholder="請輸入密碼" toggle-mask />
              </div>
            </template>
          </Card>

          <Card>
            <template #title>Tooltip</template>
            <template #content>
              <Button v-tooltip.top="'這是 tooltip 內容'" label="滑過顯示提示" />
            </template>
          </Card>

          <Card>
            <template #title>Dialog</template>
            <template #content>
              <Button label="開啟 Dialog" @click="dialogVisible = true" />
              <Dialog
                v-model:visible="dialogVisible"
                modal
                header="對話框標題"
                :style="{ width: '28rem' }"
              >
                <p class="component-list__paragraph">Dialog 內容會套用 PrimeVue 後台主題。</p>
                <template #footer>
                  <Button label="關閉" @click="dialogVisible = false" />
                </template>
              </Dialog>
            </template>
          </Card>
        </div>
      </main>
    </div>
  </div>
</template>

<style scoped>
.app-layout {
  display: flex;
  min-height: 100vh;
  background: #f6f7fb;
}

.app-shell {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
}

.app-content {
  flex: 1;
  min-width: 0;
  padding: 40px;
}

.component-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
}

.component-list__header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 8px;
}

.component-list__header h1 {
  margin: 0;
}

.component-list__eyebrow {
  margin: 0 0 8px;
  color: var(--p-primary-color);
  font-size: 0.875rem;
  font-weight: 700;
}

.component-list__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
}

.component-list__row:first-child {
  margin-top: 0;
}

.component-list__stack {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.component-list__field {
  display: flex;
  align-items: center;
  gap: 8px;
}

.component-list__form {
  display: grid;
  gap: 12px;
  max-width: 360px;
}

.component-list__tree {
  max-width: 420px;
}

.component-list__paragraph {
  margin: 0;
}

@media (max-width: 720px) {
  .app-layout {
    flex-direction: column;
  }

  .app-content {
    padding: 24px;
  }

  .component-list__header {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>

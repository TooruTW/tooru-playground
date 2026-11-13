<script setup>
import { computed, ref } from 'vue'
import Badge from 'primevue/badge'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import InputText from 'primevue/inputtext'
import Tag from 'primevue/tag'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import TabPanel from 'primevue/tabpanel'
import TabPanels from 'primevue/tabpanels'
import Tabs from 'primevue/tabs'
import NavBar from './NavBar/NavBar.vue'
import Sidebar from './sidebar/Sidebar.vue'

const selectedLabelSize = ref('narrow')
const oneCodePerLabel = ref(true)
const splitShipment = ref(false)
const resetAfterShipment = ref(true)

const shipment = {
  type: '產銷履歷產品出貨',
  batch: 'H115052700001',
  productForm: '初級處理',
  customer: '台南安心水產行',
  item: '虱目魚',
  itemAlias: '產銷履歷虱目魚',
  packagingSpec: '600g-800g/尾，10kg/箱',
  quantity: '120 箱',
  weight: '1,200 kg',
  labelCount: '120 張',
  shippedAt: '2026/06/24 14:30',
  packingAt: '2026/06/24 10:00',
  materialBatch: 'PKG-20260624-01',
  materialQuantity: '120 個',
  packingPlace: '台南七股包裝室',
}

const labelSizes = [
  { id: 'narrow', title: '窄版', size: '4.5cm x 5.2cm' },
  { id: 'wide', title: '寬版', size: '7.5cm x 4.2cm' },
]

const selectedLabel = computed(() =>
  labelSizes.find((labelSize) => labelSize.id === selectedLabelSize.value),
)

const materialRows = [
  {
    time: shipment.packingAt,
    batch: shipment.materialBatch,
    quantity: shipment.materialQuantity,
    place: shipment.packingPlace,
  },
]
</script>

<template>
  <div class="shipment-layout">
    <Sidebar />

    <div class="shipment-shell">
      <NavBar />

      <main class="shipment-page">
        <header class="shipment-header">
          <div>
            <p class="shipment-header__eyebrow">出貨管理</p>
            <h1>產銷履歷產品出貨</h1>
          </div>
          <div class="shipment-header__status">
            <Tag value="草稿" severity="info" />
            <span>資料完成後即可上傳與處理標籤</span>
          </div>
        </header>

        <Tabs value="trace-product" class="shipment-tabs">
          <TabList>
            <Tab value="trace-product">產銷履歷產品出貨</Tab>
            <Tab value="trace-material">產銷履歷加工原料出貨</Tab>
            <Tab value="regular">一般出貨</Tab>
          </TabList>
          <TabPanels>
            <TabPanel value="trace-product">
              <div class="shipment-grid">
                <section class="panel panel--wide">
                  <div class="panel__header">
                    <div>
                      <span class="step-mark">1</span>
                      <h2>出貨資料</h2>
                    </div>
                    <Badge value="產銷履歷" />
                  </div>

                  <div class="field-grid">
                    <label class="field">
                      <span>出貨類型</span>
                      <InputText :model-value="shipment.type" readonly />
                    </label>
                    <label class="field">
                      <span>選擇收成批次</span>
                      <InputText :model-value="shipment.batch" readonly />
                    </label>
                    <label class="field">
                      <span>選擇產品樣態</span>
                      <InputText :model-value="shipment.productForm" readonly />
                    </label>
                    <label class="field">
                      <span>選擇客戶資料</span>
                      <InputText :model-value="shipment.customer" readonly />
                    </label>
                  </div>
                </section>

                <section class="panel">
                  <div class="panel__header">
                    <div>
                      <span class="step-mark">2</span>
                      <h2>出貨摘要</h2>
                    </div>
                  </div>

                  <dl class="summary-list">
                    <div>
                      <dt>品項</dt>
                      <dd>{{ shipment.item }}</dd>
                    </div>
                    <div>
                      <dt>出貨數量</dt>
                      <dd>{{ shipment.quantity }}</dd>
                    </div>
                    <div>
                      <dt>出貨重量</dt>
                      <dd>{{ shipment.weight }}</dd>
                    </div>
                    <div>
                      <dt>標籤張數</dt>
                      <dd>{{ shipment.labelCount }}</dd>
                    </div>
                  </dl>
                </section>

                <section class="panel panel--wide">
                  <div class="panel__header">
                    <div>
                      <span class="step-mark">3</span>
                      <h2>標籤資訊</h2>
                    </div>
                    <Tag value="需列印設定" severity="success" />
                  </div>

                  <div class="label-section">
                    <div class="field-grid">
                      <label class="field">
                        <span>出貨時間</span>
                        <InputText :model-value="shipment.shippedAt" />
                      </label>
                      <label class="field">
                        <span>養殖水產品項</span>
                        <InputText :model-value="shipment.item" />
                      </label>
                      <label class="field">
                        <span>品項加註名稱</span>
                        <InputText :model-value="shipment.itemAlias" />
                      </label>
                      <label class="field">
                        <span>出貨包裝規格</span>
                        <InputText :model-value="shipment.packagingSpec" />
                      </label>
                      <label class="field">
                        <span>出貨數量</span>
                        <InputText :model-value="shipment.quantity" />
                      </label>
                      <label class="field">
                        <span>標籤張數</span>
                        <InputText :model-value="shipment.labelCount" />
                      </label>
                    </div>

                    <div class="label-tools">
                      <div>
                        <h3>標籤規格</h3>
                        <div class="label-options" role="group" aria-label="標籤規格">
                          <button
                            v-for="labelSize in labelSizes"
                            :key="labelSize.id"
                            class="label-option"
                            :class="{ 'label-option--active': selectedLabelSize === labelSize.id }"
                            type="button"
                            @click="selectedLabelSize = labelSize.id"
                          >
                            <strong>{{ labelSize.title }}</strong>
                            <span>{{ labelSize.size }}</span>
                          </button>
                        </div>
                      </div>

                      <div class="label-setting">
                        <Checkbox v-model="oneCodePerLabel" input-id="one-code" binary />
                        <label for="one-code">一籤一碼標籤設定</label>
                      </div>

                      <div class="label-preview" aria-label="標籤預覽">
                        <div class="label-preview__paper">
                          <div class="label-preview__top">
                            <span>TAP</span>
                            <strong>{{ shipment.item }}</strong>
                          </div>
                          <p>{{ shipment.itemAlias }}</p>
                          <div class="barcode" />
                          <dl>
                            <div>
                              <dt>批次</dt>
                              <dd>{{ shipment.batch }}</dd>
                            </div>
                            <div>
                              <dt>規格</dt>
                              <dd>{{ shipment.packagingSpec }}</dd>
                            </div>
                          </dl>
                        </div>
                        <span>{{ selectedLabel.title }} {{ selectedLabel.size }}</span>
                      </div>
                    </div>
                  </div>
                </section>

                <section class="panel panel--wide">
                  <div class="panel__header">
                    <div>
                      <span class="step-mark">4</span>
                      <h2>包材使用紀錄</h2>
                    </div>
                  </div>

                  <div class="material-table">
                    <div class="material-table__head">
                      <span>包裝時間</span>
                      <span>資材批次</span>
                      <span>資材數量</span>
                      <span>包裝地點</span>
                    </div>
                    <div v-for="row in materialRows" :key="row.batch" class="material-table__row">
                      <span>{{ row.time }}</span>
                      <span>{{ row.batch }}</span>
                      <span>{{ row.quantity }}</span>
                      <span>{{ row.place }}</span>
                    </div>
                  </div>
                </section>

                <section class="panel">
                  <div class="panel__header">
                    <div>
                      <span class="step-mark">5</span>
                      <h2>出貨及運載方式</h2>
                    </div>
                  </div>

                  <div class="transport-list">
                    <label class="field">
                      <span>運載方式</span>
                      <InputText model-value="冷藏車配送" />
                    </label>
                    <label class="field">
                      <span>承運單位</span>
                      <InputText model-value="安心物流" />
                    </label>
                    <label class="field">
                      <span>到貨地點</span>
                      <InputText model-value="台南安心水產行" />
                    </label>
                  </div>
                </section>

                <section class="panel">
                  <div class="panel__header">
                    <div>
                      <span class="step-mark">6</span>
                      <h2>分批出貨 / 調整歸零</h2>
                    </div>
                  </div>

                  <div class="switch-list">
                    <div class="check-row">
                      <Checkbox v-model="splitShipment" input-id="split-shipment" binary />
                      <label for="split-shipment">本次為分批出貨</label>
                    </div>
                    <div class="check-row">
                      <Checkbox v-model="resetAfterShipment" input-id="reset-after-shipment" binary />
                      <label for="reset-after-shipment">出貨完成後調整歸零</label>
                    </div>
                  </div>
                </section>
              </div>
            </TabPanel>

            <TabPanel value="trace-material">
              <div class="empty-panel">請切換至產銷履歷產品出貨進行標籤列印整合。</div>
            </TabPanel>

            <TabPanel value="regular">
              <div class="empty-panel">一般出貨不需產銷履歷標籤列印流程。</div>
            </TabPanel>
          </TabPanels>
        </Tabs>

        <footer class="action-bar" aria-label="標籤處理方式">
          <div>
            <strong>標籤處理方式</strong>
            <span>完成資料檢核後選擇一種上傳與列印流程</span>
          </div>
          <div class="action-bar__buttons">
            <Button label="資料上傳，上傳離線列印標籤" icon="pi pi-upload" outlined />
            <Button label="資料上傳，暫不列印標籤" icon="pi pi-cloud-upload" severity="secondary" />
            <Button label="資料上傳，列印條碼標籤" icon="pi pi-print" />
          </div>
        </footer>
      </main>
    </div>
  </div>
</template>

<style scoped>
.shipment-layout {
  display: flex;
  min-height: 100vh;
  background: #f6f7fb;
}

.shipment-shell {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
}

.shipment-page {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
  gap: 18px;
  padding: 32px;
}

.shipment-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;
}

.shipment-header h1 {
  font-size: 2rem;
  line-height: 1.2;
}

.shipment-header__eyebrow {
  margin: 0 0 6px;
  color: var(--p-primary-color);
  font-size: 0.875rem;
  font-weight: 700;
}

.shipment-header__status {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--p-gray-600);
  font-size: 0.9375rem;
}

.shipment-tabs {
  min-width: 0;
}

.shipment-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(280px, 0.65fr);
  gap: 16px;
  padding-top: 16px;
}

.panel {
  min-width: 0;
  padding: 18px;
  border: 1px solid var(--p-gray-300);
  border-radius: var(--p-border-radius-medium);
  background: var(--p-basic-white);
  box-shadow: var(--p-shadow-level1);
}

.panel--wide {
  grid-column: span 2;
}

.panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
}

.panel__header > div {
  display: flex;
  align-items: center;
  gap: 10px;
}

.panel h2,
.panel h3 {
  margin: 0;
  color: var(--p-gray-900);
}

.panel h2 {
  font-size: 1.125rem;
}

.panel h3 {
  margin-bottom: 10px;
  font-size: 0.9375rem;
}

.step-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 999px;
  background: var(--p-color01-100);
  color: var(--p-primary-color);
  font-weight: 700;
}

.field-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.field {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 7px;
}

.field span {
  color: var(--p-gray-700);
  font-size: 0.875rem;
  font-weight: 700;
}

.summary-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin: 0;
}

.summary-list div {
  padding: 12px;
  border-radius: var(--p-border-radius-small);
  background: var(--p-gray-100);
}

.summary-list dt {
  color: var(--p-gray-600);
  font-size: 0.8125rem;
}

.summary-list dd {
  margin: 4px 0 0;
  color: var(--p-gray-900);
  font-size: 1rem;
  font-weight: 700;
}

.label-section {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(320px, 0.8fr);
  gap: 18px;
}

.label-section .field-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-content: start;
}

.label-tools {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 16px;
}

.label-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.label-option {
  display: flex;
  min-height: 72px;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 4px;
  padding: 12px;
  border: 1px solid var(--p-gray-300);
  border-radius: var(--p-border-radius-small);
  background: var(--p-basic-white);
  color: var(--p-gray-800);
  cursor: pointer;
}

.label-option--active {
  border-color: var(--p-primary-color);
  background: var(--p-color01-100);
  color: var(--p-primary-color);
}

.label-option span {
  color: var(--p-gray-600);
  font-size: 0.875rem;
}

.label-setting,
.check-row {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--p-gray-800);
  font-weight: 700;
}

.label-preview {
  display: grid;
  justify-items: center;
  gap: 8px;
  padding: 16px;
  border: 1px dashed var(--p-gray-400);
  border-radius: var(--p-border-radius-medium);
  background: var(--p-gray-100);
  color: var(--p-gray-600);
  font-size: 0.875rem;
}

.label-preview__paper {
  width: 190px;
  min-height: 220px;
  padding: 14px;
  border: 1px solid var(--p-gray-300);
  border-radius: 4px;
  background: var(--p-basic-white);
  color: var(--p-gray-900);
}

.label-preview__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.label-preview__top span {
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--p-color02-100);
  color: var(--p-color02-900);
  font-size: 0.75rem;
  font-weight: 700;
}

.label-preview__paper p {
  margin: 14px 0 10px;
  font-size: 0.9375rem;
  font-weight: 700;
}

.barcode {
  height: 48px;
  margin: 12px 0;
  background: repeating-linear-gradient(
    90deg,
    #111827 0 2px,
    transparent 2px 5px,
    #111827 5px 7px,
    transparent 7px 11px
  );
}

.label-preview dl {
  display: grid;
  gap: 8px;
  margin: 0;
}

.label-preview dt {
  color: var(--p-gray-600);
  font-size: 0.75rem;
}

.label-preview dd {
  margin: 2px 0 0;
  font-size: 0.8125rem;
  font-weight: 700;
}

.material-table {
  overflow: hidden;
  border: 1px solid var(--p-gray-300);
  border-radius: var(--p-border-radius-small);
}

.material-table__head,
.material-table__row {
  display: grid;
  grid-template-columns: 1fr 1.2fr 0.75fr 1fr;
  gap: 12px;
  padding: 12px 14px;
}

.material-table__head {
  background: var(--p-basic-light-gray);
  color: var(--p-gray-900);
  font-weight: 700;
}

.material-table__row {
  background: var(--p-basic-white);
  color: var(--p-gray-800);
}

.transport-list,
.switch-list {
  display: grid;
  gap: 12px;
}

.empty-panel {
  margin-top: 16px;
  padding: 28px;
  border: 1px dashed var(--p-gray-400);
  border-radius: var(--p-border-radius-medium);
  background: var(--p-basic-white);
  color: var(--p-gray-600);
}

.action-bar {
  position: sticky;
  bottom: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px;
  border: 1px solid var(--p-gray-300);
  border-radius: var(--p-border-radius-medium);
  background: rgba(255, 255, 255, 0.96);
  box-shadow: var(--p-shadow-level1);
}

.action-bar > div:first-child {
  display: flex;
  min-width: 220px;
  flex-direction: column;
  gap: 4px;
}

.action-bar strong {
  color: var(--p-gray-900);
}

.action-bar span {
  color: var(--p-gray-600);
  font-size: 0.875rem;
}

.action-bar__buttons {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
}

.action-bar__buttons :deep(.p-button) {
  min-height: 42px;
  white-space: normal;
}

@media (max-width: 1180px) {
  .field-grid,
  .label-section .field-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .label-section {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 900px) {
  .shipment-layout {
    flex-direction: column;
  }

  .shipment-layout :deep(.sidebar) {
    width: 100%;
    height: auto;
    max-height: 240px;
  }

  .shipment-page {
    padding: 22px;
  }

  .shipment-header,
  .action-bar {
    align-items: flex-start;
    flex-direction: column;
  }

  .shipment-grid {
    grid-template-columns: 1fr;
  }

  .panel--wide {
    grid-column: auto;
  }

  .action-bar__buttons {
    width: 100%;
    justify-content: flex-start;
  }
}

@media (max-width: 640px) {
  .shipment-page {
    padding: 16px;
  }

  .shipment-header h1 {
    font-size: 1.625rem;
  }

  .field-grid,
  .label-section .field-grid,
  .label-options,
  .summary-list {
    grid-template-columns: 1fr;
  }

  .material-table {
    border: 0;
  }

  .material-table__head {
    display: none;
  }

  .material-table__row {
    grid-template-columns: 1fr;
    border: 1px solid var(--p-gray-300);
    border-radius: var(--p-border-radius-small);
  }

  .action-bar__buttons :deep(.p-button) {
    width: 100%;
  }
}
</style>

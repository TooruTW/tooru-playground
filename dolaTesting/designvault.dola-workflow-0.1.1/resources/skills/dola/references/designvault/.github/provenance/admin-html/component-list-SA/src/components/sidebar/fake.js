export const mockMenu = [
  {
    id: 'shipment',
    parentId: null,
    title: '出貨管理',
    isDisplay: true,
    permission: {
      code: 'ShipmentManage',
      url: '#',
    },
    children: [
      {
        id: 'trace-product-shipment',
        parentId: 'shipment',
        title: '產銷履歷產品出貨',
        isDisplay: true,
        permission: {
          code: 'ShipmentManage.TraceProduct.List',
          url: '/backstage/shipment/trace-product',
        },
        children: [],
      },
      {
        id: 'trace-material-shipment',
        parentId: 'shipment',
        title: '產銷履歷加工原料出貨',
        isDisplay: true,
        permission: {
          code: 'ShipmentManage.TraceMaterial.List',
          url: '/backstage/shipment/trace-material',
        },
        children: [],
      },
      {
        id: 'regular-shipment',
        parentId: 'shipment',
        title: '一般出貨',
        isDisplay: true,
        permission: {
          code: 'ShipmentManage.Regular.List',
          url: '/backstage/shipment/regular',
        },
        children: [],
      },
    ],
  },
  {
    id: 'harvest',
    parentId: null,
    title: '收成批次管理',
    isDisplay: true,
    permission: {
      code: 'HarvestBatchManage.List',
      url: '/backstage/harvest-batch',
    },
    children: [],
  },
  {
    id: 'customer',
    parentId: null,
    title: '客戶資料管理',
    isDisplay: true,
    permission: {
      code: 'CustomerManage.List',
      url: '/backstage/customer',
    },
    children: [],
  },
  {
    id: 'label',
    parentId: null,
    title: '標籤列印紀錄',
    isDisplay: true,
    permission: {
      code: 'LabelPrintRecord.List',
      url: '/backstage/label-print-record',
    },
    children: [],
  },
]

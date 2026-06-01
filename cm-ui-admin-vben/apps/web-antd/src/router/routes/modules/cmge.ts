import type { RouteRecordRaw } from 'vue-router';

import { BasicLayout } from '#/layouts';

/**
 * CMGE 服装行业ERP模块路由配置
 */
const routes: RouteRecordRaw[] = [
  {
    path: '/cmge',
    name: 'Erp',
    component: BasicLayout,
    meta: {
      title: 'CMGE服装ERP',
      icon: 'ant-design:appstore-outlined',
      order: 60,
      hideInMenu: true, // 由后端动态菜单控制显示
    },
    children: [
      // 关联方管理（基础信息子菜单）
      {
        path: 'trade',
        name: 'ErpTrade',
        redirect: '/cmge/trade/customer',
        meta: {
          title: '关联方管理',
          icon: 'lucide:globe',
        },
        children: [
          {
            path: 'customer',
            name: 'TradeCustomer',
            component: () => import('#/views/cmge/trade/customer/index.vue'),
            meta: {
              title: '客户管理',
              icon: 'lucide:users',
            },
          },
          {
            path: 'supplier',
            name: 'TradeSupplier',
            component: () => import('#/views/cmge/trade/supplier/index.vue'),
            meta: {
              title: '供应商管理',
              icon: 'lucide:factory',
            },
          },
          {
            path: 'factory',
            name: 'TradeFactory',
            component: () => import('#/views/cmge/trade/factory/index.vue'),
            meta: {
              title: '加工厂管理',
              icon: 'lucide:warehouse',
            },
          },
          {
            path: 'service-provider',
            name: 'TradeServiceProvider',
            component: () => import('#/views/cmge/trade/serviceProvider/index.vue'),
            meta: {
              title: '服务商管理',
              icon: 'lucide:headset',
            },
          },
        ],
      },
      // 样衣管理
      {
        path: 'sample-management',
        name: 'SampleManagement',
        redirect: '/cmge/sample-management/sample-warehousing',
        meta: {
          title: '样衣管理',
          icon: 'lucide:shirt',
        },
        children: [
          // 样衣入库列表
          {
            path: 'sample-warehousing',
            name: 'SampleWarehousingList',
            component: () => import('#/views/cmge/sample-management/sample-warehousing/index.vue'),
            meta: {
              title: '样衣入库列表',
              icon: 'ant-design:unordered-list-outlined',
            },
          },
          // 样衣入库单（表单）
          {
            path: 'sample-warehousing-form',
            name: 'SampleWarehousingForm',
            component: () => import('#/views/cmge/sample-management/sample-warehousing-form/index.vue'),
            meta: {
              title: '样衣入库单',
              icon: 'ant-design:form-outlined',
              hideInMenu: true,
              activePath: '/cmge/sample-management/sample-warehousing',
            },
          },
          // 样衣借出列表
          {
            path: 'sample-lend',
            name: 'SampleLendList',
            component: () => import('#/views/cmge/sample-management/sample-lend/index.vue'),
            meta: {
              title: '样衣借出',
              icon: 'ep:sell',
            },
          },
          // 样衣借出单（表单）
          {
            path: 'sample-lend-form',
            name: 'SampleLendForm',
            component: () => import('#/views/cmge/sample-management/sample-lend-form/index.vue'),
            meta: {
              title: '样衣借出单',
              hideInMenu: true,
              activePath: '/cmge/sample-management/sample-lend',
            },
          },
          // 样衣归还列表
          {
            path: 'sample-return',
            name: 'SampleReturnList',
            component: () => import('#/views/cmge/sample-management/sample-return/index.vue'),
            meta: {
              title: '样衣归还',
              icon: 'ep:refresh-left',
            },
          },
          // 样衣归还单（表单）
          {
            path: 'sample-return-form',
            name: 'SampleReturnForm',
            component: () => import('#/views/cmge/sample-management/sample-return-form/index.vue'),
            meta: {
              title: '样衣归还单',
              hideInMenu: true,
              activePath: '/cmge/sample-management/sample-return',
            },
          },
          // 样衣核销列表
          {
            path: 'sample-writeoff',
            name: 'SampleWriteoffList',
            component: () => import('#/views/cmge/sample-management/sample-writeoff/index.vue'),
            meta: {
              title: '样衣核销',
              icon: 'ep:delete',
            },
          },
          // 样衣核销单（表单）
          {
            path: 'sample-writeoff-form',
            name: 'SampleWriteoffForm',
            component: () => import('#/views/cmge/sample-management/sample-writeoff-form/index.vue'),
            meta: {
              title: '样衣核销单',
              hideInMenu: true,
              activePath: '/cmge/sample-management/sample-writeoff',
            },
          },
          // 样衣报废申请列表
          {
            path: 'sample-scrap',
            name: 'SampleScrapList',
            component: () => import('#/views/cmge/sample-management/sample-scrap/index.vue'),
            meta: {
              title: '样衣报废申请',
              icon: 'ep:document-delete',
            },
          },
          // 样衣报废申请单（表单）
          {
            path: 'sample-scrap-form',
            name: 'SampleScrapForm',
            component: () => import('#/views/cmge/sample-management/sample-scrap-form/index.vue'),
            meta: {
              title: '样衣报废申请单',
              hideInMenu: true,
              activePath: '/cmge/sample-management/sample-scrap',
            },
          },
          // 样衣盘点列表
          {
            path: 'sample-check',
            name: 'SampleCheckList',
            component: () => import('#/views/cmge/sample-management/sample-check/index.vue'),
            meta: {
              title: '样衣盘点',
              icon: 'ep:clipboard',
            },
          },
          // 样衣盘点单（表单）
          {
            path: 'sample-check-form',
            name: 'SampleCheckForm',
            component: () => import('#/views/cmge/sample-management/sample-check-form/index.vue'),
            meta: {
              title: '样衣盘点单',
              hideInMenu: true,
              activePath: '/cmge/sample-management/sample-check',
            },
          },
          // 样品拍摄申请列表
          {
            path: 'sample-photo-request',
            name: 'SamplePhotoRequestList',
            component: () => import('#/views/cmge/sample-management/sample-photo-request/index.vue'),
            meta: {
              title: '样品拍摄申请',
              icon: 'ep:camera',
            },
          },
          // 样品拍摄申请单（表单）
          {
            path: 'sample-photo-request-form',
            name: 'SamplePhotoRequestForm',
            component: () => import('#/views/cmge/sample-management/sample-photo-request-form/index.vue'),
            meta: {
              title: '样品拍摄申请单',
              hideInMenu: true,
              activePath: '/cmge/sample-management/sample-photo-request',
            },
          },
        ],
      },
      // 标准测试单据
      {
        path: 'test-bill',
        name: 'TestBill',
        redirect: '/cmge/test-bill/test-bill',
        meta: {
          title: '标准测试',
          icon: 'ep:document',
        },
        children: [
          {
            path: 'test-bill',
            name: 'TestBillList',
            component: () => import('#/views/cmge/test-bill/test-bill/index.vue'),
            meta: {
              title: '标准测试单据',
              icon: 'ep:document',
            },
          },
          {
            path: 'test-bill-form',
            name: 'TestBillForm',
            component: () => import('#/views/cmge/test-bill/test-bill-form/index.vue'),
            meta: {
              title: '标准测试单据表单',
              hideInMenu: true,
              activePath: '/cmge/test-bill/test-bill',
            },
          },
        ],
      },
      // 关系测试（P0-A）
      {
        path: 'relation-test',
        name: 'RelationTest',
        redirect: '/cmge/relation-test/relation-test-order',
        meta: {
          title: '关系测试',
          icon: 'ep:connection',
        },
        children: [
          {
            path: 'relation-test-order',
            name: 'RelationTestOrderList',
            component: () => import('#/views/cmge/relation-test/relation-test-order/index.vue'),
            meta: {
              title: '关系测试订单',
              icon: 'ep:document',
            },
          },
          {
            path: 'relation-test-order-form',
            name: 'RelationTestOrderForm',
            component: () => import('#/views/cmge/relation-test/relation-test-order-form/index.vue'),
            meta: {
              title: '关系测试订单表单',
              hideInMenu: true,
              activePath: '/cmge/relation-test/relation-test-order',
            },
          },
          {
            path: 'relation-test-order-push/:id',
            name: 'RelationTestOrderPush',
            component: () => import('#/views/cmge/relation-test/relation-test-order-push/index.vue'),
            meta: {
              title: '下推入库',
              hideInMenu: true,
              activePath: '/cmge/relation-test/relation-test-order',
            },
          },
          {
            path: 'relation-test-inbound',
            name: 'RelationTestInboundList',
            component: () => import('#/views/cmge/relation-test/relation-test-inbound/index.vue'),
            meta: {
              title: '关系测试入库单',
              icon: 'ep:download',
            },
          },
          {
            path: 'relation-test-inbound-form',
            name: 'RelationTestInboundForm',
            component: () => import('#/views/cmge/relation-test/relation-test-inbound-form/index.vue'),
            meta: {
              title: '关系测试入库单表单',
              hideInMenu: true,
              activePath: '/cmge/relation-test/relation-test-inbound',
            },
          },
        ],
      },
      // 采购管理（采购订单→采购入库试点）
      {
        path: 'purchase',
        name: 'PurchaseManagement',
        redirect: '/cmge/purchase/purchase-order',
        meta: {
          title: '采购管理',
          icon: 'ep:shopping-cart',
        },
        children: [
          {
            path: 'purchase-order',
            name: 'PurchaseOrderList',
            component: () => import('#/views/cmge/purchase-management/purchase-order/index.vue'),
            meta: {
              title: '采购订单',
              icon: 'ep:document',
            },
          },
          {
            path: 'purchase-order-form',
            name: 'PurchaseOrderForm',
            component: () => import('#/views/cmge/purchase-management/purchase-order-form/index.vue'),
            meta: {
              title: '采购订单表单',
              hideInMenu: true,
              activePath: '/cmge/purchase/purchase-order',
            },
          },
          {
            path: 'purchase-inbound',
            name: 'PurchaseInboundList',
            component: () => import('#/views/cmge/purchase-management/purchase-inbound/index.vue'),
            meta: {
              title: '采购入库单',
              icon: 'ep:download',
            },
          },
          {
            path: 'purchase-inbound-form',
            name: 'PurchaseInboundForm',
            component: () => import('#/views/cmge/purchase-management/purchase-inbound-form/index.vue'),
            meta: {
              title: '采购入库单表单',
              hideInMenu: true,
              activePath: '/cmge/purchase/purchase-inbound',
            },
          },
        ],
      },
      // 库存管理（正式业务试点）
      {
        path: 'inventory-management',
        name: 'InventoryManagement',
        redirect: '/cmge/inventory-management/inventory-other-inbound',
        meta: {
          title: '库存管理',
          icon: 'ant-design:database-outlined',
        },
        children: [
          // 其他入库单列表
          {
            path: 'inventory-other-inbound',
            name: 'InventoryOtherInboundList',
            component: () => import('#/views/cmge/inventory-management/inventory-other-inbound/index.vue'),
            meta: {
              title: '其他入库单',
              icon: 'ep:download',
            },
          },
          // 其他入库单表单
          {
            path: 'inventory-other-inbound-form',
            name: 'InventoryOtherInboundForm',
            component: () => import('#/views/cmge/inventory-management/inventory-other-inbound-form/index.vue'),
            meta: {
              title: '其他入库单表单',
              hideInMenu: true,
              activePath: '/cmge/inventory-management/inventory-other-inbound',
            },
          },
          // 其他出库单列表
          {
            path: 'inventory-other-outbound',
            name: 'InventoryOtherOutboundList',
            component: () => import('#/views/cmge/inventory-management/inventory-other-outbound/index.vue'),
            meta: {
              title: '其他出库单',
              icon: 'ep:upload',
            },
          },
          // 其他出库单表单
          {
            path: 'inventory-other-outbound-form',
            name: 'InventoryOtherOutboundForm',
            component: () => import('#/views/cmge/inventory-management/inventory-other-outbound-form/index.vue'),
            meta: {
              title: '其他出库单表单',
              hideInMenu: true,
              activePath: '/cmge/inventory-management/inventory-other-outbound',
            },
          },
          // 库存余额查询
          {
            path: 'inventory-balance-query',
            name: 'InventoryBalanceQuery',
            component: () => import('#/views/cmge/inventory-query/balance/index.vue'),
            meta: {
              title: '库存余额查询',
              icon: 'ep:coin',
            },
          },
          // 库存流水查询
          {
            path: 'inventory-ledger-query',
            name: 'InventoryLedgerQuery',
            component: () => import('#/views/cmge/inventory-query/ledger/index.vue'),
            meta: {
              title: '库存流水查询',
              icon: 'ep:document-copy',
            },
          },
        ],
      },
    ],
  },
];

export default routes;

import type { RouteRecordRaw } from 'vue-router';

import { BasicLayout } from '#/layouts';

/**
 * CooMeng Low-Code Platform 路由配置
 */
const routes: RouteRecordRaw[] = [
  {
    path: '/cm-lowcode',
    name: 'CmLowcode',
    component: BasicLayout,
    meta: {
      title: 'CooMeng低代码',
      icon: 'ant-design:code-outlined',
      order: 50,
      hideInMenu: true, // 由后端动态菜单控制显示
    },
    children: [
      // 演示页面
      {
        path: 'demo',
        name: 'CmLowcodeDemo',
        component: () => import('#/views/cm-lowcode/demo/index.vue'),
        meta: {
          title: '渲染演示',
          icon: 'ant-design:play-circle-outlined',
        },
      },
      // 配置管理
      {
        path: 'config',
        name: 'CmLowcodeConfig',
        component: () => import('#/views/cm-lowcode/manager/config/index.vue'),
        meta: {
          title: '配置管理',
          icon: 'ant-design:setting-outlined',
        },
      },
      // 表单设计器
      {
        path: 'designer/form',
        name: 'CmLowcodeFormDesigner',
        component: () => import('#/views/cm-lowcode/designer/form/index.vue'),
        meta: {
          title: '表单设计器',
          icon: 'ant-design:form-outlined',
          hideInMenu: true,
          activePath: '/cm-lowcode/config',
        },
      },
      // 列表设计器
      {
        path: 'designer/list',
        name: 'CmLowcodeListDesigner',
        component: () => import('#/views/cm-lowcode/designer/list/index.vue'),
        meta: {
          title: '列表设计器',
          icon: 'ant-design:table-outlined',
          hideInMenu: true,
          activePath: '/cm-lowcode/config',
        },
      },
      // 主从表设计器
      {
        path: 'designer/master-detail',
        name: 'CmLowcodeMasterDetailDesigner',
        component: () => import('#/views/cm-lowcode/designer/master-detail/index.vue'),
        meta: {
          title: '主从表设计器',
          icon: 'ant-design:layout-outlined',
          hideInMenu: true,
          activePath: '/cm-lowcode/config',
        },
      },
      // 工作台设计器
      {
        path: 'designer/workbench',
        name: 'CmLowcodeWorkbenchDesigner',
        component: () => import('#/views/cm-lowcode/designer/workbench/index.vue'),
        meta: {
          title: '工作台设计器',
          icon: 'ant-design:dashboard-outlined',
          hideInMenu: true,
          activePath: '/cm-lowcode/config',
        },
      },
      // 数据源管理
      {
        path: 'datasource',
        name: 'CmLowcodeDatasource',
        component: () => import('#/views/cm-lowcode/manager/datasource/index.vue'),
        meta: {
          title: '数据源管理',
          icon: 'ant-design:database-outlined',
        },
      },
      // 业务数据源管理
      {
        path: 'business-datasource',
        name: 'CmLowcodeBusinessDatasource',
        component: () => import('#/views/cm-lowcode/manager/business-datasource/index.vue'),
        meta: {
          title: '业务数据源',
          icon: 'ant-design:api-outlined',
        },
      },
      // SQL执行监控
      {
        path: 'monitor',
        name: 'CmLowcodeMonitor',
        component: () => import('#/views/cm-lowcode/manager/monitor/index.vue'),
        meta: {
          title: 'SQL监控',
          icon: 'ant-design:monitor-outlined',
        },
      },
      // 审计日志
      {
        path: 'audit',
        name: 'CmLowcodeAudit',
        component: () => import('#/views/cm-lowcode/manager/audit/index.vue'),
        meta: {
          title: '审计日志',
          icon: 'ant-design:audit-outlined',
        },
      },
    ],
  },
];

export default routes;

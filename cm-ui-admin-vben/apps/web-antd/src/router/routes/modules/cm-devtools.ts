import type { RouteRecordRaw } from 'vue-router';
import { BasicLayout } from '#/layouts';

/**
 * CooMeng Dev Tools - 开发工具路由配置
 * 从 MG-A 系统迁移
 */
const routes: RouteRecordRaw[] = [
  {
    path: '/cm-devtools',
    name: 'CmDevtools',
    component: BasicLayout,
    meta: {
      title: '开发工具',
      icon: 'ant-design:tool-outlined',
      order: 60,
      hideInMenu: true, // 由后端动态菜单控制显示
    },
    children: [
      // CodeEditor 测试
      {
        path: 'code-editor',
        name: 'CmDevtoolsCodeEditor',
        component: () => import('#/views/cm-devtools/code-editor/index.vue'),
        meta: {
          title: 'CodeEditor测试',
          icon: 'ant-design:code-outlined',
        },
      },
      // SQL Builder 测试
      {
        path: 'sql-builder',
        name: 'CmDevtoolsSqlBuilder',
        component: () => import('#/views/cm-devtools/sql-builder/index.vue'),
        meta: {
          title: 'SqlBuilder测试',
          icon: 'ant-design:database-outlined',
        },
      },
      // ConfigTester 测试
      {
        path: 'config-tester',
        name: 'CmDevtoolsConfigTester',
        component: () => import('#/views/cm-devtools/config-tester/index.vue'),
        meta: {
          title: 'ConfigTester测试',
          icon: 'ant-design:experiment-outlined',
        },
      },
      // VersionManager 测试
      {
        path: 'version-manager',
        name: 'CmDevtoolsVersionManager',
        component: () => import('#/views/cm-devtools/version-manager/index.vue'),
        meta: {
          title: 'VersionManager测试',
          icon: 'ant-design:history-outlined',
        },
      },
    ],
  },
];

export default routes;

import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/system/notify-message',
    component: () => import('#/views/system/notify/my/index.vue'),
    name: 'MyNotifyMessage',
    meta: {
      title: '我的站内信',
      icon: 'ant-design:message-filled',
      hideInMenu: true,
    },
  },
  {
    path: '/system/menu-permission',
    component: () => import('#/views/system/menu-permission/index.vue'),
    name: 'SystemMenuPermission',
    meta: {
      title: '菜单权限',
      icon: 'ant-design:security-scan-outlined',
      hideInMenu: true, // 隐藏，由后端动态菜单控制显示
    },
  },
];

export default routes;

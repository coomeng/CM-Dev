<script lang="ts" setup>
import type { SystemMenuApi } from '#/api/system/menu';
import type { SystemPostApi } from '#/api/system/post';
import type { SystemRoleApi } from '#/api/system/role';
import type { SystemUserApi } from '#/api/system/user';

import { computed, onMounted, ref, shallowRef, watch } from 'vue';

import { DocAlert, Page } from '@vben/common-ui';

import {
  Card,
  Input,
  message,
  Spin,
  Tabs,
  Tree,
  type TreeProps,
} from 'ant-design-vue';

import { getMenuSimpleList } from '#/api/system/menu';
import {
  assignPostMenu,
  assignRoleMenu,
  assignUserAddMenus,
  assignUserExcludeMenus,
  getPostMenuIds,
  getRoleMenuIds,
  getUserAddMenuIds,
  getUserExcludeMenuIds,
} from '#/api/system/menu-permission';
import { getPostSimpleList } from '#/api/system/post';
import { getRoleSimpleList } from '#/api/system/role';
import { getUserSimpleList } from '#/api/system/user';

const activeKey = ref('role');
const loading = ref(false);
const saving = ref(false);

// ========== 数据 ==========
const menuList = ref<SystemMenuApi.Menu[]>([]);
const roleList = ref<SystemRoleApi.Role[]>([]);
const postList = ref<SystemPostApi.Post[]>([]);
const userList = ref<SystemUserApi.User[]>([]);

// 当前选中
const selectedRoleId = ref<number>();
const selectedPostId = ref<number>();
const selectedUserId = ref<number>();

// 搜索
const roleSearch = ref('');
const postSearch = ref('');
const userSearch = ref('');

// 选中的菜单
const checkedRoleMenuIds = ref<number[]>([]);
const checkedPostMenuIds = ref<number[]>([]);
const checkedUserAddMenuIds = ref<number[]>([]);
const checkedUserExcludeMenuIds = ref<number[]>([]);

// ========== 菜单树 ==========
const menuTreeData = shallowRef<TreeProps['treeData']>([]);
const expandedKeys = ref<number[]>([]);

function buildMenuTree(
  menus: SystemMenuApi.Menu[],
  parentId = 0,
): TreeProps['treeData'] {
  const children = menus.filter((m) => m.parentId === parentId);
  return children.map((menu) => ({
    key: menu.id,
    title: menu.name,
    children: buildMenuTree(menus, menu.id),
  }));
}

function getFirstLevelMenuIds(menus: SystemMenuApi.Menu[]): number[] {
  // 只展开第一层菜单
  return menus.filter((m) => m.parentId === 0).map((m) => m.id);
}

// ========== 过滤列表 ==========
const filteredRoleList = computed(() => {
  if (!roleSearch.value) return roleList.value;
  return roleList.value.filter((r) =>
    r.name?.toLowerCase().includes(roleSearch.value.toLowerCase()),
  );
});

const filteredPostList = computed(() => {
  if (!postSearch.value) return postList.value;
  return postList.value.filter((p) =>
    p.name?.toLowerCase().includes(postSearch.value.toLowerCase()),
  );
});

const filteredUserList = computed(() => {
  if (!userSearch.value) return userList.value;
  return userList.value.filter(
    (u) =>
      u.nickname?.toLowerCase().includes(userSearch.value.toLowerCase()) ||
      u.username?.toLowerCase().includes(userSearch.value.toLowerCase()),
  );
});

// ========== 初始化 ==========
async function init() {
  loading.value = true;
  try {
    const [menus, roles, posts, users] = await Promise.all([
      getMenuSimpleList(),
      getRoleSimpleList(),
      getPostSimpleList(),
      getUserSimpleList(),
    ]);
    menuList.value = menus;
    roleList.value = roles;
    postList.value = posts;
    userList.value = users;
    menuTreeData.value = buildMenuTree(menus);
    expandedKeys.value = getFirstLevelMenuIds(menus);
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  init();
});

// ========== 角色选择 ==========
async function handleRoleSelect(roleId: number) {
  selectedRoleId.value = roleId;
  loading.value = true;
  try {
    checkedRoleMenuIds.value = await getRoleMenuIds(roleId);
  } finally {
    loading.value = false;
  }
}

async function handleSaveRoleMenu() {
  if (!selectedRoleId.value) {
    message.warning('请先选择角色');
    return;
  }
  saving.value = true;
  try {
    await assignRoleMenu(selectedRoleId.value, checkedRoleMenuIds.value);
    message.success('保存成功');
  } finally {
    saving.value = false;
  }
}

// ========== 岗位选择 ==========
async function handlePostSelect(postId: number) {
  selectedPostId.value = postId;
  loading.value = true;
  try {
    checkedPostMenuIds.value = await getPostMenuIds(postId);
  } finally {
    loading.value = false;
  }
}

async function handleSavePostMenu() {
  if (!selectedPostId.value) {
    message.warning('请先选择岗位');
    return;
  }
  saving.value = true;
  try {
    await assignPostMenu(selectedPostId.value, checkedPostMenuIds.value);
    message.success('保存成功');
  } finally {
    saving.value = false;
  }
}

// ========== 用户选择 ==========
async function handleUserSelect(userId: number) {
  selectedUserId.value = userId;
  loading.value = true;
  try {
    const [addMenus, excludeMenus] = await Promise.all([
      getUserAddMenuIds(userId),
      getUserExcludeMenuIds(userId),
    ]);
    checkedUserAddMenuIds.value = addMenus;
    checkedUserExcludeMenuIds.value = excludeMenus;
  } finally {
    loading.value = false;
  }
}

async function handleSaveUserAddMenu() {
  if (!selectedUserId.value) {
    message.warning('请先选择用户');
    return;
  }
  saving.value = true;
  try {
    await assignUserAddMenus(selectedUserId.value, checkedUserAddMenuIds.value);
    message.success('保存成功');
  } finally {
    saving.value = false;
  }
}

async function handleSaveUserExcludeMenu() {
  if (!selectedUserId.value) {
    message.warning('请先选择用户');
    return;
  }
  saving.value = true;
  try {
    await assignUserExcludeMenus(
      selectedUserId.value,
      checkedUserExcludeMenuIds.value,
    );
    message.success('保存成功');
  } finally {
    saving.value = false;
  }
}

// ========== 清空选择 ==========
watch(activeKey, () => {
  selectedRoleId.value = undefined;
  selectedPostId.value = undefined;
  selectedUserId.value = undefined;
  checkedRoleMenuIds.value = [];
  checkedPostMenuIds.value = [];
  checkedUserAddMenuIds.value = [];
  checkedUserExcludeMenuIds.value = [];
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="菜单权限" url="https://doc.coomeng.cn/menu-permission" />
    </template>

    <Spin :spinning="loading">
      <Tabs v-model:activeKey="activeKey" type="card" :destroyInactiveTabPane="false">
        <!-- 按角色分配 -->
        <Tabs.TabPane key="role" tab="按角色分配">
          <div class="flex gap-4">
            <!-- 角色列表 -->
            <Card title="角色列表" class="w-1/4">
              <template #extra>
                <Input.Search
                  v-model:value="roleSearch"
                  placeholder="搜索角色"
                  allow-clear
                  size="small"
                  style="width: 150px"
                />
              </template>
              <div class="h-[500px] overflow-auto">
                <div
                  v-for="role in filteredRoleList"
                  :key="role.id"
                  class="cursor-pointer rounded px-3 py-2 hover:bg-gray-100"
                  :class="{
                    'bg-blue-100': selectedRoleId === role.id,
                  }"
                  @click="handleRoleSelect(role.id!)"
                >
                  {{ role.name }}
                </div>
              </div>
            </Card>
            <!-- 菜单树 -->
            <Card title="菜单权限" class="flex-1">
              <template #extra>
                <a-button
                  type="primary"
                  :loading="saving"
                  :disabled="!selectedRoleId"
                  @click="handleSaveRoleMenu"
                >
                  保存
                </a-button>
              </template>
              <div class="h-[500px] overflow-auto">
                <Tree
                  v-model:checkedKeys="checkedRoleMenuIds"
                  v-model:expandedKeys="expandedKeys"
                  :tree-data="menuTreeData"
                  checkable
                  :height="450"
                  virtual
                />
              </div>
            </Card>
          </div>
        </Tabs.TabPane>

        <!-- 按岗位分配 -->
        <Tabs.TabPane key="post" tab="按岗位分配">
          <div class="flex gap-4">
            <!-- 岗位列表 -->
            <Card title="岗位列表" class="w-1/4">
              <template #extra>
                <Input.Search
                  v-model:value="postSearch"
                  placeholder="搜索岗位"
                  allow-clear
                  size="small"
                  style="width: 150px"
                />
              </template>
              <div class="h-[500px] overflow-auto">
                <div
                  v-for="post in filteredPostList"
                  :key="post.id"
                  class="cursor-pointer rounded px-3 py-2 hover:bg-gray-100"
                  :class="{
                    'bg-blue-100': selectedPostId === post.id,
                  }"
                  @click="handlePostSelect(post.id!)"
                >
                  {{ post.name }}
                </div>
              </div>
            </Card>
            <!-- 菜单树 -->
            <Card title="菜单权限" class="flex-1">
              <template #extra>
                <a-button
                  type="primary"
                  :loading="saving"
                  :disabled="!selectedPostId"
                  @click="handleSavePostMenu"
                >
                  保存
                </a-button>
              </template>
              <div class="h-[500px] overflow-auto">
                <Tree
                  v-model:checkedKeys="checkedPostMenuIds"
                  v-model:expandedKeys="expandedKeys"
                  :tree-data="menuTreeData"
                  checkable
                  :height="450"
                  virtual
                />
              </div>
            </Card>
          </div>
        </Tabs.TabPane>

        <!-- 按人员分配 -->
        <Tabs.TabPane key="user" tab="按人员分配">
          <div class="flex gap-4">
            <!-- 用户列表 -->
            <Card title="用户列表" class="w-1/4">
              <template #extra>
                <Input.Search
                  v-model:value="userSearch"
                  placeholder="搜索用户"
                  allow-clear
                  size="small"
                  style="width: 150px"
                />
              </template>
              <div class="h-[500px] overflow-auto">
                <div
                  v-for="user in filteredUserList"
                  :key="user.id"
                  class="cursor-pointer rounded px-3 py-2 hover:bg-gray-100"
                  :class="{
                    'bg-blue-100': selectedUserId === user.id,
                  }"
                  @click="handleUserSelect(user.id!)"
                >
                  {{ user.nickname }} ({{ user.username }})
                </div>
              </div>
            </Card>
            <!-- 菜单树 - 增加 -->
            <Card title="增加的菜单" class="flex-1">
              <template #extra>
                <a-button
                  type="primary"
                  :loading="saving"
                  :disabled="!selectedUserId"
                  @click="handleSaveUserAddMenu"
                >
                  保存
                </a-button>
              </template>
              <div class="h-[500px] overflow-auto">
                <Tree
                  v-model:checkedKeys="checkedUserAddMenuIds"
                  v-model:expandedKeys="expandedKeys"
                  :tree-data="menuTreeData"
                  checkable
                  :height="450"
                  virtual
                />
              </div>
            </Card>
            <!-- 菜单树 - 排除 -->
            <Card title="排除的菜单" class="flex-1">
              <template #extra>
                <a-button
                  type="primary"
                  danger
                  :loading="saving"
                  :disabled="!selectedUserId"
                  @click="handleSaveUserExcludeMenu"
                >
                  保存
                </a-button>
              </template>
              <div class="h-[500px] overflow-auto">
                <Tree
                  v-model:checkedKeys="checkedUserExcludeMenuIds"
                  v-model:expandedKeys="expandedKeys"
                  :tree-data="menuTreeData"
                  checkable
                  :height="450"
                  virtual
                />
              </div>
            </Card>
          </div>
        </Tabs.TabPane>
      </Tabs>
    </Spin>
  </Page>
</template>

import { requestClient } from '#/api/request';

export namespace SystemMenuPermissionApi {
  /** 菜单权限分配请求 */
  export interface AssignMenuReqVO {
    targetId: number;
    targetType: 'role' | 'post' | 'user';
    menuIds: number[];
    userMenuType?: number; // 1=增加 2=排除
    reason?: string;
    expireTime?: string;
  }

  /** 用户菜单权限详情 */
  export interface UserMenuDetail {
    menuId: number;
    menuName: string;
    hasPermission: boolean;
    sources: string[];
    roleNames: string[];
    postNames: string[];
    userMenuType?: number;
    reason?: string;
    expireTime?: string;
  }
}

// ========== 角色菜单 ==========

/** 获取角色的菜单编号列表 */
export async function getRoleMenuIds(roleId: number) {
  return requestClient.get<number[]>(
    `/system/menu-permission/role/menu-ids?roleId=${roleId}`,
  );
}

/** 分配角色的菜单权限 */
export async function assignRoleMenu(roleId: number, menuIds: number[]) {
  return requestClient.post('/system/menu-permission/role/assign', {
    targetId: roleId,
    targetType: 'role',
    menuIds,
  });
}

// ========== 岗位菜单 ==========

/** 获取岗位的菜单编号列表 */
export async function getPostMenuIds(postId: number) {
  return requestClient.get<number[]>(
    `/system/menu-permission/post/menu-ids?postId=${postId}`,
  );
}

/** 分配岗位的菜单权限 */
export async function assignPostMenu(postId: number, menuIds: number[]) {
  return requestClient.post('/system/menu-permission/post/assign', {
    targetId: postId,
    targetType: 'post',
    menuIds,
  });
}

// ========== 用户菜单 ==========

/** 获取用户的菜单权限详情 */
export async function getUserMenuDetails(userId: number) {
  return requestClient.get<SystemMenuPermissionApi.UserMenuDetail[]>(
    `/system/menu-permission/user/details?userId=${userId}`,
  );
}

/** 获取用户增加的菜单编号列表 */
export async function getUserAddMenuIds(userId: number) {
  return requestClient.get<number[]>(
    `/system/menu-permission/user/add-menu-ids?userId=${userId}`,
  );
}

/** 获取用户排除的菜单编号列表 */
export async function getUserExcludeMenuIds(userId: number) {
  return requestClient.get<number[]>(
    `/system/menu-permission/user/exclude-menu-ids?userId=${userId}`,
  );
}

/** 分配用户增加的菜单 */
export async function assignUserAddMenus(userId: number, menuIds: number[]) {
  return requestClient.post('/system/menu-permission/user/assign-add', {
    targetId: userId,
    menuIds,
  });
}

/** 分配用户排除的菜单 */
export async function assignUserExcludeMenus(
  userId: number,
  menuIds: number[],
) {
  return requestClient.post('/system/menu-permission/user/assign-exclude', {
    targetId: userId,
    menuIds,
  });
}

/** 设置用户单个菜单权限（支持临时授权） */
export async function assignUserSingleMenu(
  userId: number,
  menuIds: number[],
  type: number,
  reason?: string,
  expireTime?: string,
) {
  return requestClient.post('/system/menu-permission/user/assign-single', {
    targetId: userId,
    menuIds,
    userMenuType: type,
    reason,
    expireTime,
  });
}

/** 删除用户的菜单配置 */
export async function deleteUserMenu(userId: number, menuId: number) {
  return requestClient.delete(
    `/system/menu-permission/user/delete?userId=${userId}&menuId=${menuId}`,
  );
}

/** 计算用户最终的菜单编号列表 */
export async function calculateUserMenuIds(userId: number) {
  return requestClient.get<number[]>(
    `/system/menu-permission/user/final-menu-ids?userId=${userId}`,
  );
}

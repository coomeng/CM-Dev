<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 权限配置页面
 * 配置低代码页面的访问权限
 */
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { Page } from '@vben/common-ui'
import { IconifyIcon } from '@vben/icons'
import type { PermissionConfig as HookPermissionConfig } from '../../shared/hooks/usePermission'
import { savePermissions } from '../../shared/api/lowcodeApi'
import type { PermissionConfig } from '../../shared/api/lowcodeApi'
import { getSimpleRoleList } from '#/api/system/role'

defineOptions({ name: 'CmLowcodePermissionConfig' })

const props = defineProps<{
  configId?: string
  configCode?: string
  fields?: Array<{ field: string; label: string }>
  buttons?: Array<{ key: string; label: string }>
  initialConfig?: PermissionConfig
}>()

const emit = defineEmits<{
  (e: 'save', config: PermissionConfig): void
}>()

const saving = ref(false)

// 权限配置
const permissionConfig = reactive<PermissionConfig>({
  viewRoles: [],
  editRoles: [],
  deleteRoles: [],
  fieldPermissions: [],
  buttonPermissions: [],
  dataScope: { type: 'all' },
})

// 角色列表（从后端加载）
const roleList = ref<Array<{ id: number; code: string; name: string }>>([])

// 数据权限类型
const dataScopeTypes = [
  { value: 'all', label: '全部数据' },
  { value: 'dept', label: '本部门数据' },
  { value: 'deptAndChild', label: '本部门及下级数据' },
  { value: 'self', label: '仅本人数据' },
  { value: 'system', label: '跟随系统角色' },
  { value: 'custom', label: '自定义SQL' },
]

onMounted(async () => {
  // 加载角色列表
  const roles = await getSimpleRoleList()
  roleList.value = (roles || []).map((r: any) => ({
    id: r.id,
    code: r.code || r.name,
    name: r.name,
  }))
  // 加载初始配置
  if (props.initialConfig) {
    Object.assign(permissionConfig, props.initialConfig)
  }
})

// 添加字段权限
function addFieldPermission() {
  permissionConfig.fieldPermissions?.push({
    field: '',
    view: [],
    edit: [],
    hidden: [],
  })
}

// 删除字段权限
function removeFieldPermission(index: number) {
  permissionConfig.fieldPermissions?.splice(index, 1)
}

// 添加按钮权限
function addButtonPermission() {
  permissionConfig.buttonPermissions?.push({
    key: '',
    permissions: [],
  })
}

// 删除按钮权限
function removeButtonPermission(index: number) {
  permissionConfig.buttonPermissions?.splice(index, 1)
}

// 保存配置
async function handleSave() {
  if (!props.configCode) {
    message.warning('缺少配置编码')
    return
  }
  saving.value = true
  try {
    await savePermissions(props.configCode, { ...permissionConfig })
    emit('save', { ...permissionConfig })
    message.success('权限配置已保存')
  } catch (e: any) {
    message.error('保存失败: ' + (e.message || '未知错误'))
  } finally {
    saving.value = false
  }
}

// 重置配置
function handleReset() {
  permissionConfig.viewRoles = []
  permissionConfig.editRoles = []
  permissionConfig.deleteRoles = []
  permissionConfig.fieldPermissions = []
  permissionConfig.buttonPermissions = []
  permissionConfig.dataScope = { type: 'all' }
}
</script>

<template>
  <div class="permission-config">
    <a-card title="页面权限" :bordered="false" class="mb-4">
      <a-form layout="vertical">
        <a-row :gutter="16">
          <a-col :span="8">
            <a-form-item label="可查看角色">
              <a-select
                v-model:value="permissionConfig.viewRoles"
                mode="multiple"
                placeholder="选择可查看的角色"
                :options="roleList.map(r => ({ value: r.code, label: r.name }))"
              />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="可编辑角色">
              <a-select
                v-model:value="permissionConfig.editRoles"
                mode="multiple"
                placeholder="选择可编辑的角色"
                :options="roleList.map(r => ({ value: r.code, label: r.name }))"
              />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="可删除角色">
              <a-select
                v-model:value="permissionConfig.deleteRoles"
                mode="multiple"
                placeholder="选择可删除的角色"
                :options="roleList.map(r => ({ value: r.code, label: r.name }))"
              />
            </a-form-item>
          </a-col>
        </a-row>
      </a-form>
    </a-card>

    <a-card title="字段权限" :bordered="false" class="mb-4">
      <template #extra>
        <a-button type="primary" size="small" @click="addFieldPermission">
          <template #icon><IconifyIcon icon="lucide:plus" /></template>
          添加
        </a-button>
      </template>

      <a-table
        :data-source="permissionConfig.fieldPermissions"
        :pagination="false"
        size="small"
      >
        <a-table-column title="字段" dataIndex="field" width="150">
          <template #default="{ record }">
            <a-select
              v-model:value="record.field"
              placeholder="选择字段"
              style="width: 100%"
              :options="props.fields?.map(f => ({ value: f.field, label: f.label }))"
            />
          </template>
        </a-table-column>
        <a-table-column title="可查看角色" dataIndex="view" width="200">
          <template #default="{ record }">
            <a-select
              v-model:value="record.view"
              mode="multiple"
              placeholder="选择角色"
              style="width: 100%"
              :options="roleList.map(r => ({ value: r.code, label: r.name }))"
            />
          </template>
        </a-table-column>
        <a-table-column title="可编辑角色" dataIndex="edit" width="200">
          <template #default="{ record }">
            <a-select
              v-model:value="record.edit"
              mode="multiple"
              placeholder="选择角色"
              style="width: 100%"
              :options="roleList.map(r => ({ value: r.code, label: r.name }))"
            />
          </template>
        </a-table-column>
        <a-table-column title="隐藏角色" dataIndex="hidden" width="200">
          <template #default="{ record }">
            <a-select
              v-model:value="record.hidden"
              mode="multiple"
              placeholder="选择角色"
              style="width: 100%"
              :options="roleList.map(r => ({ value: r.code, label: r.name }))"
            />
          </template>
        </a-table-column>
        <a-table-column title="操作" width="80">
          <template #default="{ index }">
            <a-button type="link" danger size="small" @click="removeFieldPermission(index)">
              删除
            </a-button>
          </template>
        </a-table-column>
      </a-table>
    </a-card>

    <a-card title="按钮权限" :bordered="false" class="mb-4">
      <template #extra>
        <a-button type="primary" size="small" @click="addButtonPermission">
          <template #icon><IconifyIcon icon="lucide:plus" /></template>
          添加
        </a-button>
      </template>

      <a-table
        :data-source="permissionConfig.buttonPermissions"
        :pagination="false"
        size="small"
      >
        <a-table-column title="按钮" dataIndex="key" width="200">
          <template #default="{ record }">
            <a-select
              v-model:value="record.key"
              placeholder="选择按钮"
              style="width: 100%"
              :options="props.buttons?.map(b => ({ value: b.key, label: b.label }))"
            />
          </template>
        </a-table-column>
        <a-table-column title="所需权限标识" dataIndex="permissions">
          <template #default="{ record }">
            <a-select
              v-model:value="record.permissions"
              mode="tags"
              placeholder="输入权限标识，如: system:user:create"
              style="width: 100%"
            />
          </template>
        </a-table-column>
        <a-table-column title="操作" width="80">
          <template #default="{ index }">
            <a-button type="link" danger size="small" @click="removeButtonPermission(index)">
              删除
            </a-button>
          </template>
        </a-table-column>
      </a-table>
    </a-card>

    <a-card title="数据权限" :bordered="false" class="mb-4">
      <a-form layout="vertical">
        <a-form-item label="数据范围">
          <a-radio-group v-model:value="permissionConfig.dataScope!.type">
            <a-radio-button
              v-for="item in dataScopeTypes"
              :key="item.value"
              :value="item.value"
            >
              {{ item.label }}
            </a-radio-button>
          </a-radio-group>
        </a-form-item>
        <a-form-item
          v-if="permissionConfig.dataScope?.type === 'custom'"
          label="自定义SQL条件"
        >
          <a-textarea
            v-model:value="permissionConfig.dataScope!.customSql"
            :rows="3"
            placeholder="例如: dept_id IN (1, 2, 3)"
          />
        </a-form-item>
      </a-form>
    </a-card>

    <div class="footer-actions">
      <a-space>
        <a-button type="primary" :loading="saving" @click="handleSave">
          <template #icon><IconifyIcon icon="lucide:save" /></template>
          保存配置
        </a-button>
        <a-button @click="handleReset">重置</a-button>
      </a-space>
    </div>
  </div>
</template>

<style scoped>
.permission-config {
  padding: 16px;
}

.mb-4 {
  margin-bottom: 16px;
}

.footer-actions {
  text-align: center;
  padding: 16px;
  background: #fff;
  border-radius: 6px;
}
</style>

<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 动态字段组件
 * 根据字段Schema渲染对应的表单控件
 */
import { computed, ref, watch, onMounted, watchEffect, nextTick } from 'vue'
import { Tag as ATag } from 'ant-design-vue'
import dayjs from 'dayjs'
import type { FormFieldSchema } from '../../shared/types/form'
import { getSimpleUserList } from '#/api/system/user'
import { getSimpleDeptList } from '#/api/system/dept'
import { getDictOptions } from '@vben/hooks'
import { requestClient } from '#/api/request'
import { FileUpload, ImageUpload } from '#/components/upload'
import { uploadFile } from '#/api/infra/file'
import EditableTable from './EditableTable.vue'
import { getRegisteredComponent } from '../../shared/componentRegistry'

defineOptions({ name: 'CmLowcodeDynamicField' })

const props = defineProps<{
  schema: FormFieldSchema
  value?: any
  disabled?: boolean
  formData?: Record<string, any>
}>()

const emit = defineEmits<{
  (e: 'update:value', value: any): void
}>()

// 是否为日期类型字段
const isDateType = computed(() => ['date', 'datetime'].includes(props.schema.type as string))

// 将各种日期值转为dayjs对象（ADatePicker要求dayjs）
function parseDateValue(val: any): any {
  if (!val || !isDateType.value) return val
  if (dayjs.isDayjs(val)) return val
  const d = dayjs(val)
  return d.isValid() ? d : val
}

// 内部值（根据字段类型选择解析方式）
const innerValue = ref(props.value)

// 选项列表(用于select/radio/checkbox等)
const options = ref<any[]>([])

// 加载状态
const loading = ref(false)

// 是否为用户/部门选择器类型
const isUserType = computed(() => ['user', 'dept'].includes(props.schema.type as string))

// 解析用户选择器的值（DB返回字符串"118"，select选项value是数字118）
function parseUserValue(val: any): any {
  if (!val || !isUserType.value) return val
  // 如果是数组（旧cascader值如["dept_103",118]），取最后一个元素（用户ID）
  if (Array.isArray(val)) return val[val.length - 1]
  // 如果是JSON数组字符串（如 '["dept_103",118]'），解析后取用户ID
  if (typeof val === 'string' && val.startsWith('[')) {
    try {
      const arr = JSON.parse(val)
      if (Array.isArray(arr)) return arr[arr.length - 1]
    } catch { /* ignore */ }
  }
  // 如果是纯数字字符串，转为数字
  if (typeof val === 'string' && /^\d+$/.test(val)) return Number(val)
  return val
}

// 同步外部值
watch(() => props.value, (val) => {
  innerValue.value = isUserType.value ? parseUserValue(val) : parseDateValue(val)
  // user cascader模式：单个userId需要重建为cascader路径数组
  if (isUserType.value && (props.schema as any).displayStyle === 'cascader'
    && innerValue.value != null && !Array.isArray(innerValue.value) && options.value.length) {
    const userId = typeof innerValue.value === 'string' ? Number(innerValue.value) : innerValue.value
    for (const dept of options.value) {
      const user = dept.children?.find((u: any) => u.value === userId)
      if (user) {
        innerValue.value = [dept.value, user.value]
        break
      }
    }
  }
  nextTick(() => normalizeValueType())
}, { immediate: true })

// 值变化处理
function handleChange(val: any) {
  innerValue.value = val
  // 日期类型：输出格式化字符串给外部（后端需要字符串）
  if (isDateType.value && dayjs.isDayjs(val)) {
    emit('update:value', val.format('YYYY-MM-DD HH:mm:ss'))
  } else if (isUserType.value && (props.schema as any).displayStyle === 'cascader' && Array.isArray(val)) {
    // cascader用户选择器：只存储用户ID（数组最后一个元素）
    emit('update:value', val[val.length - 1])
  } else {
    emit('update:value', val)
  }
}

// 是否需要加载选项
const needLoadOptions = computed(() => {
  return ['select', 'multiSelect', 'inputSelect', 'radio', 'checkbox', 'cascader', 'treeSelect', 'user', 'dept', 'status'].includes(props.schema.type as string)
})

// 选项加载后，规范化 innerValue 的类型使其与 option.value 一致（解决 number/string 不匹配导致 select 显示原始值）
function normalizeValueType() {
  if (!options.value.length || innerValue.value == null || innerValue.value === '') return
  const cur = innerValue.value
  if (options.value.some(opt => opt.value === cur)) return
  const match = options.value.find(opt => String(opt.value) === String(cur))
  if (match) {
    innerValue.value = match.value
  }
}

// 加载选项数据
onMounted(async () => {
  if (needLoadOptions.value) {
    await loadOptions()
    normalizeValueType()
  }
})

// 加载选项数据
async function loadOptions() {
  // 特殊类型：用户选择器
  if ((props.schema.type as string) === 'user') {
    await loadUserOptions()
    return
  }

  // 特殊类型：部门选择器
  if ((props.schema.type as string) === 'dept') {
    await loadDeptOptions()
    return
  }

  // 特殊类型：状态字段（与MG-A系统保持一致，只读显示）
  if ((props.schema.type as string) === 'status') {
    options.value = (props.schema as any).options || [
      { label: '制单', value: 'draft', color: 'success' },
      { label: '审批中', value: 'pending', color: '#fa8c16' },  // 橙色
      { label: '生效', value: 'effective', color: '#2ED573' },
      { label: '修改', value: 'modifying', color: '#eb2f96' },  // 玫红色
      { label: '已驳回', value: 'rejected', color: 'error' },
      { label: '已作废', value: 'cancelled', color: 'default' },
    ]
    return
  }

  // 兼容两种格式：DataSourceConfig 对象 或 扁平字符串（主从表设计器）
  const rawDs = props.schema.dataSource
  const schema = props.schema as any
  const ds = rawDs && typeof rawDs === 'object'
    ? rawDs
    : typeof rawDs === 'string'
      ? { type: rawDs, dictType: schema.dictType, businessKey: schema.businessKey, apiUrl: schema.apiUrl, businessApiUrl: schema.businessApiUrl, businessLabelField: schema.businessLabelField, businessValueField: schema.businessValueField }
      : null

  if (!ds) {
    options.value = schema.options || []
    return
  }

  loading.value = true
  try {
    switch (ds.type) {
      case 'static':
        options.value = (ds as any).options || (ds as any).staticData || schema.options || []
        break
      case 'dict':
        options.value = await loadDictOptions(ds.dictType)
        break
      case 'business':
        options.value = await loadBusinessOptions(ds as any)
        break
      case 'api':
        options.value = await loadApiOptions(ds.apiUrl, ds.params)
        break
      default:
        options.value = []
    }
  } catch (e) {
    console.error('加载选项失败:', e)
    options.value = []
  } finally {
    loading.value = false
  }
}

// 加载用户选项
async function loadUserOptions() {
  loading.value = true
  try {
    const userList = await getSimpleUserList()
    const displayStyle = (props.schema as any).displayStyle || 'select'

    if (displayStyle === 'treeSelect' || displayStyle === 'cascader') {
      // 树形结构（按部门分组）
      options.value = buildUserTree(userList || [])
    } else {
      // 扁平列表
      options.value = (userList || []).map((u: any) => ({
        label: u.nickname || u.username,
        value: u.id,
      }))
    }

    // cascader模式：DB存的是单个用户ID，需要重建为cascader路径数组
    if (displayStyle === 'cascader' && innerValue.value && !Array.isArray(innerValue.value)) {
      const userId = typeof innerValue.value === 'string' ? Number(innerValue.value) : innerValue.value
      for (const dept of options.value) {
        const user = dept.children?.find((u: any) => u.value === userId)
        if (user) {
          innerValue.value = [dept.value, user.value]
          break
        }
      }
    }
  } catch (e) {
    console.error('加载用户列表失败:', e)
    options.value = []
  } finally {
    loading.value = false
  }
}

// 构建用户树形结构
function buildUserTree(userList: any[]): any[] {
  // 按部门分组
  const deptMap = new Map<string, any[]>()
  userList.forEach(u => {
    const deptId = u.deptId || 'unknown'
    const deptName = u.deptName || '未分配部门'
    if (!deptMap.has(deptId)) {
      deptMap.set(deptId, [])
    }
    deptMap.get(deptId)!.push({
      title: u.nickname || u.username,
      label: u.nickname || u.username,
      value: u.id,
      key: u.id,
      isLeaf: true,
    })
  })

  // 构建树
  const tree: any[] = []
  deptMap.forEach((users, deptId) => {
    const deptName = userList.find(u => u.deptId === deptId)?.deptName || '未分配部门'
    tree.push({
      title: deptName,
      label: deptName,
      value: `dept_${deptId}`,
      key: `dept_${deptId}`,
      children: users,
      selectable: false,
    })
  })
  return tree
}

// 加载部门选项
async function loadDeptOptions() {
  loading.value = true
  try {
    const deptList = await getSimpleDeptList()
    const displayStyle = (props.schema as any).displayStyle || 'treeSelect'

    if (displayStyle === 'select') {
      // 扁平列表
      options.value = flattenDeptTree(deptList || [])
    } else {
      // 树形结构
      options.value = buildDeptTree(deptList || [])
    }
  } catch (e) {
    console.error('加载部门列表失败:', e)
    options.value = []
  } finally {
    loading.value = false
  }
}

// 构建部门树形结构
function buildDeptTree(deptList: any[]): any[] {
  return (deptList || []).map((d: any) => ({
    title: d.name,
    label: d.name,
    value: d.id,
    key: d.id,
    children: d.children ? buildDeptTree(d.children) : undefined,
  }))
}

// 扁平化部门树
function flattenDeptTree(deptList: any[], result: any[] = []): any[] {
  deptList.forEach(d => {
    result.push({ label: d.name, value: d.id })
    if (d.children?.length) {
      flattenDeptTree(d.children, result)
    }
  })
  return result
}

// 从字典加载选项
async function loadDictOptions(dictType?: string): Promise<any[]> {
  if (!dictType) return []
  // 从系统字典Store获取（已缓存，同步返回）
  const ds = props.schema.dataSource as any
  const valueType = ds?.valueType || 'string'
  const dictList = getDictOptions(dictType, valueType)
  return dictList.map((d: any) => ({
    label: d.label,
    value: d.value,
    color: d.colorType || undefined,
  }))
}

// 从业务数据源加载选项（优先使用设计器冗余写入的字段，兜底从后端查询配置）
async function loadBusinessOptions(ds: any): Promise<any[]> {
  let apiUrl = ds?.businessApiUrl
  let labelField = ds?.businessLabelField || 'name'
  let valueField = ds?.businessValueField || 'id'
  // 兜底：旧schema只有businessKey没有冗余URL时，从后端查询业务数据源配置
  if (!apiUrl && ds?.businessKey) {
    try {
      const dsList = await requestClient.get<any[]>('/cm-lowcode/business-datasource/list-by-module')
      const found = (dsList || []).find((d: any) => d.key === ds.businessKey)
      if (found) {
        apiUrl = found.apiUrl
        labelField = found.labelField || labelField
        valueField = found.valueField || valueField
      }
    } catch (e) {
      console.warn('[loadBusinessOptions] 查询业务数据源配置失败:', e)
    }
  }
  if (!apiUrl) return []
  try {
    const list = await requestClient.get<any[]>(apiUrl)
    return (list || []).map(item => ({
      label: item[labelField] || item.name || item.id,
      value: item[valueField] ?? item.id,
    }))
  } catch (e) {
    console.error('[loadBusinessOptions] 加载业务数据失败:', apiUrl, e)
    return []
  }
}

// 从API加载选项
async function loadApiOptions(url?: string, params?: any): Promise<any[]> {
  if (!url) return []
  try {
    const ds = props.schema.dataSource as any
    const labelField = ds?.labelField || 'label'
    const valueField = ds?.valueField || 'value'
    const res = await requestClient.get<any>(url, { params })
    // 支持两种返回格式：直接数组 或 { data: 数组 }
    const list = Array.isArray(res) ? res : (res?.list || res?.data || [])
    return list.map((item: any) => ({
      label: item[labelField],
      value: item[valueField],
    }))
  } catch (e) {
    console.error('[loadApiOptions] 加载API数据失败:', url, e)
    return []
  }
}

// 计算组件属性
const componentProps = computed(() => {
  const { props: fieldProps = {}, placeholder } = props.schema
  return {
    ...fieldProps,
    placeholder: placeholder || getDefaultPlaceholder(),
    disabled: props.disabled,
  }
})

// 获取默认占位符
function getDefaultPlaceholder(): string | string[] {
  const { type, label } = props.schema
  if (['input', 'textarea', 'number'].includes(type)) {
    return `请输入${label}`
  }
  if (type === 'dateRange') {
    return ['开始日期', '结束日期']
  }
  if (['select', 'cascader', 'treeSelect', 'date', 'user', 'status'].includes(type as string)) {
    return `请选择${label}`
  }
  return ''
}

// 用户选择器搜索过滤
function filterUserOption(input: string, option: any) {
  return option.label?.toLowerCase().includes(input.toLowerCase())
}

// 获取状态颜色
function getStatusColor(value: any): string {
  const opt = options.value.find((o: any) => o.value === value)
  return opt?.color || 'default'
}

// 获取状态标签
function getStatusLabel(value: any): string {
  const opt = options.value.find((o: any) => o.value === value)
  return opt?.label || String(value)
}

// ==================== 公式字段 ====================
const formulaValue = ref<any>(null)

watchEffect(() => {
  if (props.schema.type === 'formula' && (props.schema as any).formula && props.formData) {
    try {
      const expr = (props.schema as any).formula
      const fn = new Function('data', `with(data) { return ${expr} }`)
      const result = fn(props.formData)
      formulaValue.value = result
      // 自动同步到父组件
      if (result !== props.value) {
        emit('update:value', result)
      }
    } catch (_) {
      formulaValue.value = '-'
    }
  }
})

// 自定义组件解析
const customComponentMeta = computed(() => {
  if (props.schema.type !== 'custom') return null
  const componentKey = (props.schema as any).componentKey || (props.schema as any).component
  return componentKey ? getRegisteredComponent(componentKey) : null
})

// 格式化公式结果
function formatFormulaValue(val: any): string {
  if (val === null || val === undefined) return '-'
  if (typeof val === 'number') {
    return (props.schema as any).precision !== undefined
      ? val.toFixed((props.schema as any).precision)
      : String(val)
  }
  return String(val)
}
</script>

<template>
  <div class="dynamic-field">
    <!-- 输入框 -->
    <a-input
      v-if="schema.type === 'input'"
      :value="innerValue"
      v-bind="componentProps"
      @update:value="handleChange"
    />

    <!-- 多行文本 -->
    <a-textarea
      v-else-if="schema.type === 'textarea'"
      :value="innerValue"
      v-bind="componentProps"
      :rows="componentProps.rows || 4"
      @update:value="handleChange"
    />

    <!-- 数字输入 -->
    <a-input-number
      v-else-if="schema.type === 'number'"
      :value="innerValue"
      v-bind="componentProps"
      style="width: 100%"
      @update:value="handleChange"
    />

    <!-- 下拉选择 -->
    <a-select
      v-else-if="schema.type === 'select'"
      :value="innerValue"
      v-bind="componentProps"
      :options="options"
      :loading="loading"
      :field-names="{ label: 'label', value: 'value' }"
      @update:value="handleChange"
    />

    <!-- 多选下拉 -->
    <a-select
      v-else-if="schema.type === 'multiSelect'"
      :value="innerValue"
      v-bind="componentProps"
      :options="options"
      :loading="loading"
      mode="multiple"
      :field-names="{ label: 'label', value: 'value' }"
      style="width: 100%"
      @update:value="handleChange"
    />

    <!-- 单选 -->
    <a-radio-group
      v-else-if="schema.type === 'radio'"
      :value="innerValue"
      v-bind="componentProps"
      @update:value="handleChange"
    >
      <a-radio v-for="opt in options" :key="opt.value" :value="opt.value">
        {{ opt.label }}
      </a-radio>
    </a-radio-group>

    <!-- 多选 -->
    <a-checkbox-group
      v-else-if="schema.type === 'checkbox'"
      :value="innerValue"
      v-bind="componentProps"
      :options="options"
      @update:value="handleChange"
    />

    <!-- 开关 -->
    <a-switch
      v-else-if="schema.type === 'switch'"
      :checked="innerValue"
      v-bind="componentProps"
      @update:checked="handleChange"
    />

    <!-- 日期 -->
    <a-date-picker
      v-else-if="schema.type === 'date'"
      :value="innerValue"
      v-bind="componentProps"
      style="width: 100%"
      @update:value="handleChange"
    />

    <!-- 日期时间 -->
    <a-date-picker
      v-else-if="schema.type === 'datetime'"
      :value="innerValue"
      v-bind="componentProps"
      :show-time="true"
      style="width: 100%"
      @update:value="handleChange"
    />

    <!-- 日期范围 -->
    <a-range-picker
      v-else-if="schema.type === 'dateRange'"
      :value="innerValue"
      v-bind="componentProps"
      style="width: 100%"
      @update:value="handleChange"
    />

    <!-- 时间 -->
    <a-time-picker
      v-else-if="schema.type === 'time'"
      :value="innerValue"
      v-bind="componentProps"
      style="width: 100%"
      @update:value="handleChange"
    />

    <!-- 级联选择 -->
    <a-cascader
      v-else-if="schema.type === 'cascader'"
      :value="innerValue"
      v-bind="componentProps"
      :options="options"
      :loading="loading"
      style="width: 100%"
      @update:value="handleChange"
    />

    <!-- 树选择 -->
    <a-tree-select
      v-else-if="schema.type === 'treeSelect'"
      :value="innerValue"
      v-bind="componentProps"
      :tree-data="options"
      :loading="loading"
      style="width: 100%"
      @update:value="handleChange"
    />

    <!-- 滑块 -->
    <a-slider
      v-else-if="schema.type === 'slider'"
      :value="innerValue"
      v-bind="componentProps"
      @update:value="handleChange"
    />

    <!-- 评分 -->
    <a-rate
      v-else-if="schema.type === 'rate'"
      :value="innerValue"
      v-bind="componentProps"
      @update:value="handleChange"
    />

    <!-- 文件上传 -->
    <FileUpload
      v-else-if="schema.type === 'upload' || schema.type === 'file'"
      :value="innerValue"
      :api="uploadFile"
      :max-number="(schema as any).maxNumber || 5"
      :max-size="(schema as any).maxSize || 10"
      :accept="(schema as any).accept || []"
      :disabled="disabled"
      :directory="(schema as any).directory"
      @update:value="handleChange"
    />

    <!-- 图片上传 -->
    <ImageUpload
      v-else-if="schema.type === 'uploadImage' || schema.type === 'image'"
      :value="innerValue"
      :api="uploadFile"
      :max-number="(schema as any).maxNumber || 5"
      :max-size="(schema as any).maxSize || 5"
      :accept="(schema as any).accept || []"
      :disabled="disabled"
      :directory="(schema as any).directory"
      @update:value="handleChange"
    />

    <!-- 富文本 -->
    <a-textarea
      v-else-if="schema.type === 'editor' || schema.type === 'richText'"
      :value="innerValue"
      v-bind="componentProps"
      :rows="6"
      @update:value="handleChange"
    />

    <!-- 颜色选择器 -->
    <a-input
      v-else-if="schema.type === 'color'"
      :value="innerValue"
      type="color"
      style="width: 80px; padding: 2px"
      @input="handleChange(($event as any).target.value)"
    />

    <!-- 用户选择器 -->
    <template v-else-if="schema.type === 'user'">
      <!-- 树形下拉 -->
      <a-tree-select
        v-if="(schema as any).displayStyle === 'treeSelect'"
        :value="innerValue"
        v-bind="componentProps"
        :tree-data="options"
        :loading="loading"
        show-search
        tree-node-filter-prop="title"
        :multiple="(schema as any).multiple"
        style="width: 100%"
        @update:value="handleChange"
      />
      <!-- 级联选择 -->
      <a-cascader
        v-else-if="(schema as any).displayStyle === 'cascader'"
        :value="innerValue"
        v-bind="componentProps"
        :options="options"
        :loading="loading"
        :multiple="(schema as any).multiple"
        :field-names="{ label: 'label', value: 'value', children: 'children' }"
        :display-render="({ labels }: any) => labels[labels.length - 1] || ''"
        style="width: 100%"
        @update:value="handleChange"
      />
      <!-- 下拉选择（默认） -->
      <a-select
        v-else
        :value="innerValue"
        v-bind="componentProps"
        :options="options"
        :loading="loading"
        show-search
        :mode="(schema as any).multiple ? 'multiple' : undefined"
        :filter-option="filterUserOption"
        :field-names="{ label: 'label', value: 'value' }"
        @update:value="handleChange"
      />
    </template>

    <!-- 部门选择器 -->
    <template v-else-if="schema.type === 'dept'">
      <!-- 树形下拉（默认） -->
      <a-tree-select
        v-if="(schema as any).displayStyle !== 'cascader' && (schema as any).displayStyle !== 'select'"
        :value="innerValue"
        v-bind="componentProps"
        :tree-data="options"
        :loading="loading"
        show-search
        tree-node-filter-prop="title"
        :multiple="(schema as any).multiple"
        style="width: 100%"
        @update:value="handleChange"
      />
      <!-- 级联选择 -->
      <a-cascader
        v-else-if="(schema as any).displayStyle === 'cascader'"
        :value="innerValue"
        v-bind="componentProps"
        :options="options"
        :loading="loading"
        :multiple="(schema as any).multiple"
        :field-names="{ label: 'label', value: 'value', children: 'children' }"
        :display-render="({ labels }: any) => labels[labels.length - 1] || ''"
        style="width: 100%"
        @update:value="handleChange"
      />
      <!-- 下拉选择 -->
      <a-select
        v-else
        :value="innerValue"
        v-bind="componentProps"
        :options="options"
        :loading="loading"
        show-search
        :mode="(schema as any).multiple ? 'multiple' : undefined"
        :filter-option="filterUserOption"
        :field-names="{ label: 'label', value: 'value' }"
        @update:value="handleChange"
      />
    </template>

    <!-- 状态选择（查询时为下拉，表单中可通过disabled控制只读） -->
    <a-select
      v-else-if="schema.type === 'status'"
      :value="innerValue"
      v-bind="componentProps"
      :options="options"
      allow-clear
      style="width: 100%"
      @update:value="handleChange"
    >
      <template #option="{ label: optLabel, value: optValue }">
        <a-tag :color="getStatusColor(optValue)" size="small">{{ optLabel }}</a-tag>
      </template>
      <template #tagRender="{ label: tagLabel, value: tagValue, closable, onClose }">
        <a-tag :color="getStatusColor(tagValue)" :closable="closable" style="margin-right: 3px" @close="onClose">{{ tagLabel }}</a-tag>
      </template>
    </a-select>

    <!-- 公式/计算字段（只读） -->
    <template v-else-if="schema.type === 'formula'">
      <span class="formula-field">{{ formatFormulaValue(formulaValue) }}</span>
    </template>

    <!-- 子表/可编辑表格 -->
    <EditableTable
      v-else-if="schema.type === 'subTable' || schema.type === 'editableTable'"
      :schema="(schema as any).subTableSchema || schema"
      :value="innerValue"
      :disabled="disabled"
      :form-data="formData"
      @update:value="handleChange"
    />

    <!-- 自定义组件 -->
    <component
      v-else-if="schema.type === 'custom' && customComponentMeta"
      :is="customComponentMeta.component"
      :value="innerValue"
      v-bind="{ ...customComponentMeta.defaultProps, ...componentProps }"
      :disabled="disabled"
      :schema="schema"
      :form-data="formData"
      @update:value="handleChange"
    />

    <!-- 默认：输入框 -->
    <a-input
      v-else
      :value="innerValue"
      v-bind="componentProps"
      @update:value="handleChange"
    />
  </div>
</template>

<style scoped>
.dynamic-field {
  width: 100%;
}

.formula-field {
  display: inline-block;
  padding: 4px 11px;
  background: #f5f5f5;
  border: 1px solid #d9d9d9;
  border-radius: 2px;
  min-height: 32px;
  line-height: 24px;
  color: #595959;
  font-weight: 500;
}
</style>

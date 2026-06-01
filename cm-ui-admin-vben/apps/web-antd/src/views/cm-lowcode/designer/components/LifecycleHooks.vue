<script lang="ts" setup>
/**
 * 生命周期钩子组件
 * 支持: beforeLoad/afterLoad/beforeSave/afterSave/fieldChange
 */
import { ref, computed } from 'vue'
import { IconifyIcon } from '@vben/icons'

interface HookConfig {
  enabled: boolean
  code: string
}

interface LifecycleHooksConfig {
  beforeLoad?: HookConfig
  afterLoad?: HookConfig
  beforeSave?: HookConfig
  afterSave?: HookConfig
  fieldChange?: HookConfig
}

const props = defineProps<{
  hooks: LifecycleHooksConfig
}>()

const emit = defineEmits<{
  (e: 'update:hooks', hooks: LifecycleHooksConfig): void
}>()

const activeHook = ref('beforeLoad')

const hookTypes = [
  {
    key: 'beforeLoad',
    name: '加载前',
    icon: 'lucide:download',
    description: '数据加载前触发，可修改查询参数',
    params: 'params: QueryParams',
    template: `// beforeLoad: 数据加载前触发
// 参数: params - 查询参数对象
// 返回: 修改后的params或false取消加载

// 示例: 添加默认查询条件
params.status = 1
params.createTime = ['{today}', '{today}']

// 返回修改后的参数
return params`
  },
  {
    key: 'afterLoad',
    name: '加载后',
    icon: 'lucide:check-circle',
    description: '数据加载完成后触发，可处理返回数据',
    params: 'data: ResponseData',
    template: `// afterLoad: 数据加载完成后触发
// 参数: data - 接口返回的数据
// 返回: 处理后的data

// 示例: 格式化金额字段
data.records.forEach(row => {
  row.amountText = '¥' + (row.amount || 0).toFixed(2)
})

// 返回处理后的数据
return data`
  },
  {
    key: 'beforeSave',
    name: '保存前',
    icon: 'lucide:save',
    description: '表单保存前触发，可校验或修改数据',
    params: 'formData: FormData',
    template: `// beforeSave: 表单保存前触发
// 参数: formData - 表单数据对象
// 返回: 修改后的formData或false取消保存

// 示例: 自定义校验
if (!formData.name) {
  message.error('名称不能为空')
  return false
}

// 示例: 添加额外字段
formData.updateTime = new Date().toISOString()

// 返回修改后的数据
return formData`
  },
  {
    key: 'afterSave',
    name: '保存后',
    icon: 'lucide:check-square',
    description: '表单保存成功后触发',
    params: 'result: SaveResult, formData: FormData',
    template: `// afterSave: 表单保存成功后触发
// 参数: result - 保存结果, formData - 表单数据
// 返回: 无

// 示例: 保存成功后的处理
console.log('保存成功, ID:', result.id)

// 示例: 刷新列表
refreshList()

// 示例: 跳转到详情页
router.push('/detail/' + result.id)`
  },
  {
    key: 'fieldChange',
    name: '字段变化',
    icon: 'lucide:edit-3',
    description: '字段值变化时触发，用于联动计算',
    params: 'field: string, value: any, formData: FormData',
    template: `// fieldChange: 字段值变化时触发
// 参数: field - 变化的字段名, value - 新值, formData - 完整表单数据
// 返回: 需要更新的字段对象

// 示例: 单价*数量=金额
if (field === 'price' || field === 'quantity') {
  return {
    amount: (formData.price || 0) * (formData.quantity || 0)
  }
}

// 示例: 选择产品后自动填充价格
if (field === 'productId') {
  const product = await fetchProduct(value)
  return {
    productName: product.name,
    price: product.price
  }
}

// 无需更新返回空对象
return {}`
  },
]

const currentHookConfig = computed(() => {
  return props.hooks[activeHook.value as keyof LifecycleHooksConfig] || { enabled: false, code: '' }
})

const currentHookType = computed(() => {
  return hookTypes.find(h => h.key === activeHook.value)!
})

function updateHook(key: string, value: any) {
  const newHooks = { ...props.hooks }
  if (!newHooks[activeHook.value as keyof LifecycleHooksConfig]) {
    newHooks[activeHook.value as keyof LifecycleHooksConfig] = { enabled: false, code: '' }
  }
  (newHooks[activeHook.value as keyof LifecycleHooksConfig] as any)[key] = value
  emit('update:hooks', newHooks)
}

function applyTemplate() {
  updateHook('code', currentHookType.value.template)
  updateHook('enabled', true)
}

function clearCode() {
  updateHook('code', '')
  updateHook('enabled', false)
}

function isHookEnabled(key: string): boolean {
  const hook = props.hooks[key as keyof LifecycleHooksConfig]
  return hook?.enabled && !!hook?.code
}
</script>

<template>
  <div class="lifecycle-hooks">
    <div class="hooks-header">
      <span class="title">生命周期钩子</span>
      <a-tooltip title="在数据加载、保存等关键节点执行自定义代码">
        <IconifyIcon icon="lucide:help-circle" class="help-icon" />
      </a-tooltip>
    </div>

    <!-- 钩子类型选择 -->
    <div class="hook-tabs">
      <div
        v-for="hook in hookTypes"
        :key="hook.key"
        class="hook-tab"
        :class="{ active: activeHook === hook.key, enabled: isHookEnabled(hook.key) }"
        @click="activeHook = hook.key"
      >
        <IconifyIcon :icon="hook.icon" />
        <span>{{ hook.name }}</span>
        <span v-if="isHookEnabled(hook.key)" class="enabled-dot" />
      </div>
    </div>

    <!-- 钩子配置 -->
    <div class="hook-config">
      <div class="hook-info">
        <div class="hook-title">
          <IconifyIcon :icon="currentHookType.icon" />
          {{ currentHookType.name }}
        </div>
        <div class="hook-desc">{{ currentHookType.description }}</div>
        <div class="hook-params">
          <code>function({{ currentHookType.params }})</code>
        </div>
      </div>

      <div class="hook-actions">
        <a-switch
          :checked="currentHookConfig.enabled"
          checked-children="启用"
          un-checked-children="禁用"
          @change="(v) => updateHook('enabled', v)"
        />
        <a-button size="small" @click="applyTemplate">
          <IconifyIcon icon="lucide:file-code" /> 使用模板
        </a-button>
        <a-button size="small" danger @click="clearCode">
          <IconifyIcon icon="lucide:trash-2" /> 清空
        </a-button>
      </div>

      <!-- 代码编辑器 -->
      <div class="code-editor-wrapper">
        <a-textarea
          :value="currentHookConfig.code"
          :rows="12"
          placeholder="在此编写钩子代码..."
          class="code-textarea"
          @change="(e) => updateHook('code', e.target.value)"
        />
      </div>

      <!-- 可用变量提示 -->
      <div class="available-vars">
        <div class="vars-title">可用变量和方法：</div>
        <div class="vars-list">
          <a-tag>formData</a-tag>
          <a-tag>params</a-tag>
          <a-tag>message</a-tag>
          <a-tag>router</a-tag>
          <a-tag>refreshList()</a-tag>
          <a-tag>closeModal()</a-tag>
          <a-tag>fetch()</a-tag>
          <a-tag>dayjs</a-tag>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.lifecycle-hooks {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.hooks-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px;
  border-bottom: 1px solid #e8e8e8;
}

.title {
  font-weight: 500;
  font-size: 14px;
}

.help-icon {
  color: #999;
  cursor: help;
}

.hook-tabs {
  display: flex;
  border-bottom: 1px solid #e8e8e8;
  background: #fafafa;
}

.hook-tab {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px 8px;
  font-size: 12px;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  transition: all 0.2s;
  position: relative;
}

.hook-tab:hover {
  background: #f0f0f0;
}

.hook-tab.active {
  background: #fff;
  border-bottom-color: #1890ff;
  color: #1890ff;
}

.hook-tab.enabled::after {
  content: '';
  position: absolute;
  top: 6px;
  right: 6px;
  width: 6px;
  height: 6px;
  background: #52c41a;
  border-radius: 50%;
}

.enabled-dot {
  display: none;
}

.hook-config {
  flex: 1;
  padding: 12px;
  overflow: auto;
}

.hook-info {
  margin-bottom: 12px;
}

.hook-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 500;
  font-size: 14px;
  margin-bottom: 4px;
}

.hook-desc {
  font-size: 12px;
  color: #666;
  margin-bottom: 6px;
}

.hook-params code {
  font-size: 11px;
  padding: 2px 6px;
  background: #f5f5f5;
  border-radius: 3px;
  color: #d63384;
}

.hook-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.code-editor-wrapper {
  margin-bottom: 12px;
}

.code-textarea {
  font-family: 'Monaco', 'Menlo', 'Consolas', monospace;
  font-size: 12px;
  line-height: 1.5;
  background: #1e1e1e;
  color: #d4d4d4;
  border: none;
  border-radius: 6px;
}

.code-textarea:focus {
  box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.2);
}

.available-vars {
  padding: 10px;
  background: #f9f9f9;
  border-radius: 4px;
}

.vars-title {
  font-size: 12px;
  color: #666;
  margin-bottom: 8px;
}

.vars-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.vars-list :deep(.ant-tag) {
  margin: 0;
  font-family: monospace;
  font-size: 11px;
}
</style>

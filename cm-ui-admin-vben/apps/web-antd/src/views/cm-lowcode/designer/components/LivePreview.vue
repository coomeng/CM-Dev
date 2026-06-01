<script lang="ts" setup>
/**
 * 实时预览组件
 * 支持: 表单预览、列表预览、响应式切换
 */
import { ref, computed, watch } from 'vue'
import { IconifyIcon } from '@vben/icons'

const props = defineProps<{
  configType: 'list' | 'form' | 'master-detail' | 'workbench'
  schema: any
}>()

const showPreview = ref(false)
const deviceType = ref<'desktop' | 'tablet' | 'mobile'>('desktop')
const previewMode = ref<'view' | 'edit'>('view')

const deviceWidths = {
  desktop: '100%',
  tablet: '768px',
  mobile: '375px'
}

const previewWidth = computed(() => deviceWidths[deviceType.value])

// 获取主表所有字段（支持模块化结构）
const masterFields = computed(() => {
  if (props.configType === 'form') {
    return props.schema?.fields || []
  }
  // 主从表：从modules中提取所有字段
  const modules = props.schema?.master?.modules || []
  const fields: any[] = []
  modules.forEach((m: any) => {
    if (m.fields?.length) {
      fields.push(...m.fields)
    }
  })
  return fields.length > 0 ? fields : (props.schema?.master?.fields || [])
})

// 生成模拟数据
const mockFormData = computed(() => {
  const data: Record<string, any> = {}
  masterFields.value.forEach((f: any) => {
    data[f.field] = getMockValue(f.type, f.field)
  })
  return data
})

const mockTableData = computed(() => {
  const columns = props.schema?.table?.columns || []
  const data = []
  for (let i = 0; i < 5; i++) {
    const row: Record<string, any> = { id: i + 1 }
    columns.forEach((col: any) => {
      row[col.field] = getMockValue(col.type, col.field, i)
    })
    data.push(row)
  }
  return data
})

function getMockValue(type: string, field: string, index = 0): any {
  const f = field?.toLowerCase() || ''
  if (f.includes('name')) return ['张三', '李四', '王五', '赵六', '钱七'][index % 5]
  if (f.includes('phone')) return `138${String(Math.random()).slice(2, 10)}`
  if (f.includes('email')) return `user${index}@example.com`
  if (f.includes('status')) return index % 2
  if (f.includes('date') || f.includes('time')) return '2025-01-20'
  if (type === 'number') return Math.floor(Math.random() * 1000)
  if (type === 'switch') return index % 2 === 0
  return `测试数据${index + 1}`
}

// 获取组件渲染类型
function getFieldComponent(type: string) {
  const map: Record<string, string> = {
    'input': 'a-input',
    'textarea': 'a-textarea',
    'number': 'a-input-number',
    'select': 'a-select',
    'multiSelect': 'a-select',
    'date': 'a-date-picker',
    'datetime': 'a-date-picker',
    'dateRange': 'a-range-picker',
    'switch': 'a-switch',
    'radio': 'a-radio-group',
    'checkbox': 'a-checkbox-group',
    'upload': 'a-upload',
    'uploadImage': 'a-upload',
  }
  return map[type] || 'a-input'
}
</script>

<template>
  <div class="live-preview-wrapper">
    <a-button @click="showPreview = true">
      <IconifyIcon icon="lucide:eye" /> 实时预览
    </a-button>

    <a-modal
      v-model:open="showPreview"
      title="配置预览"
      width="90%"
      :footer="null"
      :body-style="{ padding: 0, height: 'calc(100vh - 200px)', overflow: 'hidden' }"
    >
      <!-- 预览工具栏 -->
      <div class="preview-toolbar">
        <a-space>
          <a-radio-group v-model:value="deviceType" size="small" button-style="solid">
            <a-radio-button value="desktop">
              <span class="device-btn"><IconifyIcon icon="lucide:monitor" /><span>桌面</span></span>
            </a-radio-button>
            <a-radio-button value="tablet">
              <span class="device-btn"><IconifyIcon icon="lucide:tablet" /><span>平板</span></span>
            </a-radio-button>
            <a-radio-button value="mobile">
              <span class="device-btn"><IconifyIcon icon="lucide:smartphone" /><span>手机</span></span>
            </a-radio-button>
          </a-radio-group>

          <a-divider type="vertical" />

          <a-radio-group v-if="configType === 'form' || configType === 'master-detail'" v-model:value="previewMode" size="small">
            <a-radio-button value="view">查看模式</a-radio-button>
            <a-radio-button value="edit">编辑模式</a-radio-button>
          </a-radio-group>
        </a-space>

        <span class="preview-info">
          {{ schema?.code || '未命名' }} - {{ schema?.name || '无标题' }}
        </span>
      </div>

      <!-- 预览容器 -->
      <div class="preview-container">
        <div class="preview-frame" :style="{ width: previewWidth }">
          <!-- 列表预览 -->
          <template v-if="configType === 'list' || configType === 'workbench'">
            <div class="preview-list">
              <!-- 查询区域 -->
              <div v-if="schema?.query?.fields?.length" class="query-area">
                <a-form layout="inline" size="small">
                  <a-form-item v-for="field in schema.query.fields" :key="field.key" :label="field.label">
                    <component :is="getFieldComponent(field.type)" style="width: 150px" :placeholder="field.placeholder" />
                  </a-form-item>
                  <a-form-item>
                    <a-button type="primary">查询</a-button>
                    <a-button style="margin-left: 8px">重置</a-button>
                  </a-form-item>
                </a-form>
              </div>

              <!-- 工具栏 -->
              <div v-if="schema?.toolbar?.buttons?.length || schema?.actions?.toolbar?.length" class="toolbar-area">
                <a-space>
                  <a-button v-for="btn in (schema.toolbar?.buttons || schema.actions?.toolbar)" :key="btn.key" :type="btn.type === 'add' ? 'primary' : 'default'" size="small">
                    <IconifyIcon v-if="btn.icon" :icon="btn.icon" />
                    {{ btn.label }}
                  </a-button>
                </a-space>
              </div>

              <!-- 表格 -->
              <a-table
                :data-source="mockTableData"
                :columns="(schema?.table?.columns || []).map((c: any) => ({ title: c.title, dataIndex: c.field, width: c.width }))"
                :pagination="{ pageSize: 10, total: 100 }"
                size="small"
                :scroll="{ x: 'max-content' }"
              />
            </div>
          </template>

          <!-- 表单预览 -->
          <template v-else-if="configType === 'form'">
            <div class="preview-form">
              <a-form :model="mockFormData" layout="horizontal" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
                <a-row :gutter="16">
                  <a-col v-for="field in schema?.fields" :key="field.key" :span="field.span || 12">
                    <a-form-item :label="field.label" :required="field.required">
                      <template v-if="previewMode === 'view'">
                        <span class="view-value">{{ mockFormData[field.field] }}</span>
                      </template>
                      <template v-else>
                        <component
                          :is="getFieldComponent(field.type)"
                          v-model:value="mockFormData[field.field]"
                          :placeholder="field.placeholder"
                          style="width: 100%"
                        />
                      </template>
                    </a-form-item>
                  </a-col>
                </a-row>
              </a-form>
            </div>
          </template>

          <!-- 主从表预览 -->
          <template v-else-if="configType === 'master-detail'">
            <div class="preview-master-detail">
              <!-- 主表模块化预览 -->
              <template v-if="schema?.master?.modules?.length">
                <div v-for="module in schema.master.modules" :key="module.id" class="master-module">
                  <div class="module-header">
                    <IconifyIcon v-if="module.icon" :icon="module.icon" style="margin-right: 6px" />
                    {{ module.name || '未命名模块' }}
                  </div>
                  <a-form :model="mockFormData" layout="horizontal" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
                    <a-row :gutter="16">
                      <a-col v-for="field in module.fields" :key="field.field" :span="field.span || 12">
                        <a-form-item :label="field.label" :required="field.required">
                          <template v-if="previewMode === 'view'">
                            <span class="view-value">{{ mockFormData[field.field] }}</span>
                          </template>
                          <template v-else>
                            <component
                              :is="getFieldComponent(field.type)"
                              v-model:value="mockFormData[field.field]"
                              :placeholder="field.placeholder"
                              style="width: 100%"
                            />
                          </template>
                        </a-form-item>
                      </a-col>
                    </a-row>
                  </a-form>
                </div>
              </template>
              <!-- 兼容旧结构 -->
              <template v-else>
                <div class="master-section">
                  <div class="section-title">{{ schema?.master?.title || '主表' }}</div>
                  <a-form :model="mockFormData" layout="horizontal" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
                    <a-row :gutter="16">
                      <a-col v-for="field in masterFields" :key="field.field" :span="field.span || 12">
                        <a-form-item :label="field.label" :required="field.required">
                          <template v-if="previewMode === 'view'">
                            <span class="view-value">{{ mockFormData[field.field] }}</span>
                          </template>
                          <template v-else>
                            <component
                              :is="getFieldComponent(field.type)"
                              v-model:value="mockFormData[field.field]"
                              :placeholder="field.placeholder"
                              style="width: 100%"
                            />
                          </template>
                        </a-form-item>
                      </a-col>
                    </a-row>
                  </a-form>
                </div>
              </template>

              <!-- 从表 -->
              <div v-for="detail in schema?.details" :key="detail.key || detail.code" class="detail-section">
                <div class="section-title">
                  <IconifyIcon icon="lucide:table-2" style="margin-right: 6px" />
                  {{ detail.title || detail.name }}
                </div>
                <a-table
                  :data-source="mockTableData.slice(0, 3)"
                  :columns="(detail.columns || detail.table?.columns || []).map((c: any) => ({ title: c.title, dataIndex: c.field, width: c.width }))"
                  :pagination="false"
                  size="small"
                />
              </div>
            </div>
          </template>
        </div>
      </div>
    </a-modal>
  </div>
</template>

<style scoped>
.live-preview-wrapper {
  display: inline-block;
}

.preview-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: #fafafa;
  border-bottom: 1px solid #e8e8e8;
}

.preview-info {
  font-size: 13px;
  color: #666;
}

.preview-container {
  height: calc(100% - 50px);
  overflow: auto;
  padding: 24px;
  background: #f0f2f5;
  display: flex;
  justify-content: center;
}

.preview-frame {
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  overflow: auto;
  max-height: 100%;
  transition: width 0.3s;
}

.preview-list,
.preview-form,
.preview-master-detail {
  padding: 16px;
}

.query-area {
  padding: 16px;
  background: #fafafa;
  border-radius: 6px;
  margin-bottom: 16px;
}

.toolbar-area {
  margin-bottom: 16px;
}

.section-title {
  font-weight: 500;
  font-size: 14px;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid #f0f0f0;
}

.master-section {
  margin-bottom: 24px;
}

.detail-section {
  margin-bottom: 24px;
}

.master-module {
  margin-bottom: 20px;
  padding: 16px;
  background: #fafafa;
  border-radius: 8px;
  border: 1px solid #f0f0f0;
}

.module-header {
  display: flex;
  align-items: center;
  font-weight: 500;
  font-size: 14px;
  color: #333;
  margin-bottom: 16px;
  padding-bottom: 10px;
  border-bottom: 1px solid #e8e8e8;
}

.view-value {
  color: #333;
}

.device-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
</style>

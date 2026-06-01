<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 工作流配置页面
 * 配置低代码页面的工作流集成
 */
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { IconifyIcon } from '@vben/icons'
import { saveWorkflowConfig } from '../../shared/api/lowcodeApi'
import type { WorkflowConfigVO } from '../../shared/api/lowcodeApi'
import { requestClient } from '#/api/request'

defineOptions({ name: 'CmLowcodeWorkflowConfig' })

const props = defineProps<{
  configId?: string
  configCode?: string
  fields?: Array<{ field: string; label: string }>
  initialConfig?: WorkflowConfigVO
}>()

const emit = defineEmits<{
  (e: 'save', config: WorkflowConfigVO): void
}>()

const saving = ref(false)

// 工作流配置
const workflowConfig = reactive<WorkflowConfigVO>({
  enabled: false,
  processDefinitionKey: '',
  businessKey: 'id',
  titleField: '',
  variables: {},
  startPermission: '',
})

// 流程定义列表（从 BPM 模块加载）
const processDefinitions = ref<Array<{ key: string; name: string }>>([])

// 变量映射列表
const variableMappings = ref<Array<{ varName: string; fieldName: string }>>([])

// 添加变量映射
function addVariableMapping() {
  variableMappings.value.push({ varName: '', fieldName: '' })
}

// 删除变量映射
function removeVariableMapping(index: number) {
  variableMappings.value.splice(index, 1)
}

// 同步变量映射到配置
function syncVariables() {
  workflowConfig.variables = {}
  variableMappings.value.forEach(m => {
    if (m.varName && m.fieldName) {
      workflowConfig.variables![m.varName] = m.fieldName
    }
  })
}

// 保存配置
async function handleSave() {
  if (!workflowConfig.processDefinitionKey) {
    message.warning('请选择流程定义')
    return
  }
  if (!props.configCode) {
    message.warning('缺少配置编码')
    return
  }

  syncVariables()
  workflowConfig.enabled = workflowEnabled.value
  saving.value = true
  try {
    await saveWorkflowConfig(props.configCode, { ...workflowConfig })
    emit('save', { ...workflowConfig })
    message.success('工作流配置已保存')
  } catch (e: any) {
    message.error('保存失败: ' + (e.message || '未知错误'))
  } finally {
    saving.value = false
  }
}

// 重置配置
function handleReset() {
  workflowConfig.enabled = false
  workflowConfig.processDefinitionKey = ''
  workflowConfig.businessKey = 'id'
  workflowConfig.titleField = ''
  workflowConfig.variables = {}
  workflowConfig.startPermission = ''
  variableMappings.value = []
  workflowEnabled.value = false
}

onMounted(async () => {
  // 加载流程定义列表
  try {
    const res = await requestClient.get<any[]>('/bpm/process-definition/simple-list')
    processDefinitions.value = (res || []).map((d: any) => ({
      key: d.key || d.id,
      name: d.name || d.key,
    }))
  } catch (_) {
    processDefinitions.value = []
  }
  // 加载初始配置
  if (props.initialConfig) {
    Object.assign(workflowConfig, props.initialConfig)
    workflowEnabled.value = Boolean(props.initialConfig.enabled)
  }
})

// 启用工作流
const workflowEnabled = ref(false)
</script>

<template>
  <div class="workflow-config">
    <a-card title="工作流配置" :bordered="false">
      <template #extra>
        <a-switch
          v-model:checked="workflowEnabled"
          checked-children="启用"
          un-checked-children="禁用"
        />
      </template>

      <a-form layout="vertical" :disabled="!workflowEnabled">
        <!-- 基本配置 -->
        <a-divider orientation="left">基本配置</a-divider>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="流程定义" required>
              <a-select
                v-model:value="workflowConfig.processDefinitionKey"
                placeholder="选择流程定义"
                :options="processDefinitions.map(p => ({ value: p.key, label: p.name }))"
              />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="业务Key字段">
              <a-select
                v-model:value="workflowConfig.businessKey"
                placeholder="选择业务Key字段"
                :options="props.fields?.map(f => ({ value: f.field, label: f.label }))"
              />
            </a-form-item>
          </a-col>
        </a-row>

        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="流程标题字段">
              <a-select
                v-model:value="workflowConfig.titleField"
                placeholder="选择作为流程标题的字段"
                allow-clear
                :options="props.fields?.map(f => ({ value: f.field, label: f.label }))"
              />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="发起权限标识">
              <a-input
                v-model:value="workflowConfig.startPermission"
                placeholder="如: bpm:process:start"
              />
            </a-form-item>
          </a-col>
        </a-row>

        <!-- 变量映射 -->
        <a-divider orientation="left">流程变量映射</a-divider>
        <div class="variable-mappings">
          <div
            v-for="(mapping, index) in variableMappings"
            :key="index"
            class="mapping-item"
          >
            <a-input
              v-model:value="mapping.varName"
              placeholder="变量名"
              style="width: 200px"
            />
            <span class="mapping-arrow">→</span>
            <a-select
              v-model:value="mapping.fieldName"
              placeholder="选择字段"
              style="width: 200px"
              :options="props.fields?.map(f => ({ value: f.field, label: f.label }))"
            />
            <a-button type="text" danger @click="removeVariableMapping(index)">
              <IconifyIcon icon="lucide:x" />
            </a-button>
          </div>
          <a-button type="dashed" block @click="addVariableMapping">
            <template #icon><IconifyIcon icon="lucide:plus" /></template>
            添加变量映射
          </a-button>
        </div>

        <!-- 说明 -->
        <a-divider orientation="left">配置说明</a-divider>
        <a-alert type="info" show-icon>
          <template #message>工作流集成说明</template>
          <template #description>
            <ul style="margin: 8px 0; padding-left: 20px;">
              <li><b>流程定义</b>: 选择要绑定的Flowable流程</li>
              <li><b>业务Key</b>: 用于关联业务数据和流程实例的字段(通常是ID)</li>
              <li><b>流程标题</b>: 显示在待办列表中的标题字段</li>
              <li><b>变量映射</b>: 将表单字段映射为流程变量，用于网关条件判断</li>
            </ul>
          </template>
        </a-alert>
      </a-form>
    </a-card>

    <div class="footer-actions">
      <a-space>
        <a-button type="primary" :disabled="!workflowEnabled" :loading="saving" @click="handleSave">
          <template #icon><IconifyIcon icon="lucide:save" /></template>
          保存配置
        </a-button>
        <a-button @click="handleReset">重置</a-button>
      </a-space>
    </div>
  </div>
</template>

<style scoped>
.workflow-config {
  padding: 16px;
}

.variable-mappings {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.mapping-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.mapping-arrow {
  color: #999;
  font-size: 16px;
}

.footer-actions {
  margin-top: 16px;
  text-align: center;
  padding: 16px;
  background: #fff;
  border-radius: 6px;
}
</style>

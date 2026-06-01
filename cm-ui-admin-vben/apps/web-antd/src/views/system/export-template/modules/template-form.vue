<script lang="ts" setup>
import type { SystemExportTemplateApi } from '#/api/system/export-template';

import { computed, reactive, ref, watch } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import {
  Alert,
  Button,
  Card,
  Checkbox,
  Col,
  Form,
  FormItem,
  Input,
  message,
  Radio,
  RadioButton,
  RadioGroup,
  Row,
  Switch,
  Tabs,
  TabPane,
  Textarea,
  Upload,
} from 'ant-design-vue';
import { IconifyIcon } from '@vben/icons';
import draggable from 'vuedraggable';

import {
  createExportTemplate,
  getModuleFields,
  updateExportTemplate,
} from '#/api/system/export-template';

const emit = defineEmits(['success']);

const [Modal, modalApi] = useVbenModal({
  onOpenChange: async (isOpen) => {
    if (isOpen) {
      const data = modalApi.getData<SystemExportTemplateApi.ExportTemplate>();
      if (data) {
        isEdit.value = !!data.id;
        Object.assign(formData, data);
        // 恢复字段配置
        if (data.quickConfig && data.moduleCode) {
          await loadModuleFields(data.moduleCode);
          try {
            const config = JSON.parse(data.quickConfig);
            restoreFieldSelection(config);
          } catch {
            // ignore
          }
        }
      } else {
        isEdit.value = false;
        resetForm();
      }
    }
  },
});

const isEdit = ref(false);
const activeTab = ref('basic');
const saving = ref(false);

const formData = reactive<SystemExportTemplateApi.ExportTemplate>({
  templateName: '',
  moduleCode: '',
  templateType: 'excel',
  configMode: 'quick',
  templateFile: '',
  quickConfig: '',
  description: '',
  isDefault: false,
  sortOrder: 0,
  status: 1,
});

// 字段配置
const masterFields = ref<
  Array<{ field: string; label: string; type?: string; checked: boolean }>
>([]);
const detailFields = ref<
  Array<{ field: string; label: string; type?: string; checked: boolean }>
>([]);

// 计算属性
const isAllMasterChecked = computed(
  () =>
    masterFields.value.length > 0 &&
    masterFields.value.every((f) => f.checked),
);
const isMasterIndeterminate = computed(
  () =>
    masterFields.value.some((f) => f.checked) && !isAllMasterChecked.value,
);
const isAllDetailChecked = computed(
  () =>
    detailFields.value.length > 0 &&
    detailFields.value.every((f) => f.checked),
);
const isDetailIndeterminate = computed(
  () =>
    detailFields.value.some((f) => f.checked) && !isAllDetailChecked.value,
);

const modalTitle = computed(() =>
  isEdit.value ? '编辑导出模板' : '新建导出模板',
);

function resetForm() {
  formData.id = undefined;
  formData.templateName = '';
  formData.moduleCode = '';
  formData.templateType = 'excel';
  formData.configMode = 'quick';
  formData.templateFile = '';
  formData.quickConfig = '';
  formData.description = '';
  formData.isDefault = false;
  formData.sortOrder = 0;
  formData.status = 1;
  masterFields.value = [];
  detailFields.value = [];
  activeTab.value = 'basic';
}

// 监听模块变化，加载字段
watch(
  () => formData.moduleCode,
  async (newVal) => {
    if (newVal && formData.configMode === 'quick') {
      await loadModuleFields(newVal);
    }
  },
);

async function loadModuleFields(moduleCode: string) {
  try {
    const res = await getModuleFields(moduleCode);
    masterFields.value = (res.masterFields || []).map((f) => ({
      ...f,
      checked: true,
    }));
    detailFields.value = (res.detailFields || []).map((f) => ({
      ...f,
      checked: true,
    }));
  } catch {
    // 字段加载失败，可能是模块不存在
    masterFields.value = [];
    detailFields.value = [];
  }
}

function restoreFieldSelection(config: SystemExportTemplateApi.QuickConfig) {
  if (config.masterFields) {
    const selectedFields = config.masterFields.map((f) => f.field);
    masterFields.value.forEach((f) => {
      f.checked = selectedFields.includes(f.field);
    });
  }
  if (config.detailFields) {
    const selectedFields = config.detailFields.map((f) => f.field);
    detailFields.value.forEach((f) => {
      f.checked = selectedFields.includes(f.field);
    });
  }
}

function handleCheckAllMaster(e: any) {
  const checked = e.target.checked;
  masterFields.value.forEach((f) => {
    f.checked = checked;
  });
}

function handleCheckAllDetail(e: any) {
  const checked = e.target.checked;
  detailFields.value.forEach((f) => {
    f.checked = checked;
  });
}

async function handleSave() {
  if (!formData.templateName) {
    message.warning('请输入模板名称');
    activeTab.value = 'basic';
    return;
  }
  if (!formData.moduleCode) {
    message.warning('请输入所属模块');
    activeTab.value = 'basic';
    return;
  }

  saving.value = true;
  try {
    // 构建快速配置数据
    if (formData.configMode === 'quick') {
      formData.quickConfig = JSON.stringify({
        masterFields: masterFields.value.filter((f) => f.checked),
        detailFields: detailFields.value.filter((f) => f.checked),
      });
    }

    if (isEdit.value) {
      await updateExportTemplate(formData);
    } else {
      await createExportTemplate(formData);
    }

    message.success('保存成功');
    modalApi.close();
    emit('success');
  } catch (error: any) {
    message.error('保存失败: ' + (error.message || error));
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <Modal :title="modalTitle" class="w-[900px]">
    <Tabs v-model:activeKey="activeTab" type="line">
      <!-- 基本信息 -->
      <TabPane key="basic" tab="基本信息">
        <Form layout="vertical" size="small">
          <Row :gutter="16">
            <Col :span="12">
              <FormItem label="模板名称" required>
                <Input
                  v-model:value="formData.templateName"
                  placeholder="请输入模板名称"
                />
              </FormItem>
            </Col>
            <Col :span="12">
              <FormItem label="所属模块" required>
                <Input
                  v-model:value="formData.moduleCode"
                  placeholder="请输入模块编码（如 sample_lend）"
                />
              </FormItem>
            </Col>
            <Col :span="12">
              <FormItem label="模板类型" required>
                <RadioGroup
                  v-model:value="formData.templateType"
                  button-style="solid"
                >
                  <RadioButton value="excel">Excel</RadioButton>
                  <RadioButton value="pdf">PDF</RadioButton>
                  <RadioButton value="word">Word</RadioButton>
                </RadioGroup>
              </FormItem>
            </Col>
            <Col :span="12">
              <FormItem label="配置模式" required>
                <RadioGroup
                  v-model:value="formData.configMode"
                  button-style="solid"
                >
                  <RadioButton value="quick">快速配置</RadioButton>
                  <RadioButton value="advanced">高级模式</RadioButton>
                </RadioGroup>
              </FormItem>
            </Col>
            <Col :span="24">
              <FormItem label="模板描述">
                <Textarea
                  v-model:value="formData.description"
                  :rows="2"
                  placeholder="请输入模板描述"
                />
              </FormItem>
            </Col>
            <Col :span="12">
              <FormItem label="默认模板">
                <Switch v-model:checked="formData.isDefault" />
              </FormItem>
            </Col>
            <Col :span="12">
              <FormItem label="状态">
                <RadioGroup v-model:value="formData.status">
                  <Radio :value="1">启用</Radio>
                  <Radio :value="0">禁用</Radio>
                </RadioGroup>
              </FormItem>
            </Col>
          </Row>
        </Form>
      </TabPane>

      <!-- 字段配置（快速配置模式） -->
      <TabPane
        v-if="formData.configMode === 'quick'"
        key="fields"
        tab="字段配置"
      >
        <Alert
          type="info"
          show-icon
          message="勾选需要导出的字段，拖拽调整顺序"
          style="margin-bottom: 16px"
        />

        <Row :gutter="24">
          <!-- 主表字段 -->
          <Col :span="12">
            <Card title="主表字段" size="small" :bordered="true">
              <template #extra>
                <Checkbox
                  :checked="isAllMasterChecked"
                  :indeterminate="isMasterIndeterminate"
                  @change="handleCheckAllMaster"
                >
                  全选
                </Checkbox>
              </template>
              <div style="max-height: 400px; overflow-y: auto">
                <draggable
                  v-model="masterFields"
                  item-key="field"
                  handle=".drag-handle"
                  :animation="200"
                >
                  <template #item="{ element }">
                    <div class="field-item">
                      <IconifyIcon icon="lucide:grip-vertical" class="drag-handle" />
                      <Checkbox v-model:checked="element.checked">
                        {{ element.label }}
                      </Checkbox>
                      <span class="field-name">{{ element.field }}</span>
                    </div>
                  </template>
                </draggable>
                <div
                  v-if="masterFields.length === 0"
                  class="empty-tip"
                >
                  请先输入模块编码加载字段
                </div>
              </div>
            </Card>
          </Col>

          <!-- 明细表字段 -->
          <Col :span="12">
            <Card title="明细表字段" size="small" :bordered="true">
              <template #extra>
                <Checkbox
                  :checked="isAllDetailChecked"
                  :indeterminate="isDetailIndeterminate"
                  @change="handleCheckAllDetail"
                >
                  全选
                </Checkbox>
              </template>
              <div style="max-height: 400px; overflow-y: auto">
                <draggable
                  v-model="detailFields"
                  item-key="field"
                  handle=".drag-handle"
                  :animation="200"
                >
                  <template #item="{ element }">
                    <div class="field-item">
                      <IconifyIcon icon="lucide:grip-vertical" class="drag-handle" />
                      <Checkbox v-model:checked="element.checked">
                        {{ element.label }}
                      </Checkbox>
                      <span class="field-name">{{ element.field }}</span>
                    </div>
                  </template>
                </draggable>
                <div
                  v-if="detailFields.length === 0"
                  class="empty-tip"
                >
                  请先输入模块编码加载字段
                </div>
              </div>
            </Card>
          </Col>
        </Row>
      </TabPane>

      <!-- 模板文件（高级模式） -->
      <TabPane
        v-if="formData.configMode === 'advanced'"
        key="template"
        tab="模板文件"
      >
        <Alert type="info" show-icon style="margin-bottom: 16px">
          <template #message>表达式语法说明</template>
          <template #description>
            <div style="margin-top: 8px">
              <div><code v-text="'{{master.fieldName}}'"></code> - 主表字段</div>
              <div>
                <code v-text="'{{#each details}}...{{/each}}'"></code> - 明细循环
              </div>
              <div><code v-text="'{{value | date}}'"></code> - 日期格式化</div>
              <div><code v-text="'{{value | currency}}'"></code> - 金额格式化</div>
            </div>
          </template>
        </Alert>

        <FormItem label="模板文件">
          <Upload :max-count="1" accept=".xlsx,.xls,.docx,.ftl">
            <Button>
              <IconifyIcon icon="lucide:upload" />
              上传模板文件
            </Button>
          </Upload>
        </FormItem>

        <FormItem v-if="formData.templateFile" label="当前模板">
          <span>{{ formData.templateFile }}</span>
        </FormItem>
      </TabPane>
    </Tabs>

    <template #footer>
      <div style="display: flex; justify-content: flex-end; gap: 8px">
        <Button @click="modalApi.close()">取消</Button>
        <Button type="primary" :loading="saving" @click="handleSave">
          保存
        </Button>
      </div>
    </template>
  </Modal>
</template>

<style scoped>
.field-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-bottom: 1px solid #f0f0f0;
}

.field-item:last-child {
  border-bottom: none;
}

.drag-handle {
  cursor: move;
  color: #999;
}

.drag-handle:hover {
  color: #333;
}

.field-name {
  margin-left: auto;
  color: #999;
  font-size: 12px;
}

.empty-tip {
  text-align: center;
  color: #999;
  padding: 20px;
}
</style>

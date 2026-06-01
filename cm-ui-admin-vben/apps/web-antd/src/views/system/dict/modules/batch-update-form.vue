<script lang="ts" setup>
import { ref, computed } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { Checkbox, Form, InputNumber, Select, message } from 'ant-design-vue';

import { batchUpdateDictData } from '#/api/system/dict/data';

const emit = defineEmits(['success']);

const [Modal, modalApi] = useVbenModal({
  onOpenChange(isOpen) {
    if (isOpen) {
      const data = modalApi.getData<{ ids: number[]; count: number }>();
      if (data) {
        selectedIds.value = data.ids;
        selectedCount.value = data.count;
      }
      // 重置表单
      resetForm();
    }
  },
});

const selectedIds = ref<number[]>([]);
const selectedCount = ref(0);
const loading = ref(false);

// 可批量修改的字段配置
const fieldOptions = [
  { field: 'status', label: '状态', type: 'select' },
  { field: 'colorType', label: '颜色类型', type: 'select' },
  { field: 'sort', label: '排序', type: 'number' },
];

// 状态选项
const statusOptions = [
  { label: '开启', value: 0 },
  { label: '关闭', value: 1 },
];

// 颜色类型选项
const colorTypeOptions = [
  { value: '', label: '无' },
  { value: 'processing', label: '主要' },
  { value: 'success', label: '成功' },
  { value: 'error', label: '错误' },
  { value: 'warning', label: '警告' },
  { value: 'default', label: '默认' },
];

// 各字段的启用状态和值
const fieldEnabled = ref<Record<string, boolean>>({
  status: false,
  colorType: false,
  sort: false,
});

const fieldValues = ref<Record<string, any>>({
  status: 0,
  colorType: '',
  sort: 0,
});

// 是否有选中的字段
const hasEnabledField = computed(() => {
  return Object.values(fieldEnabled.value).some(v => v);
});

function resetForm() {
  fieldEnabled.value = {
    status: false,
    colorType: false,
    sort: false,
  };
  fieldValues.value = {
    status: 0,
    colorType: '',
    sort: 0,
  };
}

async function handleSubmit() {
  if (!hasEnabledField.value) {
    message.warning('请至少选择一个要修改的字段');
    return;
  }

  // 构建更新字段对象
  const updateFields: Record<string, any> = {};
  for (const [field, enabled] of Object.entries(fieldEnabled.value)) {
    if (enabled) {
      updateFields[field] = fieldValues.value[field];
    }
  }

  loading.value = true;
  try {
    await batchUpdateDictData({
      ids: selectedIds.value,
      updateFields,
    });
    message.success(`成功更新 ${selectedCount.value} 条数据`);
    modalApi.close();
    emit('success');
  } catch (e) {
    console.error(e);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <Modal :title="`批量修改 (已选${selectedCount}条)`">
    <Form layout="vertical" class="p-4">
      <div v-for="opt in fieldOptions" :key="opt.field" class="mb-4 flex items-center gap-4">
        <Checkbox v-model:checked="fieldEnabled[opt.field]" class="w-24">
          {{ opt.label }}
        </Checkbox>
        <div class="flex-1">
          <Select
            v-if="opt.type === 'select' && opt.field === 'status'"
            v-model:value="fieldValues[opt.field]"
            :options="statusOptions"
            :disabled="!fieldEnabled[opt.field]"
            class="w-full"
            placeholder="请选择"
          />
          <Select
            v-else-if="opt.type === 'select' && opt.field === 'colorType'"
            v-model:value="fieldValues[opt.field]"
            :options="colorTypeOptions"
            :disabled="!fieldEnabled[opt.field]"
            class="w-full"
            placeholder="请选择"
          />
          <InputNumber
            v-else-if="opt.type === 'number'"
            v-model:value="fieldValues[opt.field]"
            :disabled="!fieldEnabled[opt.field]"
            class="w-full"
            placeholder="请输入"
          />
        </div>
      </div>
    </Form>
    <template #footer>
      <div class="flex justify-end gap-2">
        <a-button @click="modalApi.close()">取消</a-button>
        <a-button type="primary" :loading="loading" :disabled="!hasEnabledField" @click="handleSubmit">
          确认修改
        </a-button>
      </div>
    </template>
  </Modal>
</template>

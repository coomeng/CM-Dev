<template>
  <Modal
    v-model:open="visible"
    title="列设置"
    width="700px"
    @cancel="handleCancel"
    @ok="handleConfirm"
  >
    <div class="column-setting">
      <!-- 提示信息 -->
      <Alert
        message="勾选控制列显示，可调整列宽和对齐方式"
        type="info"
        show-icon
        style="margin-bottom: 16px"
      />

      <!-- 列设置列表 -->
      <div class="column-list">
        <div v-for="element in localColumns" :key="element.field" class="column-item">
          <!-- 显示复选框 -->
          <Checkbox v-model:checked="element.visible" />

          <!-- 列标题 -->
          <span class="column-title">{{ element.title }}</span>

          <!-- 列宽 -->
          <InputNumber
            v-model:value="element.width"
            :min="60"
            :max="500"
            size="small"
            style="width: 80px"
            addon-before="宽"
          />

          <!-- 冻结 -->
          <Select
            v-model:value="element.fixed"
            size="small"
            style="width: 90px"
            placeholder="冻结"
          >
            <SelectOption :value="false">不冻结</SelectOption>
            <SelectOption value="left">左侧</SelectOption>
            <SelectOption value="right">右侧</SelectOption>
          </Select>

          <!-- 对齐方式 -->
          <RadioGroup v-model:value="element.align" size="small" button-style="solid">
            <RadioButton value="left">左</RadioButton>
            <RadioButton value="center">中</RadioButton>
            <RadioButton value="right">右</RadioButton>
          </RadioGroup>
        </div>
      </div>

      <!-- 底部操作 -->
      <div class="column-setting-footer">
        <Button @click="handleReset">重置默认</Button>
        <span class="tip">已选 {{ visibleCount }} / {{ localColumns.length }} 列</span>
      </div>
    </div>
  </Modal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import {
  Modal,
  Alert,
  Checkbox,
  InputNumber,
  Select,
  SelectOption,
  RadioGroup,
  RadioButton,
  Button,
} from 'ant-design-vue';
import type { ColumnSettingItem } from './types';

const props = defineProps<{
  open: boolean;
  columns: ColumnSettingItem[];
  defaultColumns?: ColumnSettingItem[];
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
  (e: 'confirm', columns: ColumnSettingItem[]): void;
}>();

const visible = computed({
  get: () => props.open,
  set: (val) => emit('update:open', val),
});

const localColumns = ref<ColumnSettingItem[]>([]);

// 可见列数量
const visibleCount = computed(() =>
  localColumns.value.filter((c) => c.visible).length,
);

// 初始化
watch(
  () => props.columns,
  (cols) => {
    localColumns.value = JSON.parse(JSON.stringify(cols));
  },
  { immediate: true, deep: true },
);

// 重置默认
function handleReset() {
  if (props.defaultColumns) {
    localColumns.value = JSON.parse(JSON.stringify(props.defaultColumns));
  }
}

// 取消
function handleCancel() {
  emit('update:open', false);
}

// 确认
function handleConfirm() {
  emit('confirm', localColumns.value);
  emit('update:open', false);
}
</script>

<style scoped lang="less">
.column-setting {
  .column-list {
    max-height: 400px;
    overflow-y: auto;
  }

  .column-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 12px;
    border: 1px solid #f0f0f0;
    border-radius: 4px;
    margin-bottom: 8px;
    background: #fafafa;

    &:hover {
      background: #f5f5f5;
    }

    .drag-handle {
      cursor: move;
      color: #999;
    }

    .column-title {
      flex: 1;
      font-weight: 500;
    }
  }

  .column-setting-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 16px;
    padding-top: 16px;
    border-top: 1px solid #f0f0f0;

    .tip {
      color: #999;
    }
  }
}
</style>

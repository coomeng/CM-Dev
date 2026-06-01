<script lang="ts" setup>
import type { SystemDictTypeApi } from '#/api/system/dict/type';

import { ref } from 'vue';

import { DocAlert, Page } from '@vben/common-ui';

import DataGrid from './modules/data-grid.vue';
import TypeGrid from './modules/type-grid.vue';

const searchDictType = ref<string>(); // 搜索的字典类型
const selectedDictTypeInfo = ref<SystemDictTypeApi.DictType | null>(null); // 选中的字典类型信息

// 拖动调整宽度
const leftWidth = ref(50); // 左侧宽度百分比
const isDragging = ref(false);

function handleDictTypeSelect(dictType: string, row?: SystemDictTypeApi.DictType) {
  searchDictType.value = dictType;
  selectedDictTypeInfo.value = row || null;
}

// 拖动开始
function onDragStart(e: MouseEvent) {
  isDragging.value = true;
  document.addEventListener('mousemove', onDragging);
  document.addEventListener('mouseup', onDragEnd);
  e.preventDefault();
}

// 拖动中
function onDragging(e: MouseEvent) {
  if (!isDragging.value) return;
  const container = document.querySelector('.dict-container') as HTMLElement;
  if (!container) return;
  const rect = container.getBoundingClientRect();
  const newWidth = ((e.clientX - rect.left) / rect.width) * 100;
  // 限制范围 20% - 80%
  leftWidth.value = Math.min(Math.max(newWidth, 20), 80);
}

// 拖动结束
function onDragEnd() {
  isDragging.value = false;
  document.removeEventListener('mousemove', onDragging);
  document.removeEventListener('mouseup', onDragEnd);
}
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="字典管理" url="https://doc.coomeng.cn/system-dict/" />
    </template>

    <div class="dict-container flex h-full">
      <!-- 左侧字典类型列表 -->
      <div class="pr-1" :style="{ width: leftWidth + '%' }">
        <TypeGrid @select="handleDictTypeSelect" />
      </div>
      <!-- 拖动分隔条 -->
      <div
        class="resize-handle"
        :class="{ dragging: isDragging }"
        @mousedown="onDragStart"
      >
        <div class="resize-line"></div>
      </div>
      <!-- 右侧字典数据列表 -->
      <div class="pl-1" :style="{ width: (100 - leftWidth) + '%' }">
        <DataGrid :dict-type="searchDictType" :dict-type-info="selectedDictTypeInfo" />
      </div>
    </div>
  </Page>
</template>

<style scoped>
.resize-handle {
  width: 8px;
  cursor: col-resize;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: background-color 0.2s;
}

.resize-handle:hover,
.resize-handle.dragging {
  background-color: rgba(0, 0, 0, 0.05);
}

.resize-line {
  width: 2px;
  height: 30px;
  background-color: #d9d9d9;
  border-radius: 1px;
}

.resize-handle:hover .resize-line,
.resize-handle.dragging .resize-line {
  background-color: #1890ff;
}
</style>

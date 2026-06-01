<script lang="ts" setup>
/**
 * CooMeng Low-Code Platform - 打印预览组件
 * 支持数据详情打印、自定义模板、打印/导出PDF
 */
import { ref, computed, watch, nextTick } from 'vue'
import { message } from 'ant-design-vue'
import { IconifyIcon } from '@vben/icons'

const props = withDefaults(defineProps<{
  visible: boolean
  title?: string
  data?: Record<string, any>
  fields?: { field: string; label: string; span?: number }[]
  tableData?: any[]
  tableColumns?: { field: string; label: string; width?: number }[]
  templateHtml?: string
  paperSize?: 'A4' | 'A5' | 'letter'
  orientation?: 'portrait' | 'landscape'
}>(), {
  title: '打印预览',
  paperSize: 'A4',
  orientation: 'portrait',
})

const emit = defineEmits<{
  (e: 'update:visible', val: boolean): void
}>()

const printRef = ref<HTMLElement>()
const scale = ref(100)

const drawerVisible = computed({
  get: () => props.visible,
  set: (v) => emit('update:visible', v),
})

// 纸张尺寸
const paperStyle = computed(() => {
  const sizes: Record<string, { w: number; h: number }> = {
    A4: { w: 210, h: 297 },
    A5: { w: 148, h: 210 },
    letter: { w: 216, h: 279 },
  }
  const size = sizes[props.paperSize] || sizes.A4
  const w = props.orientation === 'landscape' ? size.h : size.w
  const h = props.orientation === 'landscape' ? size.w : size.h
  return {
    width: `${w}mm`,
    minHeight: `${h}mm`,
    transform: `scale(${scale.value / 100})`,
    transformOrigin: 'top center',
  }
})

// 格式化字段值
function formatValue(val: any): string {
  if (val === null || val === undefined) return '-'
  if (typeof val === 'boolean') return val ? '是' : '否'
  if (val instanceof Date) return val.toLocaleString()
  if (typeof val === 'object') return JSON.stringify(val)
  return String(val)
}

// 打印
function handlePrint() {
  if (!printRef.value) return
  const printWindow = window.open('', '_blank')
  if (!printWindow) {
    message.error('无法打开打印窗口，请允许弹窗')
    return
  }
  const content = printRef.value.innerHTML
  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>${props.title}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; padding: 20mm; }
        .print-title { font-size: 20px; font-weight: 700; text-align: center; margin-bottom: 20px; }
        .print-subtitle { font-size: 12px; color: #999; text-align: center; margin-bottom: 24px; }
        .detail-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0; border: 1px solid #ddd; }
        .detail-item { display: flex; border-bottom: 1px solid #eee; border-right: 1px solid #eee; }
        .detail-item.full { grid-column: 1 / -1; }
        .detail-label { width: 120px; padding: 8px 12px; background: #fafafa; font-weight: 500; font-size: 13px; border-right: 1px solid #eee; flex-shrink: 0; }
        .detail-value { flex: 1; padding: 8px 12px; font-size: 13px; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th { background: #fafafa; font-weight: 600; font-size: 13px; }
        th, td { border: 1px solid #ddd; padding: 8px 12px; text-align: left; font-size: 13px; }
        .print-footer { margin-top: 40px; font-size: 11px; color: #999; text-align: right; }
        @media print { body { padding: 10mm; } }
      </style>
    </head>
    <body>${content}</body>
    </html>
  `)
  printWindow.document.close()
  setTimeout(() => {
    printWindow.print()
    printWindow.close()
  }, 300)
}
</script>

<template>
  <a-drawer
    v-model:open="drawerVisible"
    :title="title"
    :width="800"
    placement="right"
    :destroy-on-close="true"
  >
    <template #extra>
      <a-space>
        <a-tooltip title="缩小">
          <a-button size="small" @click="scale = Math.max(50, scale - 10)">
            <IconifyIcon icon="lucide:zoom-out" :size="14" />
          </a-button>
        </a-tooltip>
        <span style="font-size: 12px; color: #999">{{ scale }}%</span>
        <a-tooltip title="放大">
          <a-button size="small" @click="scale = Math.min(150, scale + 10)">
            <IconifyIcon icon="lucide:zoom-in" :size="14" />
          </a-button>
        </a-tooltip>
        <a-button type="primary" @click="handlePrint">
          <IconifyIcon icon="lucide:printer" :size="14" style="margin-right: 4px" />
          打印
        </a-button>
      </a-space>
    </template>

    <div class="print-preview-wrapper">
      <div class="print-paper" :style="paperStyle" ref="printRef">
        <!-- 标题 -->
        <div class="print-title">{{ title }}</div>
        <div class="print-subtitle">打印时间：{{ new Date().toLocaleString() }}</div>

        <!-- 自定义模板 -->
        <div v-if="templateHtml" v-html="templateHtml" />

        <!-- 详情字段 -->
        <div v-else>
          <div v-if="fields && data" class="detail-grid">
            <div
              v-for="f in fields"
              :key="f.field"
              class="detail-item"
              :class="{ full: (f.span || 1) >= 2 }"
            >
              <div class="detail-label">{{ f.label }}</div>
              <div class="detail-value">{{ formatValue(data[f.field]) }}</div>
            </div>
          </div>

          <!-- 表格数据 -->
          <table v-if="tableData && tableColumns && tableData.length > 0">
            <thead>
              <tr>
                <th style="width: 40px">#</th>
                <th v-for="col in tableColumns" :key="col.field" :style="col.width ? { width: col.width + 'px' } : {}">
                  {{ col.label }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, idx) in tableData" :key="idx">
                <td>{{ idx + 1 }}</td>
                <td v-for="col in tableColumns" :key="col.field">
                  {{ formatValue(row[col.field]) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="print-footer">
          CooMeng Low-Code Platform · {{ new Date().toLocaleDateString() }}
        </div>
      </div>
    </div>
  </a-drawer>
</template>

<style scoped lang="scss">
.print-preview-wrapper {
  background: #f0f0f0;
  min-height: 100%;
  padding: 20px;
  display: flex;
  justify-content: center;
}

.print-paper {
  background: #fff;
  padding: 20mm;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  transition: transform 0.2s;
}

.print-title {
  font-size: 20px;
  font-weight: 700;
  text-align: center;
  margin-bottom: 8px;
}

.print-subtitle {
  font-size: 12px;
  color: #999;
  text-align: center;
  margin-bottom: 24px;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  overflow: hidden;
}

.detail-item {
  display: flex;
  border-bottom: 1px solid #f0f0f0;
  border-right: 1px solid #f0f0f0;

  &.full {
    grid-column: 1 / -1;
  }
}

.detail-label {
  width: 120px;
  padding: 10px 12px;
  background: #fafafa;
  font-weight: 500;
  font-size: 13px;
  color: #666;
  border-right: 1px solid #f0f0f0;
  flex-shrink: 0;
}

.detail-value {
  flex: 1;
  padding: 10px 12px;
  font-size: 13px;
  color: #333;
  word-break: break-all;
}

table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 20px;

  th {
    background: #fafafa;
    font-weight: 600;
    font-size: 13px;
    color: #333;
  }

  th, td {
    border: 1px solid #e8e8e8;
    padding: 8px 12px;
    text-align: left;
    font-size: 13px;
  }

  tr:nth-child(even) td {
    background: #fafbfc;
  }
}

.print-footer {
  margin-top: 40px;
  padding-top: 12px;
  border-top: 1px solid #e8e8e8;
  font-size: 11px;
  color: #bbb;
  text-align: right;
}

// 移动端适配
@media (max-width: 768px) {
  .print-paper {
    padding: 10mm;
    width: 100% !important;
    min-height: auto !important;
  }

  .detail-grid {
    grid-template-columns: 1fr;
  }
}
</style>

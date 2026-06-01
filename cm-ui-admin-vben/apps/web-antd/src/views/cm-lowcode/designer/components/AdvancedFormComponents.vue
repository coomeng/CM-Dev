<script lang="ts" setup>
/**
 * 高级表单组件集合
 * 包含: RichTextEditor, SignaturePad, LocationPicker, UserSelector, SubTable, FormulaField, DataReference
 */
import { ref, computed } from 'vue'
import { IconifyIcon } from '@vben/icons'

// 高级组件定义
const advancedComponents = [
  {
    type: 'richText',
    name: '富文本编辑器',
    icon: 'lucide:file-text',
    category: 'input',
    description: '支持富文本格式编辑',
    defaultConfig: {
      height: 300,
      toolbar: ['bold', 'italic', 'underline', 'strike', 'link', 'image', 'list', 'quote'],
      placeholder: '请输入内容...',
    }
  },
  {
    type: 'signature',
    name: '电子签名',
    icon: 'lucide:pen-tool',
    category: 'input',
    description: '手写签名画板',
    defaultConfig: {
      width: 400,
      height: 200,
      penColor: '#000000',
      backgroundColor: '#ffffff',
      required: false,
    }
  },
  {
    type: 'location',
    name: '地理位置',
    icon: 'lucide:map-pin',
    category: 'input',
    description: '地图选点/位置选择',
    defaultConfig: {
      mapType: 'amap', // amap | bmap | gmap
      defaultCenter: [116.397428, 39.90923],
      zoom: 15,
      showAddress: true,
      allowSearch: true,
    }
  },
  {
    type: 'userSelector',
    name: '人员选择器',
    icon: 'lucide:users',
    category: 'selector',
    description: '组织架构人员选择',
    defaultConfig: {
      multiple: false,
      showDept: true,
      showAvatar: true,
      maxCount: 10,
      apiUrl: '/api/system/user/list',
    }
  },
  {
    type: 'deptSelector',
    name: '部门选择器',
    icon: 'lucide:building-2',
    category: 'selector',
    description: '组织架构部门选择',
    defaultConfig: {
      multiple: false,
      showTree: true,
      checkStrictly: true,
      apiUrl: '/api/system/dept/tree',
    }
  },
  {
    type: 'subTable',
    name: '子表/明细',
    icon: 'lucide:table',
    category: 'complex',
    description: '嵌套子表格编辑',
    defaultConfig: {
      columns: [],
      addable: true,
      removable: true,
      sortable: true,
      maxRows: 100,
      showIndex: true,
    }
  },
  {
    type: 'formulaField',
    name: '公式计算字段',
    icon: 'lucide:calculator',
    category: 'display',
    description: '根据公式自动计算',
    defaultConfig: {
      formula: '',
      precision: 2,
      prefix: '',
      suffix: '',
      triggerFields: [],
    }
  },
  {
    type: 'dataReference',
    name: '数据引用',
    icon: 'lucide:link-2',
    category: 'selector',
    description: '关联引用其他数据',
    defaultConfig: {
      refTable: '',
      refField: '',
      displayField: '',
      apiUrl: '',
      filters: [],
      allowCreate: false,
    }
  },
  {
    type: 'cascader',
    name: '级联选择',
    icon: 'lucide:git-branch',
    category: 'selector',
    description: '多级联动选择',
    defaultConfig: {
      options: [],
      apiUrl: '',
      loadData: 'lazy', // lazy | eager
      changeOnSelect: false,
      showSearch: true,
    }
  },
  {
    type: 'transfer',
    name: '穿梭框',
    icon: 'lucide:arrow-left-right',
    category: 'selector',
    description: '双栏穿梭选择',
    defaultConfig: {
      titles: ['可选', '已选'],
      showSearch: true,
      apiUrl: '',
      valueProp: 'id',
      labelProp: 'name',
    }
  },
  {
    type: 'imageUpload',
    name: '图片上传',
    icon: 'lucide:image',
    category: 'upload',
    description: '图片上传（支持裁剪）',
    defaultConfig: {
      maxCount: 5,
      maxSize: 5, // MB
      accept: '.jpg,.jpeg,.png,.gif',
      crop: true,
      cropRatio: 1,
      uploadUrl: '/api/upload/image',
    }
  },
  {
    type: 'fileUpload',
    name: '文件上传',
    icon: 'lucide:paperclip',
    category: 'upload',
    description: '通用文件上传',
    defaultConfig: {
      maxCount: 10,
      maxSize: 50, // MB
      accept: '*',
      showList: true,
      uploadUrl: '/api/upload/file',
    }
  },
]

const props = defineProps<{
  modelValue?: string[]
}>()

const emit = defineEmits<{
  (e: 'select', component: any): void
}>()

const searchKeyword = ref('')
const activeCategory = ref('all')

const categories = [
  { key: 'all', label: '全部' },
  { key: 'input', label: '输入' },
  { key: 'selector', label: '选择' },
  { key: 'upload', label: '上传' },
  { key: 'complex', label: '复杂' },
  { key: 'display', label: '展示' },
]

const filteredComponents = computed(() => {
  let list = advancedComponents

  if (activeCategory.value !== 'all') {
    list = list.filter(c => c.category === activeCategory.value)
  }

  if (searchKeyword.value) {
    const kw = searchKeyword.value.toLowerCase()
    list = list.filter(c =>
      c.name.toLowerCase().includes(kw) ||
      c.type.toLowerCase().includes(kw) ||
      c.description.toLowerCase().includes(kw)
    )
  }

  return list
})

function handleSelect(component: any) {
  emit('select', {
    ...component,
    config: { ...component.defaultConfig }
  })
}
</script>

<template>
  <div class="advanced-form-components">
    <div class="component-header">
      <a-input
        v-model:value="searchKeyword"
        placeholder="搜索组件..."
        size="small"
        allow-clear
      >
        <template #prefix>
          <IconifyIcon icon="lucide:search" />
        </template>
      </a-input>
    </div>

    <div class="category-tabs">
      <a-radio-group v-model:value="activeCategory" size="small" button-style="solid">
        <a-radio-button v-for="cat in categories" :key="cat.key" :value="cat.key">
          {{ cat.label }}
        </a-radio-button>
      </a-radio-group>
    </div>

    <div class="component-grid">
      <div
        v-for="comp in filteredComponents"
        :key="comp.type"
        class="component-card"
        @click="handleSelect(comp)"
      >
        <div class="card-icon" :class="comp.category">
          <IconifyIcon :icon="comp.icon" />
        </div>
        <div class="card-content">
          <div class="card-name">{{ comp.name }}</div>
          <div class="card-desc">{{ comp.description }}</div>
        </div>
      </div>
    </div>

    <a-empty v-if="!filteredComponents.length" description="未找到匹配的组件" />
  </div>
</template>

<style scoped>
.advanced-form-components {
  padding: 12px;
}

.component-header {
  margin-bottom: 12px;
}

.category-tabs {
  margin-bottom: 12px;
}

.component-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.component-card {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px;
  border: 1px solid #e8e8e8;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.component-card:hover {
  border-color: #1890ff;
  box-shadow: 0 2px 8px rgba(24, 144, 255, 0.15);
}

.card-icon {
  width: 36px;
  height: 36px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  flex-shrink: 0;
}

.card-icon.input { background: #e6f7ff; color: #1890ff; }
.card-icon.selector { background: #f6ffed; color: #52c41a; }
.card-icon.upload { background: #fff7e6; color: #fa8c16; }
.card-icon.complex { background: #f9f0ff; color: #722ed1; }
.card-icon.display { background: #fff0f6; color: #eb2f96; }

.card-content {
  flex: 1;
  min-width: 0;
}

.card-name {
  font-weight: 500;
  font-size: 13px;
  margin-bottom: 2px;
}

.card-desc {
  font-size: 11px;
  color: #999;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>

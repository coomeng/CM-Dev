<script lang="ts" setup>
import type { GarmentAttributeApi } from '#/api/cmge/garment/attribute';
import type { GarmentCategoryApi } from '#/api/cmge/garment/category';

import { computed, ref, watch } from 'vue';

import { useVbenForm, useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { z } from '#/adapter/form';
import { getSimpleAttributeList } from '#/api/cmge/garment/attribute';
import { createCategory, updateCategory } from '#/api/cmge/garment/category';

const emit = defineEmits(['success']);

const isUpdate = ref(false);
const attributeList = ref<GarmentAttributeApi.Attribute[]>([]);
const selectedAttributes = ref<any[]>([]);

// 加载属性列表
async function loadAttributeList() {
  attributeList.value = await getSimpleAttributeList();
}

const [Modal, modalApi] = useVbenModal({
  async onOpenChange(isOpen) {
    if (isOpen) {
      await loadAttributeList();
      const data = modalApi.getData<GarmentCategoryApi.Category>();
      if (data?.id) {
        isUpdate.value = true;
        await formApi.setValues(data);
        // 解析属性配置
        if (data.attributeConfig) {
          try {
            selectedAttributes.value = JSON.parse(data.attributeConfig);
          } catch {
            selectedAttributes.value = [];
          }
        } else {
          selectedAttributes.value = [];
        }
      } else {
        isUpdate.value = false;
        await formApi.resetForm();
        selectedAttributes.value = [];
      }
    }
  },
});

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 80,
  },
  layout: 'horizontal',
  showDefaultActions: false,
  schema: [
    {
      fieldName: 'id',
      component: 'Input',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      fieldName: 'code',
      label: '类别编码',
      component: 'Input',
      componentProps: {
        placeholder: '请输入类别编码',
      },
      rules: z.string().min(1, '类别编码不能为空'),
    },
    {
      fieldName: 'name',
      label: '类别名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入类别名称',
      },
      rules: z.string().min(1, '类别名称不能为空'),
    },
    {
      fieldName: 'shortName',
      label: '简称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入简称',
      },
    },
    {
      fieldName: 'nameEn',
      label: '英文名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入英文名称',
      },
    },
    {
      fieldName: 'categoryGroup',
      label: '分组',
      component: 'Input',
      componentProps: {
        placeholder: '请输入分组',
      },
    },
    {
      fieldName: 'defaultUnit',
      label: '默认单位',
      component: 'Input',
      componentProps: {
        placeholder: '请输入默认单位',
      },
    },
    {
      fieldName: 'sort',
      label: '排序',
      component: 'InputNumber',
      componentProps: {
        placeholder: '请输入排序',
        min: 0,
      },
      defaultValue: 0,
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'RadioGroup',
      componentProps: {
        options: [
          { label: '开启', value: 0 },
          { label: '关闭', value: 1 },
        ],
        buttonStyle: 'solid',
        optionType: 'button',
      },
      defaultValue: 0,
    },
    {
      fieldName: 'remark',
      label: '备注',
      component: 'Textarea',
      componentProps: {
        placeholder: '请输入备注',
        rows: 2,
      },
    },
  ],
});

// 添加属性
function handleAddAttribute(attr: GarmentAttributeApi.Attribute) {
  if (selectedAttributes.value.find((a) => a.attrId === attr.id)) {
    message.warning('该属性已添加');
    return;
  }
  selectedAttributes.value.push({
    attrId: attr.id,
    attrCode: attr.code,
    attrName: attr.name,
    required: false,
    showInDoc: true,
    sort: selectedAttributes.value.length + 1,
  });
}

// 移除属性
function handleRemoveAttribute(index: number) {
  selectedAttributes.value.splice(index, 1);
}

async function handleSubmit() {
  const { valid } = await formApi.validate();
  if (!valid) {
    return;
  }
  const hideLoading = message.loading({ content: '正在提交...', duration: 0 });
  try {
    const values = await formApi.getValues();
    const data = {
      ...values,
      attributeConfig: JSON.stringify(selectedAttributes.value),
    } as GarmentCategoryApi.Category;

    if (isUpdate.value) {
      await updateCategory(data);
      message.success('更新成功');
    } else {
      await createCategory(data);
      message.success('创建成功');
    }
    modalApi.close();
    emit('success');
  } finally {
    hideLoading();
  }
}
</script>

<template>
  <Modal :title="isUpdate ? '编辑物料类别' : '新增物料类别'">
    <Form class="mx-4" />

    <div class="mt-4 border-t pt-4">
      <div class="mb-2 font-medium">属性配置</div>

      <!-- 已选属性列表 -->
      <div v-if="selectedAttributes.length > 0" class="mb-4">
        <div class="mb-2 text-gray-500">已配置属性（可拖拽排序）：</div>
        <div class="space-y-2">
          <div
            v-for="(attr, index) in selectedAttributes"
            :key="attr.attrId"
            class="flex items-center gap-2 rounded border bg-gray-50 p-2"
          >
            <span class="cursor-move">☰</span>
            <span class="flex-1">{{ attr.attrName }}</span>
            <a-checkbox v-model:checked="attr.required">必填</a-checkbox>
            <a-checkbox v-model:checked="attr.showInDoc">单据显示</a-checkbox>
            <a-button type="link" danger size="small" @click="handleRemoveAttribute(index)">
              删除
            </a-button>
          </div>
        </div>
      </div>
      <div v-else class="mb-4 text-gray-400">暂未配置属性</div>

      <!-- 可选属性列表 -->
      <div class="mb-2 text-gray-500">从属性库添加：</div>
      <div class="flex flex-wrap gap-2">
        <a-tag
          v-for="attr in attributeList"
          :key="attr.id"
          class="cursor-pointer"
          color="blue"
          @click="handleAddAttribute(attr)"
        >
          + {{ attr.name }}
        </a-tag>
      </div>
    </div>

    <template #footer>
      <div class="flex justify-end gap-2">
        <a-button @click="modalApi.close()">取消</a-button>
        <a-button type="primary" @click="handleSubmit">确定</a-button>
      </div>
    </template>
  </Modal>
</template>

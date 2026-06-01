<script lang="ts" setup>
import type { GarmentCategoryApi } from '#/api/cmge/garment/category';
import type { GarmentProductApi } from '#/api/cmge/garment/product';

import { computed, onMounted, ref, watch } from 'vue';

import { useVbenForm, useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { z } from '#/adapter/form';
import { getCategory, getSimpleCategoryList } from '#/api/cmge/garment/category';
import { createProductItem, updateProductItem } from '#/api/cmge/garment/product';

// 属性配置类型
interface AttributeConfigItem {
  attrId: number;
  attrCode: string;
  attrName: string;
  required: boolean;
  showInDoc: boolean;
  sort: number;
}

const emit = defineEmits(['success']);

const isUpdate = ref(false);
const categoryList = ref<GarmentCategoryApi.Category[]>([]);
const selectedCategoryId = ref<number | undefined>(undefined);
const attributeConfig = ref<AttributeConfigItem[]>([]);
const attributeValues = ref<Record<string, any>>({});

async function loadCategoryList() {
  categoryList.value = await getSimpleCategoryList();
}

// 加载类别的属性配置
async function loadAttributeConfig(categoryId: number) {
  try {
    const category = await getCategory(categoryId);
    if (category?.attributeConfig) {
      attributeConfig.value = JSON.parse(category.attributeConfig);
    } else {
      attributeConfig.value = [];
    }
  } catch {
    attributeConfig.value = [];
  }
}

// 监听类别变化
watch(selectedCategoryId, async (newVal) => {
  if (newVal) {
    await loadAttributeConfig(newVal);
    // 重置属性值
    attributeValues.value = {};
  } else {
    attributeConfig.value = [];
    attributeValues.value = {};
  }
});

onMounted(() => {
  loadCategoryList();
});

const [Modal, modalApi] = useVbenModal({
  async onOpenChange(isOpen) {
    if (isOpen) {
      const data = modalApi.getData<GarmentProductApi.ProductItem>();
      if (data?.id) {
        isUpdate.value = true;
        await formApi.setValues(data);
        selectedCategoryId.value = data.categoryId;
        // 解析已有的属性值
        if (data.attributeValues) {
          try {
            attributeValues.value = JSON.parse(data.attributeValues);
          } catch {
            attributeValues.value = {};
          }
        }
      } else {
        isUpdate.value = false;
        await formApi.resetForm();
        await formApi.setValues({ categoryId: undefined }, false);
        selectedCategoryId.value = undefined;
        attributeConfig.value = [];
        attributeValues.value = {};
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
      label: '商品编码',
      component: 'Input',
      componentProps: {
        placeholder: '请输入商品编码',
      },
      rules: z.string().min(1, '商品编码不能为空'),
    },
    {
      fieldName: 'categoryId',
      label: '所属大类',
      component: 'Select',
      componentProps: {
        options: categoryList,
        fieldNames: { label: 'name', value: 'id' },
        placeholder: '请选择所属大类',
        showSearch: true,
        optionFilterProp: 'label',
        onChange: (val: number) => {
          selectedCategoryId.value = val;
        },
      },
      rules: z.number({ message: '请选择所属大类' }),
    },
    {
      fieldName: 'name',
      label: '商品名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入商品名称',
      },
      rules: z.string().min(1, '商品名称不能为空'),
    },
    {
      fieldName: 'shortCode',
      label: '缩码',
      component: 'Input',
      componentProps: {
        placeholder: '请输入缩码',
      },
    },
    {
      fieldName: 'unit',
      label: '单位',
      component: 'Input',
      componentProps: {
        placeholder: '请输入单位',
      },
    },
    {
      fieldName: 'barcode',
      label: '条形码',
      component: 'Input',
      componentProps: {
        placeholder: '请输入条形码',
      },
    },
    {
      fieldName: 'purchasePrice',
      label: '采购参考价',
      component: 'InputNumber',
      componentProps: {
        placeholder: '请输入采购参考价',
        min: 0,
        precision: 2,
      },
    },
    {
      fieldName: 'safetyStock',
      label: '安全库存',
      component: 'InputNumber',
      componentProps: {
        placeholder: '请输入安全库存',
        min: 0,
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

async function handleSubmit() {
  const { valid } = await formApi.validate();
  if (!valid) {
    return;
  }
  // 验证必填属性
  for (const attr of attributeConfig.value) {
    if (attr.required && !attributeValues.value[attr.attrCode]) {
      message.error(`请填写${attr.attrName}`);
      return;
    }
  }
  const hideLoading = message.loading({ content: '正在提交...', duration: 0 });
  try {
    const values = await formApi.getValues();
    const data = {
      ...values,
      attributeValues: JSON.stringify(attributeValues.value),
    } as GarmentProductApi.ProductItem;
    if (isUpdate.value) {
      await updateProductItem(data);
      message.success('更新成功');
    } else {
      await createProductItem(data);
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
  <Modal :title="isUpdate ? '编辑物料明细' : '新增物料明细'">
    <Form class="mx-4" />

    <!-- 动态属性区域 -->
    <div v-if="attributeConfig.length > 0" class="mx-4 mt-4 border-t pt-4">
      <div class="mb-3 font-medium">属性信息</div>
      <div class="grid grid-cols-2 gap-4">
        <div v-for="attr in attributeConfig" :key="attr.attrId" class="flex items-center">
          <label class="w-20 text-right pr-2">
            <span v-if="attr.required" class="text-red-500">*</span>
            {{ attr.attrName }}
          </label>
          <a-input
            v-model:value="attributeValues[attr.attrCode]"
            :placeholder="`请输入${attr.attrName}`"
            class="flex-1"
          />
        </div>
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

<script lang="ts" setup>
import type { GarmentAttributeApi } from '#/api/cmge/garment/attribute';

import { ref } from 'vue';

import { useVbenForm, useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { z } from '#/adapter/form';
import { createAttribute, updateAttribute } from '#/api/cmge/garment/attribute';

const emit = defineEmits(['success']);

const isUpdate = ref(false);

const dataTypeOptions = [
  { label: '文本', value: 1 },
  { label: '数值', value: 2 },
  { label: '单选', value: 3 },
  { label: '多选', value: 4 },
  { label: '日期', value: 5 },
];

const [Modal, modalApi] = useVbenModal({
  async onOpenChange(isOpen) {
    if (isOpen) {
      const data = modalApi.getData<GarmentAttributeApi.Attribute>();
      if (data?.id) {
        isUpdate.value = true;
        await formApi.setValues(data);
      } else {
        isUpdate.value = false;
        await formApi.resetForm();
        await formApi.setValues({ dataType: undefined }, false);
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
      label: '属性编码',
      component: 'Input',
      componentProps: {
        placeholder: '请输入属性编码',
      },
      rules: z.string().min(1, '属性编码不能为空'),
    },
    {
      fieldName: 'name',
      label: '属性名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入属性名称',
      },
      rules: z.string().min(1, '属性名称不能为空'),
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
      fieldName: 'dataType',
      label: '数据类型',
      component: 'Select',
      componentProps: {
        options: dataTypeOptions,
        placeholder: '请选择数据类型',
        allowClear: true,
      },
      rules: z.number({ message: '请选择数据类型' }).min(1, '请选择数据类型'),
    },
    {
      fieldName: 'options',
      label: '选项值',
      component: 'Textarea',
      componentProps: {
        placeholder: '请输入选项值，JSON数组格式，如：["选项1","选项2"]',
        rows: 3,
      },
      help: '单选/多选类型需要填写，JSON数组格式',
    },
    {
      fieldName: 'unit',
      label: '单位',
      component: 'Input',
      componentProps: {
        placeholder: '请输入单位，如：cm、g/m²',
      },
      help: '数值类型可填写单位',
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
  const hideLoading = message.loading({ content: '正在提交...', duration: 0 });
  try {
    const data =
      (await formApi.getValues()) as GarmentAttributeApi.Attribute;
    if (isUpdate.value) {
      await updateAttribute(data);
      message.success('更新成功');
    } else {
      await createAttribute(data);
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
  <Modal :title="isUpdate ? '编辑属性' : '新增属性'">
    <Form class="mx-4" />
    <template #footer>
      <div class="flex justify-end gap-2">
        <a-button @click="modalApi.close()">取消</a-button>
        <a-button type="primary" @click="handleSubmit">确定</a-button>
      </div>
    </template>
  </Modal>
</template>

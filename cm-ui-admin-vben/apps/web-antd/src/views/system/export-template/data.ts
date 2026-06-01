import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { $t } from '#/locales';

/** 表格列定义 */
export function useGridColumns(): VxeTableGridOptions['columns'] {
  return [
    { type: 'checkbox', width: 50 },
    { title: '模板名称', field: 'templateName', minWidth: 180 },
    { title: '所属模块', field: 'moduleCode', minWidth: 150 },
    {
      title: '模板类型',
      field: 'templateType',
      width: 100,
      slots: { default: 'templateType' },
    },
    {
      title: '配置模式',
      field: 'configMode',
      width: 100,
      slots: { default: 'configMode' },
    },
    {
      title: '默认',
      field: 'isDefault',
      width: 80,
      slots: { default: 'isDefault' },
    },
    {
      title: '状态',
      field: 'status',
      width: 80,
      slots: { default: 'status' },
    },
    { title: '描述', field: 'description', minWidth: 200 },
    {
      title: '创建时间',
      field: 'createTime',
      width: 160,
      formatter: 'formatDateTime',
    },
    {
      title: $t('ui.actionTitle.operation'),
      field: 'action',
      fixed: 'right',
      width: 180,
      slots: { default: 'action' },
    },
  ];
}

/** 搜索表单 Schema */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'templateName',
      label: '模板名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入模板名称',
        allowClear: true,
      },
    },
    {
      fieldName: 'moduleCode',
      label: '所属模块',
      component: 'Input',
      componentProps: {
        placeholder: '请输入模块编码',
        allowClear: true,
      },
    },
    {
      fieldName: 'templateType',
      label: '模板类型',
      component: 'Select',
      componentProps: {
        placeholder: '请选择模板类型',
        allowClear: true,
        options: [
          { label: 'Excel', value: 'excel' },
          { label: 'PDF', value: 'pdf' },
          { label: 'Word', value: 'word' },
        ],
      },
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'Select',
      componentProps: {
        placeholder: '请选择状态',
        allowClear: true,
        options: [
          { label: '启用', value: 1 },
          { label: '禁用', value: 0 },
        ],
      },
    },
  ];
}

/** 表单 Schema */
export function useFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'templateName',
      label: '模板名称',
      component: 'Input',
      rules: 'required',
      componentProps: {
        placeholder: '请输入模板名称',
      },
    },
    {
      fieldName: 'moduleCode',
      label: '所属模块',
      component: 'Input',
      rules: 'required',
      componentProps: {
        placeholder: '请输入模块编码（如 sample_lend）',
      },
    },
    {
      fieldName: 'templateType',
      label: '模板类型',
      component: 'RadioGroup',
      defaultValue: 'excel',
      rules: 'required',
      componentProps: {
        options: [
          { label: 'Excel', value: 'excel' },
          { label: 'PDF', value: 'pdf' },
          { label: 'Word', value: 'word' },
        ],
        buttonStyle: 'solid',
      },
    },
    {
      fieldName: 'configMode',
      label: '配置模式',
      component: 'RadioGroup',
      defaultValue: 'quick',
      rules: 'required',
      componentProps: {
        options: [
          { label: '快速配置', value: 'quick' },
          { label: '高级模式', value: 'advanced' },
        ],
        buttonStyle: 'solid',
      },
    },
    {
      fieldName: 'description',
      label: '模板描述',
      component: 'Textarea',
      componentProps: {
        placeholder: '请输入模板描述',
        rows: 2,
      },
    },
    {
      fieldName: 'isDefault',
      label: '默认模板',
      component: 'Switch',
      defaultValue: false,
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'RadioGroup',
      defaultValue: 1,
      componentProps: {
        options: [
          { label: '启用', value: 1 },
          { label: '禁用', value: 0 },
        ],
      },
    },
  ];
}

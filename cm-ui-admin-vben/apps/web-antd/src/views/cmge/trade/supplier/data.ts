import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { CommonStatusEnum, DICT_TYPE } from '@vben/constants';
import { getDictOptions } from '@vben/hooks';

import { z } from '#/adapter/form';

/** 新增/修改的表单 */
export function useFormSchema(): VbenFormSchema[] {
  return [
    {
      component: 'Input',
      fieldName: 'id',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      component: 'Input',
      fieldName: 'code',
      label: '供应商编码',
      componentProps: {
        placeholder: '系统自动生成',
      },
      dependencies: {
        triggerFields: ['id'],
        disabled(values) {
          return !!values.id;
        },
        show(values) {
          return !!values.id;
        },
      },
    },
    {
      component: 'Input',
      fieldName: 'name',
      label: '供应商名称',
      rules: 'required',
      componentProps: {
        placeholder: '请输入供应商名称',
      },
    },
    {
      fieldName: 'type',
      label: '供应商类型',
      component: 'Select',
      componentProps: {
        placeholder: '请选择类型',
        options: [
          { label: '面料供应商', value: 1 },
          { label: '辅料供应商', value: 2 },
          { label: '加工厂', value: 3 },
          { label: '综合供应商', value: 4 },
        ],
      },
    },
    {
      fieldName: 'address',
      label: '地址',
      component: 'Input',
      componentProps: {
        placeholder: '请输入地址',
      },
      formItemClass: 'col-span-2',
    },
    {
      fieldName: 'paymentCycle',
      label: '账期(天)',
      component: 'InputNumber',
      componentProps: {
        placeholder: '请输入账期',
        precision: 0,
        min: 0,
        style: { width: '100%' },
      },
    },
    {
      fieldName: 'qualityLevel',
      label: '质量等级',
      component: 'Select',
      componentProps: {
        placeholder: '请选择质量等级',
        options: [
          { label: 'A级 (优秀)', value: 'A' },
          { label: 'B级 (良好)', value: 'B' },
          { label: 'C级 (一般)', value: 'C' },
        ],
      },
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'RadioGroup',
      componentProps: {
        options: getDictOptions(DICT_TYPE.COMMON_STATUS, 'number'),
        buttonStyle: 'solid',
        optionType: 'button',
      },
      rules: z.number().default(CommonStatusEnum.ENABLE),
    },
    {
      fieldName: 'remark',
      label: '备注',
      component: 'Textarea',
      componentProps: {
        placeholder: '请输入备注',
        rows: 3,
      },
      formItemClass: 'col-span-2',
    },
    {
      fieldName: 'taxNo',
      label: '税号',
      component: 'Input',
      componentProps: {
        placeholder: '请输入税号',
      },
    },
  ];
}

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: '供应商名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入供应商名称',
        allowClear: true,
      },
    },
    {
      fieldName: 'code',
      label: '供应商编码',
      component: 'Input',
      componentProps: {
        placeholder: '请输入供应商编码',
        allowClear: true,
      },
    },
    {
      fieldName: 'type',
      label: '供应商类型',
      component: 'Select',
      componentProps: {
        placeholder: '请选择类型',
        allowClear: true,
        options: [
          { label: '面料供应商', value: 1 },
          { label: '辅料供应商', value: 2 },
          { label: '加工厂', value: 3 },
          { label: '综合供应商', value: 4 },
        ],
      },
    },
  ];
}

/** 供应商类型映射 */
const supplierTypeMap: Record<number, string> = {
  1: '面料',
  2: '辅料',
  3: '加工厂',
  4: '综合',
};

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions['columns'] {
  return [
    {
      field: 'code',
      title: '供应商编码',
      minWidth: 120,
    },
    {
      field: 'name',
      title: '供应商名称',
      minWidth: 150,
    },
    {
      field: 'type',
      title: '类型',
      minWidth: 100,
      formatter({ cellValue }: { cellValue: number }) {
        return supplierTypeMap[cellValue] || '-';
      },
    },
    {
      field: 'paymentCycle',
      title: '账期(天)',
      minWidth: 90,
    },
    {
      field: 'qualityLevel',
      title: '质量等级',
      minWidth: 90,
    },
    {
      field: 'status',
      title: '状态',
      minWidth: 80,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.COMMON_STATUS },
      },
    },
    {
      field: 'createTime',
      title: '创建时间',
      minWidth: 180,
      formatter: 'formatDateTime',
    },
    {
      title: '操作',
      width: 130,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

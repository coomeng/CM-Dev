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
      label: '客户编码',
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
      label: '客户名称',
      rules: 'required',
      componentProps: {
        placeholder: '请输入客户名称',
      },
    },
    {
      component: 'Input',
      fieldName: 'nameEn',
      label: '英文名称',
      componentProps: {
        placeholder: '请输入英文名称',
      },
    },
    {
      fieldName: 'country',
      label: '国家',
      component: 'Input',
      componentProps: {
        placeholder: '请输入国家',
      },
    },
    {
      fieldName: 'region',
      label: '区域',
      component: 'Input',
      componentProps: {
        placeholder: '如: North America, Europe',
      },
    },
    {
      fieldName: 'currency',
      label: '结算币种',
      component: 'Select',
      componentProps: {
        placeholder: '请选择币种',
        options: [
          { label: 'USD (美元)', value: 'USD' },
          { label: 'EUR (欧元)', value: 'EUR' },
          { label: 'GBP (英镑)', value: 'GBP' },
          { label: 'JPY (日元)', value: 'JPY' },
          { label: 'CNY (人民币)', value: 'CNY' },
          { label: 'HKD (港币)', value: 'HKD' },
        ],
      },
      defaultValue: 'USD',
    },
    {
      fieldName: 'paymentTerms',
      label: '付款方式',
      component: 'Select',
      componentProps: {
        placeholder: '请选择付款方式',
        options: [
          { label: 'T/T (电汇)', value: 'T/T' },
          { label: 'L/C (信用证)', value: 'L/C' },
          { label: 'D/P (付款交单)', value: 'D/P' },
          { label: 'D/A (承兑交单)', value: 'D/A' },
          { label: 'O/A (赊账)', value: 'O/A' },
        ],
      },
    },
    {
      fieldName: 'creditLimit',
      label: '信用额度',
      component: 'InputNumber',
      componentProps: {
        placeholder: '请输入信用额度',
        precision: 2,
        min: 0,
        style: { width: '100%' },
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
      fieldName: 'consignee',
      label: '收货人抬头',
      component: 'Input',
      componentProps: {
        placeholder: '请输入收货人抬头',
      },
    },
    {
      fieldName: 'level',
      label: '客户等级',
      component: 'Select',
      componentProps: {
        placeholder: '请选择等级',
        options: [
          { label: 'A级 (核心客户)', value: 1 },
          { label: 'B级 (重要客户)', value: 2 },
          { label: 'C级 (一般客户)', value: 3 },
        ],
      },
    },
    {
      fieldName: 'creditInsurance',
      label: '信保',
      component: 'Switch',
      componentProps: {
        checkedValue: 1,
        unCheckedValue: 0,
        checkedChildren: '是',
        unCheckedChildren: '否',
        class: '!w-auto',
      },
      defaultValue: 0,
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
  ];
}

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: '客户名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入客户名称',
        allowClear: true,
      },
    },
    {
      fieldName: 'code',
      label: '客户编码',
      component: 'Input',
      componentProps: {
        placeholder: '请输入客户编码',
        allowClear: true,
      },
    },
    {
      fieldName: 'country',
      label: '国家',
      component: 'Input',
      componentProps: {
        placeholder: '请输入国家',
        allowClear: true,
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions['columns'] {
  return [
    {
      field: 'code',
      title: '客户编码',
      minWidth: 120,
    },
    {
      field: 'name',
      title: '客户名称',
      minWidth: 150,
    },
    {
      field: 'nameEn',
      title: '英文名称',
      minWidth: 150,
      showOverflow: 'tooltip',
    },
    {
      field: 'country',
      title: '国家',
      minWidth: 100,
    },
    {
      field: 'currency',
      title: '币种',
      minWidth: 80,
    },
    {
      field: 'paymentTerms',
      title: '付款方式',
      minWidth: 100,
    },
    {
      field: 'consignee',
      title: '收货人抬头',
      minWidth: 130,
    },
    {
      field: 'level',
      title: '等级',
      minWidth: 80,
      formatter({ cellValue }: { cellValue: number }) {
        const map: Record<number, string> = { 1: 'A级', 2: 'B级', 3: 'C级' };
        return map[cellValue] || '-';
      },
    },
    {
      field: 'creditInsurance',
      title: '信保',
      minWidth: 70,
      formatter({ cellValue }: { cellValue: number }) {
        return cellValue === 1 ? '是' : '否';
      },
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

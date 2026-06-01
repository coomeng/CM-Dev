import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace SystemExportTemplateApi {
  /** 导出模板 */
  export interface ExportTemplate {
    id?: string;
    templateName: string;
    moduleCode: string;
    templateType: 'excel' | 'pdf' | 'word';
    configMode: 'quick' | 'advanced';
    templateFile?: string;
    quickConfig?: string;
    description?: string;
    isDefault?: boolean;
    sortOrder?: number;
    status?: number;
    createBy?: string;
    createTime?: Date;
    updateBy?: string;
    updateTime?: Date;
  }

  /** 快速配置数据 */
  export interface QuickConfig {
    masterFields: FieldConfig[];
    detailFields: FieldConfig[];
  }

  /** 字段配置 */
  export interface FieldConfig {
    field: string;
    label: string;
    type?: string;
    checked?: boolean;
  }

  /** 模块选项 */
  export interface ModuleOption {
    label: string;
    value: string;
  }
}

/** 查询导出模板列表 */
export function getExportTemplatePage(params: PageParam) {
  return requestClient.get<PageResult<SystemExportTemplateApi.ExportTemplate>>(
    '/system/export-template/page',
    { params },
  );
}

/** 查询导出模板详情 */
export function getExportTemplate(id: string) {
  return requestClient.get<SystemExportTemplateApi.ExportTemplate>(
    `/system/export-template/get?id=${id}`,
  );
}

/** 根据模块获取可用模板 */
export function getExportTemplateByModule(moduleCode: string) {
  return requestClient.get<SystemExportTemplateApi.ExportTemplate[]>(
    `/system/export-template/list-by-module?moduleCode=${moduleCode}`,
  );
}

/** 新增导出模板 */
export function createExportTemplate(
  data: SystemExportTemplateApi.ExportTemplate,
) {
  return requestClient.post('/system/export-template/create', data);
}

/** 修改导出模板 */
export function updateExportTemplate(
  data: SystemExportTemplateApi.ExportTemplate,
) {
  return requestClient.put('/system/export-template/update', data);
}

/** 删除导出模板 */
export function deleteExportTemplate(id: string) {
  return requestClient.delete(`/system/export-template/delete?id=${id}`);
}

/** 获取模块列表（用于选择所属模块） */
export function getModuleList() {
  return requestClient.get<SystemExportTemplateApi.ModuleOption[]>(
    '/system/export-template/module-list',
  );
}

/** 获取模块字段配置 */
export function getModuleFields(moduleCode: string) {
  return requestClient.get<{
    masterFields: SystemExportTemplateApi.FieldConfig[];
    detailFields: SystemExportTemplateApi.FieldConfig[];
  }>(`/system/export-template/module-fields?moduleCode=${moduleCode}`);
}

/** 执行导出 */
export function executeExport(params: {
  templateId: string;
  billId: string;
  billType: string;
}) {
  return requestClient.download('/system/export-template/export', { params });
}

/** 执行PDF导出 */
export function executeExportPdf(params: {
  templateId: string;
  billId: string;
  billType: string;
}) {
  return requestClient.download('/system/export-template/export-pdf', {
    params,
  });
}

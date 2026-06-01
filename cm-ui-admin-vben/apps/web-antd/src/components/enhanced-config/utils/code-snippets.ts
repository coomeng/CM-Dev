/**
 * 代码片段库
 * 为 CodeEditor 提供常用的代码片段
 * 从 MG-A 系统迁移
 */

export interface CodeSnippet {
  id: string
  label: string
  description: string
  code: string
  hookType?: string
}

// beforeLoad 钩子代码片段
export const beforeLoadSnippets: CodeSnippet[] = [
  {
    id: 'setDefaultDate',
    label: '设置默认日期范围',
    description: '自动设置默认的日期查询范围',
    code: `// 设置默认日期范围
if (!params.startDate) {
  const lastMonth = new Date();
  lastMonth.setMonth(lastMonth.getMonth() - 1);
  params.startDate = lastMonth;
}

if (!params.endDate) {
  params.endDate = new Date();
}`
  },
  {
    id: 'addFilter',
    label: '添加过滤条件',
    description: '动态添加查询过滤条件',
    code: `// 添加过滤条件
if (!params.filters) {
  params.filters = {};
}

// 添加状态过滤
params.filters.status = 'active';

// 添加用户过滤
params.filters.userId = window.$common.getUserId();`
  },
  {
    id: 'modifyParams',
    label: '修改查询参数',
    description: '根据业务规则修改查询参数',
    code: `// 修改查询参数
// 添加当前用户
params.currentUserId = window.$common.getUserId();

// 添加当前部门
params.deptId = window.$common.getDeptId();

// 添加时间戳
params.timestamp = new Date().getTime();

return params;`
  },
  {
    id: 'validateParams',
    label: '验证查询参数',
    description: '在加载前验证参数有效性',
    code: `// 验证查询参数
if (!params.id) {
  throw new Error('缺少必要参数：id');
}

if (params.id <= 0) {
  throw new Error('参数 id 必须大于 0');
}

return params;`
  }
]

// afterLoad 钩子代码片段
export const afterLoadSnippets: CodeSnippet[] = [
  {
    id: 'calculateSummary',
    label: '计算汇总数据',
    description: '自动计算明细的汇总信息',
    code: `// 计算汇总数据
if (data.details && data.details.length > 0) {
  data.summary = {
    totalQuantity: 0,
    totalAmount: 0,
    totalPrice: 0
  };

  data.details.forEach(item => {
    data.summary.totalQuantity += (item.quantity || 0);
    data.summary.totalAmount += (item.amount || 0);
    data.summary.totalPrice += ((item.price || 0) * (item.quantity || 0));
  });
}

return data;`
  },
  {
    id: 'formatData',
    label: '格式化数据',
    description: '格式化加载的数据',
    code: `// 格式化数据
if (data.details) {
  data.details = data.details.map((item, index) => {
    // 格式化日期
    if (item.date) {
      item.date = new Date(item.date);
    }

    // 格式化金额（保留2位小数）
    if (item.amount) {
      item.amount = parseFloat(item.amount).toFixed(2);
    }

    // 添加序号
    item.index = index + 1;

    return item;
  });
}

return data;`
  },
  {
    id: 'enrichData',
    label: '补充关联数据',
    description: '补充额外的关联信息',
    code: `// 补充关联数据
(async () => {
  if (data.details) {
    // 补充用户名
    const userMap = await window.$common.get('/api/users/map');

    data.details.forEach(item => {
      if (item.userId && userMap[item.userId]) {
        item.userName = userMap[item.userId].name;
      }
    });
  }

  return data;
})();`
  },
  {
    id: 'setDefaultValues',
    label: '设置默认值',
    description: '为明细设置默认值',
    code: `// 设置默认值
if (!data.details || data.details.length === 0) {
  // 创建一个空行
  data.details = [{
    quantity: 1,
    price: 0,
    amount: 0,
    status: 'draft'
  }];
}

return data;`
  }
]

// beforeSave 钩子代码片段
export const beforeSaveSnippets: CodeSnippet[] = [
  {
    id: 'validateRequired',
    label: '验证必填字段',
    description: '验证主表和明细的必填字段',
    code: `// 验证必填字段
// 验证主表
if (!data.master.orderNo) {
  throw new Error('单据编号不能为空');
}

if (!data.master.orderDate) {
  throw new Error('单据日期不能为空');
}

// 验证明细
if (!data.details || data.details.length === 0) {
  throw new Error('明细不能为空');
}

data.details.forEach((item, index) => {
  if (!item.productCode) {
    throw new Error(\`第 \${index + 1} 行：产品编码不能为空\`);
  }

  if (!item.quantity || item.quantity <= 0) {
    throw new Error(\`第 \${index + 1} 行：数量必须大于 0\`);
  }
});

return data;`
  },
  {
    id: 'calculateAmount',
    label: '自动计算金额',
    description: '自动计算明细和总金额',
    code: `// 自动计算金额
if (data.details) {
  let totalAmount = 0;

  data.details.forEach(item => {
    // 计算明细金额
    item.amount = (item.price || 0) * (item.quantity || 0);

    // 累加总金额
    totalAmount += item.amount;
  });

  // 设置主表总金额
  data.master.totalAmount = totalAmount;
}

return data;`
  },
  {
    id: 'setAuditInfo',
    label: '设置审核信息',
    description: '添加创建/修改人信息',
    code: `// 设置审核信息
const userId = window.$common.getUserId();
const userName = window.$common.getUserName();
const now = new Date();

if (!data.master.id) {
  // 新建时设置创建人
  data.master.createBy = userId;
  data.master.createByName = userName;
  data.master.createDate = now;
} else {
  // 修改时设置修改人
  data.master.updateBy = userId;
  data.master.updateByName = userName;
  data.master.updateDate = now;
}

return data;`
  },
  {
    id: 'businessValidation',
    label: '业务规则验证',
    description: '验证复杂的业务规则',
    code: `// 业务规则验证
(async () => {
  // 验证库存
  if (data.master.type === 'out') {
    for (const item of data.details) {
      const stock = await window.$common.get(\`/api/stock/\${item.productCode}\`);

      if (stock.quantity < item.quantity) {
        throw new Error(\`产品 \${item.productCode} 库存不足，当前库存：\${stock.quantity}\`);
      }
    }
  }

  // 验证金额限制
  if (data.master.totalAmount > 100000) {
    if (!data.master.approvedBy) {
      throw new Error('金额超过 10 万元，需要审批');
    }
  }

  return data;
})();`
  }
]

// afterSave 钩子代码片段
export const afterSaveSnippets: CodeSnippet[] = [
  {
    id: 'showSuccess',
    label: '显示成功消息',
    description: '保存成功后显示提示',
    code: `// 显示成功消息
window.$message.success('保存成功');

// 返回列表页
setTimeout(() => {
  window.$router.back();
}, 1500);`
  },
  {
    id: 'triggerWorkflow',
    label: '触发后续流程',
    description: '保存后触发其他业务流程',
    code: `// 触发后续流程
(async () => {
  if (result.id) {
    // 发送通知
    await window.$common.post('/api/notifications', {
      type: 'order_created',
      orderId: result.id,
      userId: data.master.createBy
    });

    // 更新库存
    await window.$common.post('/api/stock/update', {
      orderId: result.id,
      details: data.details
    });
  }

  window.$message.success('保存成功，已触发后续流程');
})();`
  },
  {
    id: 'updateRelated',
    label: '更新关联数据',
    description: '更新相关联的其他数据',
    code: `// 更新关联数据
(async () => {
  if (result.id && data.master.relatedOrderId) {
    // 更新关联单据状态
    await window.$common.put(\`/api/orders/\${data.master.relatedOrderId}\`, {
      status: 'completed',
      completedOrderId: result.id
    });
  }

  window.$message.success('保存成功，关联数据已更新');
})();`
  }
]

// 字段变化事件代码片段
export const fieldChangeSnippets: CodeSnippet[] = [
  {
    id: 'calculatePrice',
    label: '计算金额',
    description: '数量或单价变化时自动计算金额',
    code: `// 计算金额
if (fieldName === 'quantity' || fieldName === 'price') {
  const quantity = row.quantity || 0;
  const price = row.price || 0;
  row.amount = quantity * price;
}`
  },
  {
    id: 'loadRelatedData',
    label: '加载关联数据',
    description: '字段变化时加载相关数据',
    code: `// 加载关联数据
(async () => {
  if (fieldName === 'productCode' && newValue) {
    // 加载产品信息
    const product = await window.$common.get(\`/api/products/\${newValue}\`);

    if (product) {
      row.productName = product.name;
      row.price = product.price;
      row.unit = product.unit;
    }
  }
})();`
  },
  {
    id: 'validateValue',
    label: '值变化验证',
    description: '验证输入的值是否合法',
    code: `// 值变化验证
if (fieldName === 'quantity') {
  if (newValue < 0) {
    window.$message.warning('数量不能为负数');
    row.quantity = 0;
    return;
  }

  if (newValue > 9999) {
    window.$message.warning('数量不能超过 9999');
    row.quantity = 9999;
  }
}`
  }
]

// 所有代码片段的映射
export const allSnippets: Record<string, CodeSnippet[]> = {
  beforeLoad: beforeLoadSnippets,
  afterLoad: afterLoadSnippets,
  beforeSave: beforeSaveSnippets,
  afterSave: afterSaveSnippets,
  fieldChange: fieldChangeSnippets
}

// 获取指定类型的代码片段
export function getSnippets(hookType: string): CodeSnippet[] {
  return allSnippets[hookType] || []
}

// 获取所有代码片段（用于搜索）
export function getAllSnippets(): CodeSnippet[] {
  const all: CodeSnippet[] = []
  Object.keys(allSnippets).forEach(key => {
    allSnippets[key]!.forEach(snippet => {
      all.push({
        ...snippet,
        hookType: key
      })
    })
  })
  return all
}

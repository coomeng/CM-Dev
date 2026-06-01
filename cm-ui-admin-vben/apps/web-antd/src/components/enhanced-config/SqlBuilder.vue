<script lang="ts" setup>
/**
 * SqlBuilder SQL可视化构建器
 * 从 MG-A 系统迁移，适配 Ant Design Vue
 *
 * 集成子构建器组件：
 * - WhereBuilder: WHERE条件构建
 * - OrderBuilder: ORDER BY排序
 * - GroupBuilder: GROUP BY分组
 * - JoinBuilder: JOIN关联
 */
import { ref, computed, watch } from 'vue'
import { Card, Button, Space, Tabs, TabPane, Form, FormItem, Input, InputNumber, Select, Alert, Empty, Row, Col, message } from 'ant-design-vue'
import { generateSelectSQL, validateSQLConfig, formatSQL as formatSQLUtil } from './utils/sql-generator'
import type { SQLConfig } from './utils/sql-generator'
import WhereBuilder from './WhereBuilder.vue'
import OrderBuilder from './OrderBuilder.vue'
import GroupBuilder from './GroupBuilder.vue'
import JoinBuilder from './JoinBuilder.vue'

defineOptions({ name: 'SqlBuilder' })

const props = defineProps({
  modelValue: {
    type: Object as () => SQLConfig,
    default: () => ({
      table: '',
      alias: '',
      fields: [],
      where: [],
      join: [],
      groupBy: { fields: [], having: [] },
      orderBy: [],
      limit: null,
      offset: null
    })
  },
  fields: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['update:modelValue', 'change', 'test'])

// 响应式数据
const mode = ref<'visual' | 'code'>('visual')
const sqlConfig = ref<SQLConfig>(props.modelValue || {
  table: '',
  alias: '',
  fields: [],
  where: [],
  join: [],
  groupBy: { fields: [], having: [] },
  orderBy: [],
  limit: undefined,
  offset: undefined
})
const sqlCode = ref('')
const validation = ref<{ valid: boolean; errors: string[] } | null>(null)

// 可用字段选项
const availableFieldOptions = computed(() => {
  const fields = props.fields || []
  return fields.map((f: any) => ({
    label: f.fieldLabel || f.label || f.field,
    value: sqlConfig.value.alias ? `${sqlConfig.value.alias}.${f.field}` : f.field
  }))
})

// 最终 SQL
const finalSQL = computed(() => {
  if (mode.value === 'code') {
    return sqlCode.value
  }
  return generateSelectSQL(sqlConfig.value)
})

// 切换模式
function switchMode(newMode: 'visual' | 'code') {
  if (newMode === 'code' && mode.value === 'visual') {
    sqlCode.value = generateSelectSQL(sqlConfig.value)
  }
  mode.value = newMode
}

// 生成完整 SQL
function generateFullSQL() {
  const sql = generateSelectSQL(sqlConfig.value)
  sqlCode.value = sql

  const result = validateSQLConfig(sqlConfig.value)
  validation.value = result

  if (result.valid) {
    message.success('SQL 生成成功')
  } else {
    message.warning('SQL 配置存在问题，请检查')
  }

  emit('change', sqlConfig.value)
}

// 复制 SQL
function copySQL() {
  navigator.clipboard.writeText(finalSQL.value)
  message.success('SQL 已复制到剪贴板')
}

// 格式化 SQL
function formatSQL() {
  sqlCode.value = formatSQLUtil(finalSQL.value)
}

// 测试 SQL
function testSQL() {
  emit('test', {
    sql: finalSQL.value,
    config: sqlConfig.value
  })
  message.info('SQL 测试功能触发')
}

// 清空配置
function clearConfig() {
  sqlConfig.value = {
    table: '',
    alias: '',
    fields: [],
    where: [],
    join: [],
    groupBy: { fields: [], having: [] },
    orderBy: [],
    limit: undefined,
    offset: undefined
  }
  sqlCode.value = ''
  validation.value = null
  emit('update:modelValue', sqlConfig.value)
}

// 监听配置变化
watch(sqlConfig, (newValue) => {
  emit('update:modelValue', newValue)
}, { deep: true })

// 监听外部 modelValue 变化
watch(() => props.modelValue, (newValue) => {
  if (newValue && JSON.stringify(newValue) !== JSON.stringify(sqlConfig.value)) {
    sqlConfig.value = { ...newValue }
  }
}, { deep: true })
</script>

<template>
  <div class="sql-builder">
    <Card title="SQL 可视化构建器" size="small">
      <template #extra>
        <Space :size="8">
          <Button
            size="small"
            :type="mode === 'visual' ? 'primary' : 'default'"
            @click="switchMode('visual')"
          >
            可视化
          </Button>
          <Button
            size="small"
            :type="mode === 'code' ? 'primary' : 'default'"
            @click="switchMode('code')"
          >
            代码模式
          </Button>
          <Button size="small" type="primary" @click="generateFullSQL">
            生成 SQL
          </Button>
          <Button size="small" @click="clearConfig">
            清空配置
          </Button>
        </Space>
      </template>

      <!-- 可视化模式 -->
      <div v-show="mode === 'visual'">
        <Tabs>
          <!-- 基本配置 -->
          <TabPane key="basic" tab="基本配置">
            <Form layout="horizontal" :label-col="{ span: 4 }" :wrapper-col="{ span: 20 }">
              <FormItem label="主表名">
                <Input
                  v-model:value="sqlConfig.table"
                  placeholder="请输入表名，如：t_order"
                  style="width: 300px"
                />
              </FormItem>

              <FormItem label="表别名">
                <Input
                  v-model:value="sqlConfig.alias"
                  placeholder="可选，如：o"
                  style="width: 200px"
                />
              </FormItem>

              <FormItem label="查询字段">
                <Select
                  v-model:value="sqlConfig.fields"
                  :options="availableFieldOptions"
                  placeholder="选择要查询的字段，不选则为 *"
                  mode="tags"
                  style="width: 100%"
                />
              </FormItem>

              <Row :gutter="16">
                <Col :span="12">
                  <FormItem label="LIMIT" :label-col="{ span: 8 }" :wrapper-col="{ span: 16 }">
                    <InputNumber
                      v-model:value="sqlConfig.limit"
                      placeholder="限制返回记录数"
                      :min="0"
                      style="width: 100%"
                    />
                  </FormItem>
                </Col>
                <Col :span="12">
                  <FormItem label="OFFSET" :label-col="{ span: 8 }" :wrapper-col="{ span: 16 }">
                    <InputNumber
                      v-model:value="sqlConfig.offset"
                      placeholder="偏移量"
                      :min="0"
                      style="width: 100%"
                    />
                  </FormItem>
                </Col>
              </Row>
            </Form>
          </TabPane>

          <!-- WHERE 条件 -->
          <TabPane key="where" tab="WHERE 条件">
            <WhereBuilder
              v-model="sqlConfig.where"
              :fields="availableFieldOptions"
              :show-preview="false"
            />
          </TabPane>

          <!-- JOIN 关联 -->
          <TabPane key="join" tab="JOIN 关联">
            <JoinBuilder
              v-model="sqlConfig.join"
              :show-preview="false"
            />
          </TabPane>

          <!-- GROUP BY 分组 -->
          <TabPane key="group" tab="GROUP BY 分组">
            <GroupBuilder
              v-model="sqlConfig.groupBy"
              :fields="availableFieldOptions"
              :show-preview="false"
            />
          </TabPane>

          <!-- ORDER BY 排序 -->
          <TabPane key="order" tab="ORDER BY 排序">
            <OrderBuilder
              v-model="sqlConfig.orderBy"
              :fields="availableFieldOptions"
              :show-preview="false"
            />
          </TabPane>
        </Tabs>
      </div>

      <!-- 代码模式 -->
      <div v-show="mode === 'code'">
        <Alert type="warning" show-icon style="margin-bottom: 12px">
          <template #message>
            <div style="font-size: 13px;">
              <strong>💡 提示：</strong> 代码模式中的修改<strong>不会</strong>自动同步到可视化配置
            </div>
          </template>
        </Alert>
        <a-textarea
          v-model:value="sqlCode"
          :rows="15"
          style="font-family: 'Monaco', 'Menlo', monospace; font-size: 13px"
          placeholder="在此编写 SQL 语句..."
        />
      </div>
    </Card>

    <!-- SQL 预览和操作 -->
    <Card size="small" style="margin-top: 16px">
      <template #title>
        <Space :size="8" style="width: 100%; justify-content: space-between">
          <span>生成的 SQL</span>
          <Space :size="8">
            <Button size="small" @click="copySQL">复制</Button>
            <Button size="small" @click="formatSQL">格式化</Button>
            <Button size="small" type="primary" @click="testSQL">测试运行</Button>
          </Space>
        </Space>
      </template>

      <!-- SQL 内容 -->
      <div v-if="finalSQL && finalSQL.trim()" style="border: 1px solid #d9d9d9; border-radius: 4px; overflow: hidden;">
        <pre style="background: #f5f5f5; padding: 12px; overflow-x: auto; margin: 0; font-family: 'Courier New', Consolas, monospace; font-size: 13px; line-height: 1.6; color: #333;">{{ finalSQL }}</pre>
      </div>
      <Empty
        v-else
        description="请在上方配置 SQL，然后会自动生成预览"
      >
        <template #description>
          <div style="color: #999">
            <p>💡 提示：至少需要填写表名才能生成 SQL</p>
          </div>
        </template>
      </Empty>

      <!-- 验证结果 -->
      <Alert
        v-if="validation"
        :type="validation.valid ? 'success' : 'error'"
        style="margin-top: 16px"
        show-icon
      >
        <template #message>
          <div v-if="validation.valid">
            ✅ SQL 配置验证通过
          </div>
          <div v-else>
            <div><strong>❌ SQL 配置存在问题：</strong></div>
            <ul style="margin: 8px 0; padding-left: 20px;">
              <li v-for="(error, index) in validation.errors" :key="index">
                {{ error }}
              </li>
            </ul>
          </div>
        </template>
      </Alert>
    </Card>
  </div>
</template>

<style scoped>
.sql-builder {
  width: 100%;
}
</style>

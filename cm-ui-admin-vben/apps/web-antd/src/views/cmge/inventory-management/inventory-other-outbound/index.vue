<script lang="ts" setup>
/**
 * 其他出库单列表页 - 低代码渲染页面（正式业务）
 * 从配置加载 schema，传递给 ListRenderer
 */
import { ref, computed, onMounted } from 'vue'
import { Spin, Empty, Card } from 'ant-design-vue'
import { useRouter } from 'vue-router'
import ListRenderer from '#/views/cm-lowcode/renderer/ListRenderer.vue'
import { getConfigByCode } from '#/api/cm-lowcode/config'
import { requestClient } from '#/api/request'

defineOptions({ name: 'InventoryOtherOutboundList' })

const router = useRouter()

const loading = ref(true)
const error = ref('')
const schema = ref<any>(null)

// 配置编码
const CONFIG_CODE = 'inventory-other-outbound'

// 根据schema动态创建apiHandler
const apiHandler = computed(() => {
  if (!schema.value) return undefined

  const api = schema.value.api
  return {
    // 列表接口：优先使用配置的api.list，否则走低代码动态API
    list: api?.list
      ? async (params: any) => {
          const res = await requestClient.get(api.list, { params })
          return { list: res?.list || [], total: res?.total || 0 }
        }
      : async (params: any) => {
          const res = await requestClient.post(`/lowcode-engine/${CONFIG_CODE}/page`, params)
          return { list: res?.list || [], total: res?.total || 0 }
        },
    // 删除接口
    delete: api?.delete
      ? async (id: string) => { await requestClient.delete(`${api.delete}?id=${id}`) }
      : async (id: string) => { await requestClient.delete(`/lowcode-engine/${CONFIG_CODE}/delete/${id}`) },
    // 导出接口
    export: api?.export ? async (params: any) => {
      await requestClient.get(api.export, { params, responseType: 'blob' })
    } : undefined,
  }
})

// 加载配置
async function loadConfig() {
  loading.value = true
  error.value = ''

  try {
    const res = await getConfigByCode(CONFIG_CODE)
    if (res && res.schemaJson) {
      schema.value = JSON.parse(res.schemaJson)
    } else {
      error.value = '配置不存在或已被禁用'
    }
  } catch (e) {
    console.error('加载配置失败:', e)
    error.value = '加载配置失败，请检查网络连接'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadConfig()
})

// 在应用内新页签打开单据
function openDoc(id?: string, mode?: string) {
  const query: Record<string, string> = {}
  if (id) query.id = id
  if (mode) query.mode = mode
  router.push({ path: '/cmge/inventory-management/inventory-other-outbound-form', query })
}

// 处理工具栏按钮点击
function handleAction(action: any, row?: any) {
  switch (action.type) {
    case 'create':
      openDoc()
      break
    case 'view':
      if (row?.id) openDoc(row.id, 'view')
      break
    case 'edit':
      if (row?.id) openDoc(row.id)
      break
    default:
      console.log('未处理的操作类型:', action.type)
  }
}

// 双击行打开单据
function handleRowDblclick(row: any) {
  if (row?.id) openDoc(row.id, 'view')
}
</script>

<template>
  <div class="inventory-other-outbound-list-page">
    <Spin :spinning="loading" tip="加载配置中...">
      <template v-if="error">
        <Card>
          <Empty :description="error" />
        </Card>
      </template>
      <template v-else-if="schema">
        <ListRenderer :schema="schema" :api-handler="apiHandler" :bill-runtime-config-code="CONFIG_CODE" @action="handleAction" @row-dblclick="handleRowDblclick" />
      </template>
      <template v-else-if="!loading">
        <Card>
          <Empty description="暂无配置" />
        </Card>
      </template>
    </Spin>
  </div>
</template>

<style scoped>
.inventory-other-outbound-list-page {
  padding: 16px;
}
</style>

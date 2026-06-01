<script lang="ts" setup>
/**
 * 关系测试订单列表页 - 低代码渲染页面
 */
import { ref, computed, onMounted } from 'vue'
import { Spin, Empty, Card, message } from 'ant-design-vue'
import { useRouter } from 'vue-router'
import ListRenderer from '#/views/cm-lowcode/renderer/ListRenderer.vue'
import { getConfigByCode } from '#/api/cm-lowcode/config'
import { requestClient } from '#/api/request'

defineOptions({ name: 'RelationTestOrderList' })

const router = useRouter()

const loading = ref(true)
const error = ref('')
const schema = ref<any>(null)

const CONFIG_CODE = 'relation-test-order'

const apiHandler = computed(() => {
  if (!schema.value) return undefined

  const api = schema.value.api
  return {
    list: api?.list
      ? async (params: any) => {
          const res = await requestClient.get(api.list, { params })
          return { list: res?.list || [], total: res?.total || 0 }
        }
      : async (params: any) => {
          const res = await requestClient.post(`/lowcode-engine/${CONFIG_CODE}/page`, params)
          return { list: res?.list || [], total: res?.total || 0 }
        },
    delete: api?.delete
      ? async (id: string) => { await requestClient.delete(`${api.delete}?id=${id}`) }
      : async (id: string) => { await requestClient.delete(`/lowcode-engine/${CONFIG_CODE}/delete/${id}`) },
    export: api?.export ? async (params: any) => {
      await requestClient.get(api.export, { params, responseType: 'blob' })
    } : undefined,
  }
})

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

function openDoc(id?: string, mode?: string) {
  const query: Record<string, string> = {}
  if (id) query.id = id
  if (mode) query.mode = mode
  router.push({ path: '/cmge/relation-test/relation-test-order-form', query })
}

async function handlePushInbound(row: any) {
  if (!row?.id) return
  router.push({ path: `/cmge/relation-test/relation-test-order-push/${row.id}` })
}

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
    case 'push':
      if (row?.id) handlePushInbound(row)
      break
    default:
      console.log('未处理的操作类型:', action.type)
  }
}

function handleRowDblclick(row: any) {
  if (row?.id) openDoc(row.id, 'view')
}
</script>

<template>
  <div class="relation-test-order-list-page">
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
.relation-test-order-list-page {
  padding: 16px;
}
</style>

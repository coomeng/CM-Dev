<script lang="ts" setup>
/**
 * 采购入库单表单页 - 低代码渲染页面
 * 从配置加载 schema，传递给 MasterDetailRenderer
 */
import { ref, onMounted } from 'vue'
import { Spin, Empty, Card, message } from 'ant-design-vue'
import MasterDetailRenderer from '#/views/cm-lowcode/renderer/MasterDetailRenderer.vue'
import { getConfigByCode } from '#/api/cm-lowcode/config'
import { saveMasterDetailData, getMasterDetailData } from '#/api/cm-lowcode/data'
import { useRoute, useRouter } from 'vue-router'

defineOptions({ name: 'PurchaseInboundForm' })

const route = useRoute()
const router = useRouter()
const loading = ref(true)
const error = ref('')
const schema = ref<any>(null)
const recordId = ref<string | undefined>(undefined)
const routeMode = ref<string | undefined>(undefined)

const CONFIG_CODE = 'purchase-inbound'

const apiHandler = {
  get: async (id: string) => {
    const res = await getMasterDetailData(CONFIG_CODE, id)
    return res
  },
  save: async (data: any) => {
    const res = await saveMasterDetailData({
      id: recordId.value,
      configCode: CONFIG_CODE,
      master: data.master,
      details: data.details
    })
    if (res?.id && !recordId.value) {
      router.replace({ query: { id: res.id } })
      recordId.value = res.id
    }
    return res
  }
}

function handleSave(result: any) {
  message.success('保存成功')
}

async function loadConfig() {
  loading.value = true
  error.value = ''

  try {
    const res = await getConfigByCode(CONFIG_CODE)
    if (res && res.schemaJson) {
      schema.value = JSON.parse(res.schemaJson)
    } else {
      error.value = '配置不存在，请先在低代码平台创建配置'
    }
  } catch (e) {
    console.error('加载配置失败:', e)
    error.value = '加载配置失败，请检查网络连接'
  } finally {
    loading.value = false
  }
}

function getIdFromRoute() {
  recordId.value = route.query.id as string || undefined
  routeMode.value = route.query.mode as string || undefined
}

onMounted(() => {
  getIdFromRoute()
  loadConfig()
})
</script>

<template>
  <div class="purchase-inbound-form-page">
    <Spin :spinning="loading" tip="加载配置中...">
      <template v-if="error">
        <Card>
          <Empty :description="error" />
        </Card>
      </template>
      <template v-else-if="schema">
        <MasterDetailRenderer
          :schema="schema"
          :id="recordId"
          :mode="routeMode"
          :bill-runtime-config-code="CONFIG_CODE"
          :api-handler="apiHandler"
          @save="handleSave"
        />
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
.purchase-inbound-form-page {
  padding: 16px;
}
</style>

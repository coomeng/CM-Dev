<script lang="ts" setup>
/**
 * 样衣入库单 - 低代码渲染页面
 * 从配置加载 schema，传递给 MasterDetailRenderer
 */
import { ref, onMounted } from 'vue'
import { Spin, Empty, Card, message } from 'ant-design-vue'
import MasterDetailRenderer from '#/views/cm-lowcode/renderer/MasterDetailRenderer.vue'
import { getConfigByCode } from '#/api/cm-lowcode/config'
import { saveMasterDetailData, getMasterDetailData } from '#/api/cm-lowcode/data'
import { useRoute, useRouter } from 'vue-router'

defineOptions({ name: 'SampleWarehousingForm' })

const route = useRoute()
const router = useRouter()
const loading = ref(true)
const error = ref('')
const schema = ref<any>(null)
const recordId = ref<string | undefined>(undefined)
const routeMode = ref<string | undefined>(undefined)

// 配置编码
const CONFIG_CODE = 'sample-warehousing'

// API处理器 - 使用通用的低代码数据接口
const apiHandler = {
  // 获取数据
  get: async (id: string) => {
    console.log('[DEBUG] 调用get接口, id:', id)
    const res = await getMasterDetailData(CONFIG_CODE, id)
    console.log('[DEBUG] get接口返回:', res)
    return res
  },
  // 保存数据
  save: async (data: any) => {
    console.log('[DEBUG] 调用save接口, 数据:', data)
    const res = await saveMasterDetailData({
      id: recordId.value,
      configCode: CONFIG_CODE,
      master: data.master,
      details: data.details
    })
    console.log('[DEBUG] save接口返回:', res, '当前recordId:', recordId.value)
    if (res?.id && !recordId.value) {
      // 新建成功后更新URL
      console.log('[DEBUG] 更新URL id:', res.id)
      router.replace({ query: { id: res.id } })
      recordId.value = res.id
    }
    return res
  }
}

// 保存成功回调
function handleSave(result: any) {
  message.success('保存成功')
  console.log('保存结果:', result)
}

// 加载配置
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

// 获取路由参数中的 ID
function getIdFromRoute() {
  recordId.value = route.query.id as string || undefined
  routeMode.value = route.query.mode as string || undefined
  console.log('[DEBUG] 路由id:', recordId.value, '完整query:', route.query)
}

onMounted(() => {
  getIdFromRoute()
  loadConfig()
})
</script>

<template>
  <div class="sample-warehousing-page">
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
.sample-warehousing-page {
  padding: 16px;
}
</style>

<script lang="ts" setup>
/**
 * 关系测试入库单表单页 - 低代码渲染页面
 */
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Spin, Empty, Card, message } from 'ant-design-vue'
import MasterDetailRenderer from '#/views/cm-lowcode/renderer/MasterDetailRenderer.vue'
import { getConfigByCode } from '#/api/cm-lowcode/config'
import { requestClient } from '#/api/request'

defineOptions({ name: 'RelationTestInboundForm' })

const route = useRoute()
const router = useRouter()

const loading = ref(true)
const error = ref('')
const schema = ref<any>(null)
const formData = ref<any>(null)

const CONFIG_CODE = 'relation-test-inbound'
const billId = route.query.id as string | undefined
const mode = route.query.mode as string | undefined
const isViewMode = mode === 'view'

async function loadConfig() {
  loading.value = true
  error.value = ''

  try {
    const res = await getConfigByCode(CONFIG_CODE)
    if (res && res.schemaJson) {
      schema.value = JSON.parse(res.schemaJson)
    } else {
      error.value = '配置不存在或已被禁用'
      return
    }

    if (billId) {
      const data = await requestClient.get(`/lowcode-engine/${CONFIG_CODE}/detail`, { params: { id: billId } })
      formData.value = data
    }
  } catch (e) {
    console.error('加载失败:', e)
    error.value = '加载失败，请检查网络连接'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadConfig()
})

async function handleSave(data: any) {
  try {
    loading.value = true
    if (billId) {
      await requestClient.put(`/lowcode-engine/${CONFIG_CODE}/update`, data)
      message.success('保存成功')
    } else {
      const result = await requestClient.post(`/lowcode-engine/${CONFIG_CODE}/create`, data)
      message.success('创建成功')
      router.replace({ path: '/cmge/relation-test/relation-test-inbound-form', query: { id: result, mode: 'view' } })
    }
    loadConfig()
  } catch (e: any) {
    message.error(e.message || '保存失败')
  } finally {
    loading.value = false
  }
}

function handleCancel() {
  router.push('/cmge/relation-test/relation-test-inbound')
}
</script>

<template>
  <div class="relation-test-inbound-form-page">
    <Spin :spinning="loading" tip="加载中...">
      <template v-if="error">
        <Card>
          <Empty :description="error" />
        </Card>
      </template>
      <template v-else-if="schema">
        <MasterDetailRenderer 
          :schema="schema" 
          :initial-data="formData" 
          :readonly="isViewMode"
          :bill-runtime-config-code="CONFIG_CODE"
          @save="handleSave" 
          @cancel="handleCancel" 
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
.relation-test-inbound-form-page {
  padding: 16px;
}
</style>

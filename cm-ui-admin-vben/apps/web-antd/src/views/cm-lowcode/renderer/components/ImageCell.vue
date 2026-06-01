<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { IconifyIcon } from '@vben/icons'
import { message } from 'ant-design-vue'
import { uploadFile } from '#/api/infra/file'

const props = defineProps<{
  value?: string
}>()

const emit = defineEmits<{
  (e: 'update:value', val: string): void
}>()

const localValue = ref(props.value || '')
const isUploading = ref(false)
const fileInputRef = ref<HTMLInputElement | null>(null)
const containerRef = ref<HTMLElement | null>(null)

watch(() => props.value, (val) => {
  localValue.value = val || ''
})

const imageUrl = computed(() => {
  if (!localValue.value) return ''
  const url = localValue.value.trim()
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url
  return url.startsWith('/') ? url : `/${url}`
})

// 点击触发文件选择
function triggerUpload() {
  fileInputRef.value?.click()
}

// 文件选择回调
async function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) await doUpload(file)
  input.value = ''
}

// 执行上传
async function doUpload(file: File) {
  if (!file.type.startsWith('image/')) {
    message.warning('只能上传图片文件')
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    message.warning('图片大小不能超过 5MB')
    return
  }
  isUploading.value = true
  try {
    const res = await uploadFile({ file })
    if (res) {
      const url = typeof res === 'string' ? res : (res as any).url || (res as any).path || ''
      if (url) {
        localValue.value = url
        emit('update:value', url)
      }
    }
  } catch (err) {
    console.error('图片上传失败:', err)
    message.error('图片上传失败')
  } finally {
    isUploading.value = false
  }
}

// Ctrl+V 粘贴
function handlePaste(e: ClipboardEvent) {
  const items = e.clipboardData?.items
  if (!items) return
  for (let i = 0; i < items.length; i++) {
    if (items[i]!.type.startsWith('image/')) {
      e.preventDefault()
      e.stopPropagation()
      const file = items[i]!.getAsFile()
      if (file) doUpload(file)
      return
    }
  }
}

// 删除图片
function handleDelete() {
  localValue.value = ''
  emit('update:value', '')
}

// 下载图片
function handleDownload() {
  if (!imageUrl.value) return
  const link = document.createElement('a')
  link.href = imageUrl.value
  link.download = 'image_' + Date.now() + '.png'
  link.target = '_blank'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

// 悬停预览
const showHoverPreview = ref(false)
const previewStyle = ref<Record<string, string>>({})

function onMouseEnter(e: MouseEvent) {
  if (!imageUrl.value) return
  showHoverPreview.value = true
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const winW = window.innerWidth
  const winH = window.innerHeight
  const pw = 400, ph = 400
  let left = rect.right + 8
  let top = rect.top
  if (left + pw > winW) left = rect.left - pw - 8
  if (top + ph > winH) top = winH - ph - 8
  if (top < 8) top = 8
  previewStyle.value = {
    position: 'fixed',
    left: left + 'px',
    top: top + 'px',
    width: pw + 'px',
    height: ph + 'px',
    zIndex: '9999',
  }
}

function onMouseLeave() {
  showHoverPreview.value = false
}
</script>

<template>
  <div
    ref="containerRef"
    class="image-cell"
    tabindex="0"
    @paste="handlePaste"
  >
    <!-- 有图片：缩略图 + 悬停工具 -->
    <div v-if="imageUrl" class="image-preview" @mouseenter="onMouseEnter" @mouseleave="onMouseLeave">
      <img :src="imageUrl" class="thumb" />
      <div class="hover-tools">
        <span class="tool-btn" title="删除" @click.stop="handleDelete">
          <IconifyIcon icon="lucide:trash-2" />
        </span>
        <span class="tool-btn" title="下载" @click.stop="handleDownload">
          <IconifyIcon icon="lucide:download" />
        </span>
      </div>
    </div>

    <!-- 无图片：上传触发 -->
    <div v-else class="upload-trigger" @click="triggerUpload">
      <a-spin v-if="isUploading" size="small" />
      <IconifyIcon v-else icon="lucide:image-plus" class="upload-icon" />
    </div>

    <!-- 悬停大图预览 -->
    <teleport to="body">
      <div v-if="showHoverPreview && imageUrl" class="image-hover-preview" :style="previewStyle">
        <img :src="imageUrl" />
      </div>
    </teleport>

    <input
      ref="fileInputRef"
      type="file"
      accept=".jpg,.jpeg,.png"
      style="display: none"
      @change="onFileChange"
    />
  </div>
</template>

<style scoped>
.image-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 36px;
  outline: none;
}

.image-preview {
  position: relative;
  width: 36px;
  height: 36px;
  border-radius: 4px;
  overflow: hidden;
  cursor: pointer;
}

.thumb {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.hover-tools {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  background: rgba(0, 0, 0, 0.5);
  opacity: 0;
  transition: opacity 0.2s;
}

.image-preview:hover .hover-tools {
  opacity: 1;
}

.tool-btn {
  color: #fff;
  font-size: 14px;
  cursor: pointer;
  padding: 2px;
  border-radius: 2px;
}

.tool-btn:hover {
  background: rgba(255, 255, 255, 0.2);
}

.upload-trigger {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: 1px dashed #d9d9d9;
  border-radius: 4px;
  cursor: pointer;
  transition: border-color 0.2s;
}

.upload-trigger:hover {
  border-color: #1890ff;
}

.upload-icon {
  font-size: 18px;
  color: #999;
}

.upload-trigger:hover .upload-icon {
  color: #1890ff;
}

.image-hover-preview {
  background: #fff;
  border-radius: 6px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

.image-hover-preview img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
</style>

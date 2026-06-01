/**
 * 低代码平台字典工具
 * 提供字典数据缓存和查找功能
 */
import { getSimpleDictDataList } from '#/api/system/dict/data/index'

interface DictItem {
  label: string
  value: string
  colorType?: string
  cssClass?: string
}

/** 字典缓存：dictType -> DictItem[] */
const dictCache = new Map<string, DictItem[]>()
let allDictLoaded = false
let loadingPromise: Promise<void> | null = null

/**
 * 加载全部字典数据（首次调用时加载，后续走缓存）
 */
async function ensureDictLoaded(): Promise<void> {
  if (allDictLoaded) return
  if (loadingPromise) return loadingPromise

  loadingPromise = (async () => {
    try {
      const list = await getSimpleDictDataList()
      dictCache.clear()
      for (const item of list) {
        if (!dictCache.has(item.dictType)) {
          dictCache.set(item.dictType, [])
        }
        dictCache.get(item.dictType)!.push({
          label: item.label,
          value: String(item.value),
          colorType: item.colorType,
          cssClass: item.cssClass,
        })
      }
      allDictLoaded = true
    } catch (e) {
      console.warn('[dictUtil] 加载字典失败:', e)
    } finally {
      loadingPromise = null
    }
  })()

  return loadingPromise
}

/**
 * 获取字典选项列表
 */
export async function getDictOptions(dictType: string): Promise<DictItem[]> {
  await ensureDictLoaded()
  return dictCache.get(dictType) || []
}

/**
 * 根据字典值获取标签（同步版本，需先确保已加载）
 */
export function getDictLabelSync(dictType: string, value: any): string {
  const items = dictCache.get(dictType)
  if (!items) return String(value ?? '')
  const strValue = String(value)
  const item = items.find(i => i.value === strValue)
  return item ? item.label : String(value ?? '')
}

/**
 * 根据字典值获取标签（异步版本）
 */
export async function getDictLabel(dictType: string, value: any): Promise<string> {
  await ensureDictLoaded()
  return getDictLabelSync(dictType, value)
}

/**
 * 根据字典值获取颜色类型
 */
export function getDictColorType(dictType: string, value: any): string {
  const items = dictCache.get(dictType)
  if (!items) return ''
  const strValue = String(value)
  const item = items.find(i => i.value === strValue)
  return item?.colorType || ''
}

/**
 * 预加载字典（在组件挂载时调用）
 */
export async function preloadDict(): Promise<void> {
  await ensureDictLoaded()
}

/**
 * 清除字典缓存（字典数据变化时调用）
 */
export function clearDictCache(): void {
  dictCache.clear()
  allDictLoaded = false
}

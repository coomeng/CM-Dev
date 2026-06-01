import { pinyin } from 'pinyin-pro'

/**
 * 拼音搜索过滤函数，支持：精确搜索、模糊搜索、全拼搜索、首字母搜索
 * 用于 a-select 的 filterOption 属性
 */
export function pinyinFilterOption(input: string, option: any): boolean {
  const label = option.label || option.children || ''
  if (!input || !label) return true

  const inputLower = input.toLowerCase()
  const labelLower = String(label).toLowerCase()

  // 1. 精确/模糊匹配（中文或英文关键字）
  if (labelLower.includes(inputLower)) return true

  // 2. 全拼匹配
  const fullPinyin = pinyin(label, { toneType: 'none', type: 'array' }).join('')
  if (fullPinyin.includes(inputLower)) return true

  // 3. 首字母匹配
  const initials = pinyin(label, { pattern: 'first', toneType: 'none', type: 'array' }).join('')
  if (initials.includes(inputLower)) return true

  return false
}

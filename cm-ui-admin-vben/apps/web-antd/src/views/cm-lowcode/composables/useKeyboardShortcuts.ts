import { onMounted, onUnmounted } from 'vue'

/**
 * 键盘快捷键 composable
 * @param options.onSave - Ctrl+S / Cmd+S 保存回调
 * @param options.onEscape - Esc 关闭回调（可选）
 */
export function useKeyboardShortcuts(options: {
  onSave?: () => void
  onEscape?: () => void
} = {}) {
  const { onSave, onEscape } = options

  function handleKeyDown(e: KeyboardEvent) {
    // Ctrl+S / Cmd+S 保存
    if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
      e.preventDefault()
      onSave?.()
      return
    }

    // Esc 关闭（可选）
    if (e.key === 'Escape' && onEscape) {
      e.preventDefault()
      onEscape()
      return
    }
  }

  onMounted(() => {
    window.addEventListener('keydown', handleKeyDown)
  })

  onUnmounted(() => {
    window.removeEventListener('keydown', handleKeyDown)
  })
}

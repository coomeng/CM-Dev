import { onBeforeUnmount, onMounted, ref } from 'vue';
import { onBeforeRouteLeave } from 'vue-router';

export interface UnsavedChangesOptions {
  /** 警告消息 */
  warningMessage?: string;
  /** Ctrl+S 保存回调 */
  onSave?: () => void | Promise<void>;
  /** 是否启用 Ctrl+S 快捷键，默认 true */
  enableCtrlS?: boolean;
}

/**
 * 全局未保存修改警告 + Ctrl+S 快捷键保存 Hook
 *
 * 使用方式：
 * ```ts
 * const { setHasUnsavedChanges, hasUnsavedChanges } = useUnsavedChangesWarning({
 *   onSave: () => handleSaveRow(currentRow),
 * });
 *
 * // 当有未保存的修改时调用
 * setHasUnsavedChanges(true);
 *
 * // 保存后调用
 * setHasUnsavedChanges(false);
 * ```
 */
export function useUnsavedChangesWarning(options: UnsavedChangesOptions = {}) {
  const {
    warningMessage = '您有未保存的修改，确定要离开吗？',
    onSave,
    enableCtrlS = true,
  } = options;

  const hasUnsavedChanges = ref(false);

  function setHasUnsavedChanges(value: boolean) {
    hasUnsavedChanges.value = value;
  }

  // 处理浏览器刷新/关闭
  function handleBeforeUnload(event: BeforeUnloadEvent) {
    if (hasUnsavedChanges.value) {
      event.preventDefault();
      event.returnValue = warningMessage;
      return warningMessage;
    }
  }

  // 处理 Ctrl+S 快捷键
  function handleKeyDown(event: KeyboardEvent) {
    if ((event.ctrlKey || event.metaKey) && event.key === 's') {
      event.preventDefault();
      if (hasUnsavedChanges.value && onSave) {
        onSave();
      }
    }
  }

  onMounted(() => {
    window.addEventListener('beforeunload', handleBeforeUnload);
    if (enableCtrlS) {
      window.addEventListener('keydown', handleKeyDown);
    }
  });

  onBeforeUnmount(() => {
    window.removeEventListener('beforeunload', handleBeforeUnload);
    if (enableCtrlS) {
      window.removeEventListener('keydown', handleKeyDown);
    }
  });

  // 处理路由跳转
  onBeforeRouteLeave((_to, _from, next) => {
    if (hasUnsavedChanges.value) {
      const confirmed = window.confirm(warningMessage);
      if (confirmed) {
        hasUnsavedChanges.value = false;
        next();
      } else {
        next(false);
      }
    } else {
      next();
    }
  });

  return {
    hasUnsavedChanges,
    setHasUnsavedChanges,
  };
}

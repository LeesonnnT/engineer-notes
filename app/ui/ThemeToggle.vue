<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import AppIcon from './AppIcon.vue'

defineProps<{ compact?: boolean, tipSide?: 'top' | 'bottom' | 'left' | 'right' }>()

/** 图标由 html 上的 dark 类控制，服务端不知道用户选了什么也不会显示错。 */
const isDark = ref<boolean | null>(null)
let observer: MutationObserver | undefined

function sync() {
  isDark.value = document.documentElement.classList.contains('dark')
}
function toggle() {
  const dark = document.documentElement.classList.toggle('dark')
  isDark.value = dark
  try {
    localStorage.setItem('theme', dark ? 'dark' : 'light')
  }
  catch { /* 浏览器禁用了存储，这次有效就行 */ }
}

onMounted(() => {
  sync()
  observer = new MutationObserver(sync)
  observer.observe(document.documentElement, { attributeFilter: ['class'] })
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <button
    type="button"
    :aria-label="isDark === null ? '切换深浅色' : isDark ? '切换到浅色模式' : '切换到深色模式'"
    :data-tip="isDark === null ? '切换深浅色' : isDark ? '浅色模式' : '深色模式'"
    :data-tip-side="tipSide ?? 'bottom'"
    class="group grid shrink-0 place-items-center transition-[background-color,color,transform] duration-100 hover:bg-hover hover:text-ink active:scale-95"
    :class="compact ? 'size-9 rounded-[.625rem]' : 'size-11 rounded-full'"
    @click="toggle"
  >
    <AppIcon name="moon" class="size-[1.1875rem] transition-transform duration-300 ease-[var(--ease-spring)] group-hover:-rotate-12 dark:hidden" />
    <AppIcon name="sun" class="hidden size-[1.1875rem] transition-transform duration-300 ease-[var(--ease-spring)] group-hover:rotate-45 dark:block" />
  </button>
</template>

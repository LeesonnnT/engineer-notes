<script setup lang="ts">
/** 图标由 html 上的 dark 类控制，服务端不知道用户选了什么也不会显示错。 */
function toggle() {
  const dark = document.documentElement.classList.toggle('dark')
  try {
    localStorage.setItem('theme', dark ? 'dark' : 'light')
  }
  catch { /* 浏览器禁用了存储，这次有效就行 */ }
}
</script>

<template>
  <button type="button" aria-label="切换深浅色" title="切换深浅色" class="grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-hover" @click="toggle">
    <svg class="size-[1.125rem] dark:hidden" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M15.5 10.8A6.8 6.8 0 0 1 7.2 2.5a6.8 6.8 0 1 0 8.3 8.3Z" /></svg>
    <svg class="hidden size-[1.125rem] dark:block" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="9" r="3.2" /><path d="M9 1.5v1.6M9 14.9v1.6M1.5 9h1.6M14.9 9h1.6M3.7 3.7l1.1 1.1M13.2 13.2l1.1 1.1M3.7 14.3l1.1-1.1M13.2 4.8l1.1-1.1" /></svg>
  </button>
</template>

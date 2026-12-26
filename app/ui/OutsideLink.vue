<script setup lang="ts">
import { computed } from 'vue'

/** 会离开这个网站的链接：在新标签页打开，后面带一个小箭头，点之前就看得出来。 */
const props = defineProps<{ href: string }>()
const site = computed(() => /^https?:\/\/(?:www\.)?([^/?#]+)/i.exec(props.href)?.[1] ?? '')
</script>

<template>
  <a :href="href" target="_blank" rel="noopener" :title="`在新标签页打开 ${site}`"><slot /></a>
</template>

<style scoped>
/* 没有文字、只有内边距，所以箭头总跟着最后一个字，不会自己掉到下一行，也不带下划线。 */
a::after {
  content: '';
  padding-right: .85em;
  background: currentColor;
  opacity: .62;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10' fill='none' stroke='%23000' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M2 8l6-6M3.5 2H8v4.5'/%3E%3C/svg%3E") no-repeat right center / .62em;
}
</style>

<script setup lang="ts">
import { computed } from 'vue'
import { ICONS } from './icons.ts'
import type { IconName, IconNode } from './icons.ts'

/** 全局统一图标组件（官方 Lucide Icons 原稿，24×24 光学网格，1.5px 克制细墨线）。 */
const props = defineProps<{
  name: IconName
  label?: string
  solid?: boolean
}>()

const nodes = computed<readonly IconNode[]>(() => ICONS[props.name])
const filled = computed(() => Boolean(props.solid) || props.name === 'bookmark-fill')
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    :fill="filled ? 'currentColor' : 'none'"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    class="app-icon"
    :aria-hidden="label ? undefined : 'true'"
    :aria-label="label"
    :role="label ? 'img' : undefined"
  >
    <component
      :is="node[0]"
      v-for="(node, i) in nodes"
      :key="i"
      v-bind="node[1]"
    />
  </svg>
</template>

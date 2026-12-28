<script setup lang="ts">
import { computed } from 'vue'

/** 把文字里命中搜索词的部分标出来。 */
const props = defineProps<{ text: string, query?: string }>()

const parts = computed(() => {
  const raw = props.query?.trim()
  if (!raw || !props.text) return [{ text: props.text, hit: false }]
  const tokens = [...new Set(raw.split(/\s+/).filter(Boolean))].sort((a, b) => b.length - a.length)
  if (!tokens.length) return [{ text: props.text, hit: false }]
  const pattern = new RegExp(`(${tokens.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi')
  return props.text.split(pattern).map((part, i) => ({ text: part, hit: i % 2 === 1 })).filter(p => p.text)
})
</script>

<template>
  <template v-for="(part, i) in parts" :key="i">
    <mark v-if="part.hit" class="hit">{{ part.text }}</mark>
    <template v-else>{{ part.text }}</template>
  </template>
</template>

<style scoped>
.hit {
  padding-inline: .0625rem;
  border-radius: .25rem;
  background: color-mix(in srgb, var(--accent, var(--focus)) 22%, transparent);
  color: inherit;
}
</style>

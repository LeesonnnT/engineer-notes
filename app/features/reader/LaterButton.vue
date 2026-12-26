<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { LaterPort } from '../../core/ports.ts'

/** 现在没空细看的，先记下来。再点一次就去掉。from 是在哪篇里看到的，hash 是要看的那一节。 */
const props = defineProps<{ later: LaterPort, slug: string, from: string | null, hash?: string }>()

// 记录在浏览器里，生成网页时还没有。
const mounted = ref(false)
onMounted(() => { mounted.value = true })
const added = computed(() => mounted.value && props.later.list().some(i => i.slug === props.slug))

function toggle() {
  if (added.value) props.later.finish(props.slug)
  else props.later.add(props.slug, props.from, props.hash)
}
</script>

<template>
  <button type="button" class="inline-flex items-center gap-1.5 transition-colors hover:text-ink aria-pressed:text-ink" :aria-pressed="added" :title="added ? '已经记下，在「接着看」里。再点一次去掉' : '记到「接着看」里，以后再看'" @click="toggle">
    <svg class="mark size-4" :class="{ added }" viewBox="0 0 16 16" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M4 2.5h8v11l-4-3-4 3z" /></svg>稍后再看
  </button>
</template>

<style scoped>
.mark { fill: transparent; stroke: currentColor; transition: fill .2s, stroke .2s, transform .35s var(--ease-spring); }
.mark.added { fill: var(--accent); stroke: var(--accent); transform: translateY(1px); }
</style>

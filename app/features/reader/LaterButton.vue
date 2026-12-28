<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { LaterPort } from '../../core/ports.ts'
import AppIcon from '../../ui/AppIcon.vue'

/** 现在没空细看的，先记下来。再点一次就去掉。from 是在哪篇里看到的，hash 是要看的那一节。 */
const props = defineProps<{ later: LaterPort, slug: string, from: string | null, hash?: string }>()

// 记录在浏览器里，生成网页时还没有。
const mounted = ref(false)
onMounted(() => { mounted.value = true })
const added = computed(() => mounted.value && props.later.list().some(i => i.slug === props.slug))

function toggle() {
  if (added.value) props.later.remove(props.slug)
  else props.later.add(props.slug, props.from, props.hash)
}
</script>

<template>
  <button type="button" class="inline-flex items-center gap-1.5 transition-[color,transform] duration-100 hover:text-ink active:scale-[.97] aria-pressed:font-medium aria-pressed:text-ink" :aria-pressed="added" @click="toggle">
    <AppIcon :name="added ? 'bookmark-fill' : 'bookmark'" class="mark size-[1.0625rem] shrink-0" :class="{ added }" />{{ added ? '已在稍后再看' : '稍后再看' }}
  </button>
</template>

<style scoped>
.mark { transition: color .2s, transform .35s var(--ease-spring); }
.mark.added { color: var(--accent); transform: translateY(1px); }
</style>

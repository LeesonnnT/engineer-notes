<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { LaterPort } from '../../core/ports.ts'

/** 读到文末就能划掉，不用再回到「接着看」。没记过「稍后再看」的，这里什么都没有。 */
const props = defineProps<{ later: LaterPort, slug: string }>()

// 记录在浏览器里，生成网页时还没有。
const mounted = ref(false)
onMounted(() => { mounted.value = true })
const waiting = computed(() => mounted.value && props.later.list().some(i => i.slug === props.slug))
const finished = ref(false)

function toggle() {
  finished.value = waiting.value
  if (waiting.value) props.later.finish(props.slug)
  else props.later.restore(props.slug)
}
</script>

<template>
  <p v-if="waiting || finished" class="mt-12 flex items-center justify-between gap-4 rounded-xl border border-line/70 bg-well py-2 pr-2 pl-4">
    <span aria-live="polite">{{ waiting ? '这篇在「稍后再看」里' : '已经划掉' }}</span>
    <button type="button" class="h-9 shrink-0 rounded-full px-4 transition-[background-color,color,opacity,transform] duration-100 active:scale-[.97] max-wide:h-11" :class="waiting ? 'bg-ink text-on-ink hover:opacity-90' : 'text-mute hover:bg-hover hover:text-ink'" @click="toggle">{{ waiting ? '看完了' : '放回去' }}</button>
  </p>
</template>

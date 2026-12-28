<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue'
import type { Section } from '../../core/ports.ts'

const props = defineProps<{ sections: Section[], current: string }>()
defineEmits<{ go: [id: string] }>()

const root = ref<HTMLElement>()
/** 左边的细线是整篇，亮的一截是正在读的小节。 */
const mark = ref({ top: 0, height: 0 })

/** 亮的一截滑到正在读的小节旁边，它不在可见范围里时列表也跟着滚。 */
async function follow() {
  await nextTick()
  const link = root.value?.querySelector<HTMLElement>('[aria-current]')
  const box = root.value?.closest<HTMLElement>('[data-scrolls]')
  if (!link || !box || !link.offsetHeight) {
    if (!props.current) mark.value = { ...mark.value, height: 0 }
    return
  }
  mark.value = { top: link.offsetTop, height: link.offsetHeight }
  const [view, at] = [box.getBoundingClientRect(), link.getBoundingClientRect()]
  if ((box.scrollTop > 0 && at.top < view.top + 36) || at.bottom > view.bottom - 44) {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    box.scrollTo({ top: Math.max(0, box.scrollTop + at.top - view.top - view.height / 3), behavior: still ? 'auto' : 'smooth' })
  }
}
onMounted(follow)
watch(() => props.current, follow)
defineExpose({ follow })
</script>

<template>
  <nav ref="root" class="relative" aria-label="本篇小节">
    <span class="track" aria-hidden="true" />
    <span class="mark" aria-hidden="true" :style="{ height: `${mark.height}px`, transform: `translateY(${mark.top}px)` }" />
    <a
      v-for="section in sections"
      :key="section.id"
      :href="`#${section.id}`"
      :aria-current="section.id === current ? 'location' : undefined"
      class="block py-1.5 pr-2 text-[.875rem] leading-[1.45] text-mute transition-colors hover:text-ink aria-[current]:text-ink max-wide:py-2.5"
      :class="section.isSub ? 'pl-8' : 'pl-4'"
      @click.exact.prevent="$emit('go', section.id)"
    >{{ section.title }}</a>
  </nav>
</template>

<style scoped>
.track, .mark { position: absolute; left: 0; width: 2px; border-radius: 1px; }
.track { inset-block: 0; background: var(--line); }
.mark { top: 0; background: var(--accent); will-change: transform, height; transition: transform .16s var(--ease-snappy), height .16s var(--ease-snappy); }
</style>

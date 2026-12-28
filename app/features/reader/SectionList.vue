<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Section } from '../../core/ports.ts'

const props = defineProps<{ sections: Section[], current: string }>()
defineEmits<{ go: [id: string] }>()

const root = ref<HTMLElement>()
/** 左边的细线是整篇，亮的一截是正在读的小节。 */
const mark = ref({ top: 0, height: 0 })

/** 亮的一截滑到正在读的小节旁边，它不在可见范围里时列表也跟着滚。 */
async function follow(scroll = true) {
  await nextTick()
  const link = root.value?.querySelector<HTMLElement>('[aria-current]')
  const box = root.value?.closest<HTMLElement>('[data-scrolls]')
  if (!link || !box || !link.offsetHeight) {
    if (!props.current) mark.value = { ...mark.value, height: 0 }
    return
  }
  mark.value = { top: link.offsetTop, height: link.offsetHeight }
  if (!scroll) return
  const [view, at] = [box.getBoundingClientRect(), link.getBoundingClientRect()]
  if ((box.scrollTop > 0 && at.top < view.top + 36) || at.bottom > view.bottom - 44) {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    box.scrollTo({ top: Math.max(0, box.scrollTop + at.top - view.top - view.height / 3), behavior: still ? 'auto' : 'smooth' })
  }
}

let resize: ResizeObserver | undefined
onMounted(() => {
  void follow()
  if (root.value && typeof ResizeObserver !== 'undefined') {
    resize = new ResizeObserver(() => void follow(false))
    resize.observe(root.value)
  }
})
onBeforeUnmount(() => resize?.disconnect())
watch(() => props.current, () => void follow())
defineExpose({ follow })
</script>

<template>
  <nav ref="root" class="relative" aria-label="本篇小节">
    <span class="track" aria-hidden="true" />
    <span class="mark" aria-hidden="true" :style="{ height: `${mark.height}px`, transform: `translateY(${mark.top}px)` }" />
    <a
      v-for="(section, i) in sections"
      :key="section.id"
      :href="`#${section.id}`"
      :aria-current="section.id === current ? 'location' : undefined"
      class="block pr-2 transition-colors hover:text-ink aria-[current]:text-ink"
      :class="section.isSub
        ? 'py-1 pl-6 text-[.78125rem] leading-[1.4] font-normal text-mute/85 aria-[current]:font-medium max-wide:py-2 max-wide:text-[.875rem]'
        : [
          'pl-3.5 text-[.8125rem] leading-[1.45] font-medium text-ink/75 max-wide:py-2 max-wide:text-[.9375rem]',
          i > 0 ? 'pt-2 pb-1' : 'py-1',
        ]"
      @click.exact.prevent="$emit('go', section.id)"
    >{{ section.title }}</a>
  </nav>
</template>

<style scoped>
.track, .mark { position: absolute; left: 0; border-radius: 9999px; }
.track { inset-block: .125rem; width: 1.5px; background: var(--line); }
.mark { top: 0; width: 2px; background: var(--accent); will-change: transform, height; transition: transform .16s var(--ease-snappy), height .16s var(--ease-snappy); }
</style>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { DomainNode } from '../../core/types.ts'

/** 手机上代替立体图右侧的标签：一行可以左右滑动的领域按钮。 */
const props = defineProps<{ domains: DomainNode[], selected: string }>()
defineEmits<{ select: [id: string] }>()

const row = ref<HTMLElement>()
const fadeLeft = ref(false)
const fadeRight = ref(false)

function updateFade() {
  const el = row.value
  if (!el) return
  fadeLeft.value = el.scrollLeft > 4
  fadeRight.value = el.scrollLeft + el.clientWidth < el.scrollWidth - 4
}

// 点立体图选中领域时，对应的按钮可能在屏幕外，把它滑到中间。
watch(() => props.selected, async () => {
  await nextTick()
  const chip = row.value?.querySelector<HTMLElement>('[aria-pressed="true"]')
  if (chip) row.value!.scrollTo({ left: chip.offsetLeft - (row.value!.clientWidth - chip.offsetWidth) / 2, behavior: 'smooth' })
  updateFade()
})

let resize: ResizeObserver | undefined
onMounted(() => {
  updateFade()
  if (row.value && typeof ResizeObserver !== 'undefined') {
    resize = new ResizeObserver(updateFade)
    resize.observe(row.value)
  }
})
onBeforeUnmount(() => resize?.disconnect())
</script>

<template>
  <div
    ref="row"
    class="chips relative flex gap-1.5 overflow-x-auto [scrollbar-width:none]"
    :class="{ 'fade-left': fadeLeft, 'fade-right': fadeRight }"
    role="group"
    aria-label="领域"
    @scroll.passive="updateFade"
  >
    <button
      v-for="domain in domains"
      :key="domain.id"
      type="button"
      :aria-pressed="domain.id === selected"
      class="flex h-11 shrink-0 items-center gap-2 rounded-full border border-line/70 bg-panel px-4 whitespace-nowrap transition-[background-color,color,border-color,transform] duration-100 active:scale-[.97] aria-pressed:border-transparent aria-pressed:bg-ink aria-pressed:text-on-ink"
      @click="$emit('select', domain.id)"
    >
      <i class="size-2 rounded-full" :style="{ background: domain.color ?? 'currentColor' }" aria-hidden="true" />{{ domain.name }}
    </button>
  </div>
</template>

<style scoped>
.chips.fade-right { mask-image: linear-gradient(to right, #000 calc(100% - 2.25rem), transparent); }
.chips.fade-left { mask-image: linear-gradient(to right, transparent, #000 2.25rem); }
.chips.fade-left.fade-right { mask-image: linear-gradient(to right, transparent, #000 2.25rem, #000 calc(100% - 2.25rem), transparent); }
</style>

<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import type { DomainNode } from '../../core/types.ts'

/** 手机上代替立体图右侧的标签：一行可以左右滑动的领域按钮。 */
const props = defineProps<{ domains: DomainNode[], selected: string }>()
defineEmits<{ select: [id: string] }>()

const row = ref<HTMLElement>()
// 点立体图选中领域时，对应的按钮可能在屏幕外，把它滑到中间。
watch(() => props.selected, async () => {
  await nextTick()
  const chip = row.value?.querySelector<HTMLElement>('[aria-pressed="true"]')
  if (chip) row.value!.scrollTo({ left: chip.offsetLeft - (row.value!.clientWidth - chip.offsetWidth) / 2, behavior: 'smooth' })
})
</script>

<template>
  <div ref="row" class="relative flex gap-1.5 overflow-x-auto [scrollbar-width:none]" role="group" aria-label="领域">
    <button
      v-for="domain in domains"
      :key="domain.id"
      type="button"
      :aria-pressed="domain.id === selected"
      class="flex h-11 shrink-0 items-center gap-2 rounded-full bg-panel px-4 whitespace-nowrap transition-colors aria-pressed:bg-ink aria-pressed:text-on-ink"
      @click="$emit('select', domain.id)"
    >
      <i class="size-2 rounded-full" :style="{ background: domain.color ?? 'currentColor' }" />{{ domain.name }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, useId } from 'vue'
import DropPanel from './DropPanel.vue'
import type { Step } from './trail.ts'

/** 回到上一篇。连着跳了好几篇时，旁边多一个按钮，展开后可以直接退到其中一篇。 */
defineProps<{ steps: Step[] }>()
const emit = defineEmits<{ back: [count: number] }>()

const id = useId()
const root = ref<HTMLElement>()
const panel = ref<InstanceType<typeof DropPanel>>()

function pick(count: number) {
  panel.value?.hide()
  emit('back', count)
}
</script>

<template>
  <div ref="root" class="flex min-w-0 text-mute">
    <button type="button" class="flex h-9 min-w-0 items-center gap-2 rounded-full pl-3 transition-colors hover:bg-hover hover:text-ink max-wide:h-11" :class="steps.length > 1 ? 'rounded-r-md pr-2 max-wide:pr-1' : 'pr-3'" :title="`回到 ${steps[0]!.title}`" @click="$emit('back', steps[0]!.count)">
      <svg class="size-4 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.5 8h-11M7 3.5L2.5 8L7 12.5" /></svg>
      <span class="truncate"><span class="max-wide:sr-only">回到 </span>{{ steps[0]!.title }}</span>
    </button>
    <template v-if="steps.length > 1">
      <button type="button" :popovertarget="id" class="grid h-9 w-8 shrink-0 place-items-center rounded-l-md rounded-r-full pr-1 transition-colors hover:bg-hover hover:text-ink max-wide:h-11 max-wide:w-10 max-wide:justify-items-start max-wide:pl-1.5" aria-label="一路看过来的笔记" title="一路看过来的笔记">
        <svg class="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.5L8 10.5L12 6.5" /></svg>
      </button>
      <DropPanel :id="id" ref="panel" :anchor="root" side="left">
        <p class="px-2 text-[.8125rem] text-mute">退到哪一篇</p>
        <ol class="mt-1">
          <li v-for="step in steps" :key="step.count">
            <button type="button" class="w-full rounded-[.5625rem] px-2 py-2 text-[.9375rem] leading-[1.45] transition-colors hover:bg-hover max-wide:py-2.5" @click="pick(step.count)">{{ step.title }}</button>
          </li>
        </ol>
      </DropPanel>
    </template>
  </div>
</template>

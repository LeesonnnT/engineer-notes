<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { visibleItems } from '../../core/queries.ts'
import type { OutlineItem } from '../../core/types.ts'
import AppLink from '../../ui/AppLink.vue'
import PrivateMark from '../../ui/PrivateMark.vue'

export interface NoteGroup {
  id: string
  name: string
  items: OutlineItem[]
}
const props = defineProps<{ title: string, groups: NoteGroup[], current: string, opened: ReadonlySet<string>, empty: string }>()
defineEmits<{ toggle: [key: string] }>()

const sections = computed(() => props.groups.map(g => ({ ...g, items: visibleItems(g.items, props.opened) })))
/** 有能收起的分组时，每行右边都留出箭头的位置，锁形图标才能对齐。 */
const foldable = computed(() => props.groups.some(g => g.items.some(i => i.count)))

const root = ref<HTMLElement>()
/** 当前笔记不在可见范围里时，把列表滚过去；已经看得见就不动。 */
function reveal() {
  const link = root.value?.querySelector('[aria-current]')?.getBoundingClientRect()
  const box = root.value?.parentElement
  const view = box?.getBoundingClientRect()
  if (!link || !box || !view) return
  if (link.top < view.top || link.bottom > view.bottom) box.scrollTop += link.top - view.top - view.height / 3
}
onMounted(reveal)
watch(() => props.current, reveal, { flush: 'post' })
</script>

<template>
  <div ref="root">
    <h2 class="mx-3 mt-6 text-[1.375rem] font-semibold">{{ title }}</h2>
    <div v-for="section in sections" :key="section.id" class="mt-3.5">
      <p class="mx-3 mb-1 text-[.8125rem] text-mute">{{ section.name }}</p>
      <div v-for="item in section.items" :key="item.key" class="relative" :style="{ '--indent': `${0.75 + Math.min(item.depth, 4) * 0.875}rem` }">
        <AppLink v-if="item.note" :to="`/notes/${item.note.slug}`" :current="item.note.slug === current" class="row aria-[current]:bg-hover aria-[current]:font-semibold">
          <span class="min-w-0 flex-1">{{ item.name }}</span>
          <PrivateMark v-if="item.note.isPrivate" />
          <span v-if="foldable" class="w-3.5 shrink-0" />
        </AppLink>
        <button
          v-if="item.count"
          type="button"
          :class="item.note ? 'absolute inset-y-0 right-0 grid w-[2.375rem] place-items-center text-mute hover:text-ink max-wide:w-11 max-wide:pl-1.5' : 'row w-full text-left'"
          :aria-expanded="opened.has(item.key)"
          :aria-label="item.note ? `${item.name}的下级笔记` : undefined"
          @click="$emit('toggle', item.key)"
        >
          <template v-if="!item.note">
            <span class="min-w-0 flex-1">{{ item.name }}</span>
            <span class="min-w-4 shrink-0 text-center text-[.8125rem] text-mute tabular-nums">{{ item.count }}</span>
          </template>
          <svg class="size-3.5 shrink-0 text-mute transition-transform duration-200" :class="{ 'rotate-90': opened.has(item.key) }" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5.25 3.5 3.5 3.5-3.5 3.5" /></svg>
        </button>
      </div>
      <p v-if="!section.items.length" class="mx-3 py-1.5 text-mute">还没有笔记</p>
    </div>
    <p v-if="!groups.length" class="mx-3 mt-3.5 py-1.5 text-mute">{{ empty }}</p>
  </div>
</template>

<style scoped>
@reference "../../ui/styles/main.css";
.row {
  @apply flex min-h-[2.375rem] items-center gap-2 rounded-[.5625rem] py-1.5 pr-3 leading-[1.45] transition-colors hover:bg-hover max-wide:min-h-11;
  padding-left: var(--indent);
}
</style>

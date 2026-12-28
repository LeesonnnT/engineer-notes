<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { OutlineItem } from '../../core/types.ts'
import AppIcon from '../../ui/AppIcon.vue'
import NoteTree from './NoteTree.vue'
import type { TreeNode } from './NoteTree.vue'

export interface NoteGroup {
  id: string
  name: string
  items: OutlineItem[]
}
const props = defineProps<{
  title: string
  groups: NoteGroup[]
  current: string
  opened: ReadonlySet<string>
  empty: string
  query?: string
  highlighted?: string
  canLocate?: boolean
  foldAction?: 'expand' | 'collapse' | null
  foldLabel?: string
  laterSlugs?: ReadonlySet<string>
  unfinishedSlugs?: ReadonlySet<string>
}>()
defineEmits<{
  toggle: [key: string]
  locate: []
  toggleFoldAll: []
}>()

function buildTree(items: OutlineItem[]): TreeNode[] {
  const roots: TreeNode[] = []
  const stack: TreeNode[] = []
  for (const item of items) {
    const node: TreeNode = { item, children: [] }
    while (stack.length && stack.at(-1)!.item.depth >= item.depth) stack.pop()
    const parent = stack.at(-1)
    if (parent) parent.children.push(node)
    else roots.push(node)
    stack.push(node)
  }
  return roots
}

const sections = computed(() =>
  props.groups.map(g => ({
    ...g,
    total: g.items.filter(i => i.note).length,
    tree: buildTree(g.items),
  })),
)
const filledSections = computed(() => sections.value.filter(s => s.tree.length))
const emptySections = computed(() => sections.value.filter(s => !s.tree.length))

/** 有能收起的分组时，每行右边都留出箭头的位置，锁形图标才能对齐。 */
const foldable = computed(() => props.groups.some(g => g.items.some(i => i.count)))

const root = ref<HTMLElement>()
let revealTimer = 0
/** 当前笔记或键盘选中的搜索项不在可见范围里时，把列表滚过去；已经看得见就不动。 */
function reveal(selector = '[aria-current]') {
  const link = root.value?.querySelector(selector)?.getBoundingClientRect()
  const box = root.value?.parentElement
  const view = box?.getBoundingClientRect()
  if (!link || !box || !view) return
  if (link.top < view.top + 48 || link.bottom > view.bottom) box.scrollTop += link.top - view.top - view.height / 3
}
defineExpose({ reveal })

onMounted(() => reveal())
watch(() => props.current, () => {
  reveal()
  clearTimeout(revealTimer)
  // 若所在分组刚展开，等折叠过渡完成后再校准一次滚动位置。
  revealTimer = window.setTimeout(() => reveal(), 280)
}, { flush: 'post' })
watch(() => props.highlighted, (slug) => { if (slug) reveal('[data-highlighted]') }, { flush: 'post' })
onBeforeUnmount(() => clearTimeout(revealTimer))
</script>

<template>
  <div ref="root" class="list-body">
    <div class="heading sticky top-0 z-[1] flex items-center gap-1.5 px-3 pt-5 pb-2">
      <h2 class="min-w-0 flex-1 truncate text-[1.375rem] font-semibold text-ink">{{ title }}</h2>
      <div v-if="!query" class="flex shrink-0 items-center gap-0.5 text-mute">
        <button
          type="button"
          class="grid size-7 place-items-center rounded-lg transition-[opacity,background-color,color,transform] duration-150"
          :class="foldAction ? 'hover:bg-hover hover:text-ink active:scale-95' : 'cursor-default opacity-30'"
          :aria-disabled="!foldAction || undefined"
          :aria-label="foldLabel ?? '当前没有可折叠分组'"
          :data-tip="foldAction ? foldLabel : '当前没有可折叠分组'"
          data-tip-side="bottom"
          @click="foldAction && $emit('toggleFoldAll')"
        >
          <AppIcon :name="foldAction === 'collapse' ? 'collapse-all' : 'expand-all'" class="size-[1.0625rem]" />
        </button>
        <button
          type="button"
          class="grid size-7 place-items-center rounded-lg transition-[opacity,background-color,color,transform] duration-150"
          :class="canLocate ? 'hover:bg-hover hover:text-ink active:scale-95' : 'cursor-default opacity-30'"
          :aria-disabled="!canLocate || undefined"
          :aria-label="canLocate ? '定位到正在阅读的笔记' : '当前未打开笔记'"
          :data-tip="canLocate ? '定位当前笔记' : '当前未打开笔记'"
          data-tip-side="bottom"
          @click="canLocate && $emit('locate')"
        >
          <AppIcon name="locate" class="size-[1.0625rem]" />
        </button>
      </div>
    </div>

    <div v-for="section in filledSections" :key="section.id" class="mt-3">
      <p class="mx-3 mb-1 flex items-baseline justify-between gap-2 text-[.8125rem] text-mute">
        <span class="truncate">{{ section.name }}</span>
        <span v-if="section.total" class="shrink-0 opacity-70 tabular-nums">{{ section.total }}</span>
      </p>
      <NoteTree
        :nodes="section.tree"
        :current="current"
        :opened="opened"
        :foldable="foldable"
        :query="query"
        :highlighted="highlighted"
        :later-slugs="laterSlugs"
        :unfinished-slugs="unfinishedSlugs"
        @toggle="$emit('toggle', $event)"
      />
    </div>

    <p v-if="!filledSections.length && !groups.length" class="mx-3 mt-3.5 py-1.5 text-mute">{{ empty }}</p>
    <p v-else-if="!filledSections.length && emptySections.length" class="mx-3 mt-3.5 py-1.5 text-mute">这个领域还没有笔记</p>
    <p v-else-if="emptySections.length && !query" class="mx-3 mt-5 border-t border-line/60 pt-3 text-[.75rem] leading-relaxed text-mute/80">
      待补充目录：{{ emptySections.map(s => s.name).join('、') }}
    </p>
  </div>
</template>

<style scoped>
.list-body {
  /* 非当前项默认柔和一点，让正文成为主焦点；鼠标移入或聚焦中栏时恢复清晰。 */
  color: color-mix(in srgb, var(--ink) 78%, var(--mute));
  transition: color .16s ease-out;
}
.list-body:hover, .list-body:focus-within {
  color: var(--ink);
}
.heading {
  background: var(--list-bg, var(--panel));
}
.heading::after {
  content: '';
  position: absolute;
  inset: 100% 0 auto;
  height: .625rem;
  background: linear-gradient(var(--list-bg, var(--panel)), transparent);
  pointer-events: none;
}
</style>

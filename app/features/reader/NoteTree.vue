<script setup lang="ts">
import type { OutlineItem } from '../../core/types.ts'
import AppIcon from '../../ui/AppIcon.vue'
import AppLink from '../../ui/AppLink.vue'
import MarkText from '../../ui/MarkText.vue'
import PrivateMark from '../../ui/PrivateMark.vue'

export interface TreeNode {
  item: OutlineItem
  children: TreeNode[]
}

defineProps<{
  nodes: TreeNode[]
  current: string
  opened: ReadonlySet<string>
  foldable: boolean
  query?: string
  highlighted?: string
  laterSlugs?: ReadonlySet<string>
  unfinishedSlugs?: ReadonlySet<string>
}>()
defineEmits<{ toggle: [key: string] }>()
</script>

<template>
  <div v-for="node in nodes" :key="node.item.key">
    <div class="relative" :style="{ '--indent': `${0.75 + Math.min(node.item.depth, 4) * 0.875}rem` }">
      <AppLink
        v-if="node.item.note"
        :to="`/notes/${node.item.note.slug}`"
        :current="node.item.note.slug === current"
        :data-highlighted="node.item.note.slug === highlighted ? '' : undefined"
        class="row note-row aria-[current]:bg-hover aria-[current]:font-semibold"
        :class="{ 'bg-hover': node.item.note.slug === highlighted }"
      >
        <span class="min-w-0 flex-1">
          <span class="block"><MarkText :text="node.item.name" :query="query" /></span>
          <span v-if="query && node.item.note.summary" class="mt-0.5 block truncate text-[.8125rem] font-normal text-mute"><MarkText :text="node.item.note.summary" :query="query" /></span>
        </span>
        <AppIcon
          v-if="laterSlugs?.has(node.item.note.slug)"
          name="bookmark-fill"
          label="在稍后再看里"
          data-tip="在稍后再看里"
          data-tip-side="right"
          class="size-3.5 shrink-0 text-mute/75"
        />
        <span
          v-else-if="unfinishedSlugs?.has(node.item.note.slug)"
          class="size-1.5 shrink-0 rounded-full bg-mute/55"
          aria-label="未读完"
          data-tip="未读完"
          data-tip-side="right"
        />
        <PrivateMark v-if="node.item.note.isPrivate" />
        <span v-if="foldable" class="w-3.5 shrink-0" />
      </AppLink>
      <button
        v-if="node.item.count"
        type="button"
        :class="node.item.note ? 'absolute inset-y-0 right-0 grid w-[2.375rem] place-items-center text-mute transition-colors hover:text-ink max-wide:w-11 max-wide:pl-1.5' : 'row w-full text-left active:scale-[.99]'"
        :aria-expanded="opened.has(node.item.key)"
        :aria-label="node.item.note ? `${node.item.name}的下级笔记` : undefined"
        @click="$emit('toggle', node.item.key)"
      >
        <template v-if="!node.item.note">
          <span class="min-w-0 flex-1">{{ node.item.name }}</span>
          <span class="min-w-4 shrink-0 text-center text-[.8125rem] text-mute tabular-nums">{{ node.item.count }}</span>
        </template>
        <AppIcon name="caret-right" class="size-3.5 shrink-0 text-mute transition-transform duration-200 ease-[var(--ease-snappy)]" :class="{ 'rotate-90': opened.has(node.item.key) }" />
      </button>
    </div>
    <div v-if="node.children.length" class="fold" :class="{ open: opened.has(node.item.key) }" :inert="!opened.has(node.item.key) || undefined">
      <div class="fold-inner">
        <NoteTree
          :nodes="node.children"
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
    </div>
  </div>
</template>

<style scoped>
@reference "../../ui/styles/main.css";
.row {
  @apply relative flex min-h-[2.375rem] items-center gap-2 rounded-[.5625rem] py-1.5 pr-3 leading-[1.45] transition-[background-color,color,transform] duration-100 hover:bg-hover max-wide:min-h-11;
  padding-left: var(--indent);
}
.note-row[aria-current] { color: var(--ink); }
.note-row[aria-current]::before {
  content: '';
  position: absolute;
  left: .25rem;
  top: .5rem;
  bottom: .5rem;
  width: 2.5px;
  border-radius: 9999px;
  background: var(--accent, var(--ink));
}
.fold {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  visibility: hidden;
  transition:
    grid-template-rows .24s var(--ease-snappy),
    opacity .18s ease-out,
    visibility 0s .24s;
}
.fold.open {
  grid-template-rows: 1fr;
  opacity: 1;
  visibility: visible;
  transition:
    grid-template-rows .26s var(--ease-snappy),
    opacity .2s ease-out .03s,
    visibility 0s;
}
.fold-inner {
  overflow: hidden;
  min-height: 0;
  transform: translateY(-.25rem);
  transition: transform .24s var(--ease-snappy);
}
.fold.open > .fold-inner {
  transform: none;
}
</style>

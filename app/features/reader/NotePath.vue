<script setup lang="ts">
import { computed } from 'vue'
import { pathTo } from '../../core/queries.ts'
import type { Folder, KnowledgeIndex, NoteCard } from '../../core/types.ts'
import PathLevel from './PathLevel.vue'

/** 这篇在目录的哪里。每一层都能点开，看看旁边还有什么。占满旁边剩下的地方。 */
const props = defineProps<{ index: KnowledgeIndex, note: NoteCard }>()

const path = computed(() => pathTo(props.index, props.note))
/** 地方窄时，中间几层收成一个「…」，点开再选。 */
const middle = computed<Folder>(() => ({ name: '中间几层', children: path.value.length > 3 ? path.value.slice(1, -1) : [] }))
</script>

<template>
  <nav class="path min-w-0 flex-1 overflow-hidden" aria-label="这篇在目录里的位置">
    <ol class="-ml-2 flex min-w-0 items-center text-mute">
      <template v-for="(folder, i) in path" :key="i">
        <li v-if="i === 1 && middle.children.length" class="more shrink-0 items-center">
          <span class="slash">/</span><PathLevel :folder="middle" :path="[]" :note="note" :aria-label="middle.name">…</PathLevel>
        </li>
        <li class="flex min-w-0 items-center" :class="{ 'shrink-0': !i, 'middle': middle.children.includes(folder) }">
          <span v-if="i" class="slash">/</span><PathLevel :folder="folder" :path="path" :note="note">{{ folder.name }}</PathLevel>
        </li>
      </template>
    </ol>
  </nav>
</template>

<style scoped>
.slash { margin-inline: .125rem; color: var(--track); user-select: none; }
.path { container: path / inline-size; }
.more { display: none; }

@container path (width < 24rem) {
  .more { display: flex; }
  .middle { display: none; }
}
</style>

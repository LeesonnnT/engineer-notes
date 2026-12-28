<script setup lang="ts">
import { computed } from 'vue'
import type { NoteCard } from '../../core/types.ts'
import AppLink from '../../ui/AppLink.vue'
import FoldSection from '../../ui/FoldSection.vue'
import PrivateMark from '../../ui/PrivateMark.vue'

/** 文章后面的一组笔记，每行是标题和一句说明。太多时先列前几篇。 */
const props = defineProps<{ title: string, rows: { note: NoteCard, text: string }[], first?: number }>()

const parts = computed(() => {
  const shown = props.first && props.rows.length > props.first + 1 ? props.first : props.rows.length
  return [props.rows.slice(0, shown), props.rows.slice(shown)].filter(p => p.length)
})
</script>

<template>
  <nav v-if="rows.length" class="mt-10" :aria-label="title">
    <h2 class="text-lg font-semibold">{{ title }}</h2>
    <div class="-mx-3">
      <ul class="mt-2">
        <li v-for="{ note, text } in parts[0]" :key="note.slug">
          <AppLink :to="`/notes/${note.slug}`" class="block rounded-[.5625rem] px-3 py-2 transition-colors hover:bg-hover">
            <span class="flex items-center gap-2">{{ note.title }}<PrivateMark v-if="note.isPrivate" /></span>
            <span class="block text-[.9375rem] text-mute">{{ text }}</span>
          </AppLink>
        </li>
      </ul>
      <FoldSection v-if="parts[1]" :label="`还有 ${parts[1].length} 篇`">
        <ul>
          <li v-for="{ note, text } in parts[1]" :key="note.slug">
            <AppLink :to="`/notes/${note.slug}`" class="block rounded-[.5625rem] px-3 py-2 transition-colors hover:bg-hover">
              <span class="flex items-center gap-2">{{ note.title }}<PrivateMark v-if="note.isPrivate" /></span>
              <span class="block text-[.9375rem] text-mute">{{ text }}</span>
            </AppLink>
          </li>
        </ul>
      </FoldSection>
    </div>
  </nav>
</template>

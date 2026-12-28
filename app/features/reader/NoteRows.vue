<script setup lang="ts">
import { computed } from 'vue'
import type { NoteCard } from '../../core/types.ts'
import AppLink from '../../ui/AppLink.vue'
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
    <component :is="i ? 'details' : 'div'" v-for="(part, i) in parts" :key="i" class="-mx-3">
      <summary v-if="i" class="w-fit cursor-pointer rounded-[.5625rem] px-3 py-2 text-mute transition-colors hover:bg-hover hover:text-ink">还有 {{ part.length }} 篇</summary>
      <ul :class="{ 'mt-2': !i }">
        <li v-for="{ note, text } in part" :key="note.slug">
          <AppLink :to="`/notes/${note.slug}`" class="block rounded-[.5625rem] px-3 py-2 transition-colors hover:bg-hover">
            <span class="flex items-center gap-2">{{ note.title }}<PrivateMark v-if="note.isPrivate" /></span>
            <span class="block text-[.9375rem] text-mute">{{ text }}</span>
          </AppLink>
        </li>
      </ul>
    </component>
  </nav>
</template>

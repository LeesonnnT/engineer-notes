<script setup lang="ts">
import type { NoteCard } from '../../core/types.ts'
import AppLink from '../../ui/AppLink.vue'
import PrivateMark from '../../ui/PrivateMark.vue'

export interface NoteGroup {
  id: string
  name: string
  notes: NoteCard[]
}
defineProps<{ title: string, groups: NoteGroup[], current: string, empty: string }>()
</script>

<template>
  <div>
    <h2 class="mx-3 mt-6 text-[1.375rem] font-semibold">{{ title }}</h2>
    <div v-for="group in groups" :key="group.id" class="mt-3.5">
      <p class="mx-3 mb-1 text-[.8125rem] text-mute">{{ group.name }}</p>
      <AppLink
        v-for="note in group.notes"
        :key="note.slug"
        :to="`/notes/${note.slug}`"
        :current="note.slug === current"
        class="flex min-h-[2.375rem] items-center max-wide:min-h-11 gap-2 rounded-[.5625rem] px-3 py-1.5 leading-[1.45] transition-colors hover:bg-hover aria-[current]:bg-hover aria-[current]:font-semibold"
      >
        <span class="min-w-0 flex-1">{{ note.title }}</span>
        <PrivateMark v-if="note.isPrivate" />
      </AppLink>
      <p v-if="!group.notes.length" class="mx-3 py-1.5 text-mute">还没有笔记</p>
    </div>
    <p v-if="!groups.length" class="mx-3 mt-3.5 py-1.5 text-mute">{{ empty }}</p>
  </div>
</template>

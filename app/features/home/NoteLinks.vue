<script setup lang="ts">
import { computed } from 'vue'
import type { NoteCard } from '../../core/types.ts'
import AppLink from '../../ui/AppLink.vue'
import PrivateMark from '../../ui/PrivateMark.vue'

const SHOWN = 5
const props = defineProps<{ notes: NoteCard[], empty: string }>()
const shown = computed(() => props.notes.slice(0, SHOWN))
const rest = computed(() => props.notes.length - shown.value.length)
</script>

<template>
  <ul class="mt-3">
    <li v-for="(note, i) in shown" :key="note.slug" class="line" :style="{ animationDelay: `${i * 35}ms` }">
      <AppLink :to="`/notes/${note.slug}`" class="group inline-flex max-w-full items-center gap-2 py-1.5">
        <span class="truncate bg-[linear-gradient(currentColor,currentColor)] bg-[length:0_1px] bg-[position:0_95%] bg-no-repeat transition-[background-size] duration-300 group-hover:bg-[length:100%_1px]">{{ note.title }}</span>
        <PrivateMark v-if="note.isPrivate" />
      </AppLink>
    </li>
    <li v-if="rest > 0" class="py-1.5 text-mute">
      <AppLink :to="`/notes/${notes[SHOWN]!.slug}`" class="hover:text-ink">还有 {{ rest }} 篇</AppLink>
    </li>
    <li v-if="!notes.length" class="line py-1.5 text-mute">{{ empty }}</li>
  </ul>
</template>

<style scoped>
.line { animation: rise .4s var(--ease-settle) backwards; }
@keyframes rise { from { opacity: 0; transform: translateY(.5rem); } }
</style>

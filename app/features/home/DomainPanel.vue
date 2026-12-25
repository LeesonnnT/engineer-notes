<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { DomainNode, NoteCard } from '../../core/types.ts'
import NoteLinks from './NoteLinks.vue'

const props = defineProps<{ domain: DomainNode, notes: Record<string, NoteCard> }>()

const firstFilled = (d: DomainNode) => Math.max(0, d.topics.findIndex(t => t.notes.length))
const at = ref(firstFilled(props.domain))
watch(() => props.domain.id, () => { at.value = firstFilled(props.domain) })

const topic = computed(() => props.domain.topics[at.value])
const list = computed(() => (topic.value?.notes ?? []).map(slug => props.notes[slug]!))
</script>

<template>
  <section>
    <h2 class="text-[1.375rem] font-semibold">{{ domain.name }}</h2>
    <div class="mt-3 -ml-3 flex min-h-9 flex-wrap gap-0.5" role="group" aria-label="目录">
      <button
        v-for="(t, i) in domain.topics"
        :key="t.id"
        type="button"
        :aria-pressed="i === at"
        class="h-9 rounded-full px-3 text-[.9375rem] whitespace-nowrap transition-colors hover:bg-hover aria-pressed:bg-ink aria-pressed:text-on-ink"
        :class="t.notes.length ? '' : 'text-mute'"
        @click="at = i"
      >
        {{ t.name }}
      </button>
    </div>
    <NoteLinks :key="`${domain.id}/${topic?.id}`" :notes="list" empty="这个目录还没有笔记" />
  </section>
</template>

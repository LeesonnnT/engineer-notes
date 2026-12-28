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
const total = computed(() => new Set(props.domain.topics.flatMap(t => t.notes)).size)
</script>

<template>
  <section>
    <div class="flex items-center gap-2.5">
      <i class="size-2.5 shrink-0 rounded-full transition-colors duration-200" :style="{ background: domain.color ?? 'var(--ink)' }" aria-hidden="true" />
      <h2 class="text-[1.375rem] font-semibold">{{ domain.name }}</h2>
      <span v-if="total" class="text-[.8125rem] text-mute tabular-nums">{{ total }} 篇</span>
    </div>
    <div class="mt-3 -ml-3 flex min-h-9 flex-wrap gap-0.5" role="group" aria-label="目录">
      <button
        v-for="(t, i) in domain.topics"
        :key="t.id"
        type="button"
        :aria-pressed="i === at"
        class="inline-flex h-9 items-center gap-1 rounded-full px-3 text-[.9375rem] whitespace-nowrap transition-[background-color,color,transform] duration-100 hover:bg-hover active:scale-[.97] aria-pressed:bg-ink aria-pressed:text-on-ink"
        :class="t.notes.length ? '' : 'text-mute opacity-65'"
        @click="at = i"
      >
        <span>{{ t.name }}</span>
        <span v-if="t.notes.length" class="text-[.75rem] opacity-60 tabular-nums">{{ t.notes.length }}</span>
      </button>
    </div>
    <NoteLinks :key="`${domain.id}/${topic?.id}`" :notes="list" empty="这个目录还没有笔记" />
  </section>
</template>

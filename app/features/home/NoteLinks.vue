<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { NoteCard } from '../../core/types.ts'
import AppLink from '../../ui/AppLink.vue'
import MarkText from '../../ui/MarkText.vue'
import PrivateMark from '../../ui/PrivateMark.vue'

const SHOWN = 5
const props = defineProps<{
  notes: NoteCard[]
  empty: string
  query?: string
  active?: number
  expandable?: boolean
  places?: Record<string, string>
}>()

const list = ref<HTMLElement>()
const expanded = ref(false)
watch(() => [props.query, props.notes.length], () => { expanded.value = false })
watch(() => props.active, async (i) => {
  if (!props.expandable || i === undefined) return
  if (i >= SHOWN) expanded.value = true
  await nextTick()
  list.value?.querySelector<HTMLElement>('[data-active]')?.scrollIntoView({ block: 'nearest' })
})

const shown = computed(() => expanded.value ? props.notes : props.notes.slice(0, SHOWN))
const rest = computed(() => props.notes.length - shown.value.length)
</script>

<template>
  <ul ref="list" class="mt-3" :class="expandable ? 'max-h-[min(27rem,52dvh)] -mx-2.5 overflow-y-auto px-0.5 pb-1 thin-scroll' : ''">
    <li v-for="(note, i) in shown" :key="note.slug" class="line" :style="{ animationDelay: `${Math.min(i, SHOWN) * 14}ms` }">
      <AppLink
        v-if="expandable"
        :to="`/notes/${note.slug}`"
        :data-active="active === i ? '' : undefined"
        class="block rounded-xl px-2.5 py-2 transition-[background-color,transform] duration-100 hover:bg-hover active:scale-[.99]"
        :class="{ 'bg-hover': active === i }"
      >
        <span class="flex items-center gap-2 font-medium">
          <span class="truncate"><MarkText :text="note.title" :query="query" /></span>
          <PrivateMark v-if="note.isPrivate" />
        </span>
        <span v-if="note.summary" class="mt-0.5 block truncate text-[.875rem] text-mute"><MarkText :text="note.summary" :query="query" /></span>
        <span v-if="places?.[note.slug]" class="mt-0.5 block text-[.75rem] text-mute opacity-80">{{ places[note.slug] }}</span>
      </AppLink>
      <AppLink v-else :to="`/notes/${note.slug}`" class="group inline-flex max-w-full items-center gap-2 py-1.5">
        <span class="truncate bg-[linear-gradient(currentColor,currentColor)] bg-[length:0_1px] bg-[position:0_95%] bg-no-repeat transition-[background-size] duration-150 group-hover:bg-[length:100%_1px]">{{ note.title }}</span>
        <PrivateMark v-if="note.isPrivate" />
      </AppLink>
    </li>
    <li v-if="rest > 0" class="py-1.5 text-mute" :class="{ 'px-2.5': expandable }">
      <button v-if="expandable" type="button" class="text-[.9375rem] transition-colors duration-100 hover:text-ink" @click="expanded = true">展开全部 {{ notes.length }} 条结果</button>
      <AppLink v-else :to="`/notes/${notes[SHOWN]!.slug}`" class="group inline-flex items-center gap-1 transition-colors duration-100 hover:text-ink">
        <span>还有 {{ rest }} 篇</span>
        <span class="transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true">→</span>
      </AppLink>
    </li>
    <li v-if="!notes.length" class="line py-1.5 text-mute" :class="{ 'px-2.5': expandable }">{{ empty }}</li>
  </ul>
</template>

<style scoped>
.line { animation: rise .18s var(--ease-snappy) backwards; }
@keyframes rise { from { opacity: 0; transform: translateY(.25rem); } }
</style>

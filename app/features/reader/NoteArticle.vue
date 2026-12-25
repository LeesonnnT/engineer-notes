<script setup lang="ts">
import { computed } from 'vue'
import type { Component } from 'vue'
import type { DiagramPort, NoteContent } from '../../core/ports.ts'
import { relatedNotes, resolveNoteLink, resolvePath, seriesNotes, topicNames } from '../../core/queries.ts'
import type { KnowledgeIndex, NoteCard } from '../../core/types.ts'
import AppLink from '../../ui/AppLink.vue'
import PrivateMark from '../../ui/PrivateMark.vue'
import { bodyComponents } from './body/index.ts'
import { provideNoteContext } from './context.ts'
import { kindHeaders } from './kinds/index.ts'
import './note-body.css'

const props = defineProps<{
  index: KnowledgeIndex
  note: NoteCard
  content: NoteContent
  /** 能画出 content.body 的组件。 */
  renderer: Component
  /** 文章里能用的互动演示，键是 Markdown 里写的名字。 */
  demos: Record<string, Component>
  mediaUrl: (path: string, isPrivate: boolean) => string
  diagrams: DiagramPort
}>()

provideNoteContext({
  linkTo: href => resolveNoteLink(props.index, props.note, href),
  imageUrl: src => /^([a-z]+:|\/)/i.test(src) ? src : props.mediaUrl(resolvePath(props.note.path, src), props.note.isPrivate),
  drawDiagram: (source, look) => props.diagrams.draw(source, look),
})

const place = computed(() => topicNames(props.index, props.note.home).join(' / '))
const series = computed(() => seriesNotes(props.index, props.note))
const related = computed(() => relatedNotes(props.index, props.note))
const components = { ...bodyComponents, ...props.demos }
</script>

<template>
  <article class="mx-auto max-w-[45rem]">
    <p class="text-mute">{{ place }}</p>
    <h1 class="mt-2 text-[clamp(1.875rem,4vw,2.5rem)] leading-[1.25] font-semibold tracking-[-.01em] text-pretty">{{ note.title }}</h1>
    <p class="mt-3 flex flex-wrap items-center gap-x-4 text-mute">
      <time v-if="note.date" :datetime="note.date">{{ note.date }}</time>
      <span v-if="note.isPrivate" class="inline-flex items-center gap-1"><PrivateMark />私密，只在自己电脑上能看到</span>
    </p>

    <component :is="kindHeaders[note.kind]" v-if="kindHeaders[note.kind]" :fields="content.fields" />
    <component :is="renderer" class="note-body" :body="content.body" :components="components" />

    <nav v-if="series.length > 1" class="mt-14" aria-label="同一系列">
      <h2 class="text-lg font-semibold">{{ note.series!.name }}</h2>
      <ol class="mt-2 -mx-3">
        <li v-for="(item, i) in series" :key="item.slug">
          <AppLink :to="`/notes/${item.slug}`" :current="item.slug === note.slug" class="flex gap-4 rounded-[.5625rem] px-3 py-2 text-mute transition-colors hover:bg-hover hover:text-ink aria-[current]:text-ink">
            <span class="tabular-nums">{{ i + 1 }}</span>{{ item.title }}
          </AppLink>
        </li>
      </ol>
    </nav>

    <nav v-if="related.length" class="mt-10" aria-label="相关笔记">
      <h2 class="text-lg font-semibold">相关笔记</h2>
      <ul class="mt-2 -mx-3">
        <li v-for="item in related" :key="item.slug">
          <AppLink :to="`/notes/${item.slug}`" class="block rounded-[.5625rem] px-3 py-2 transition-colors hover:bg-hover">
            {{ item.title }}<span class="block text-[.9375rem] text-mute">{{ item.summary }}</span>
          </AppLink>
        </li>
      </ul>
    </nav>
  </article>
</template>

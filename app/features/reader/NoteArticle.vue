<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Component } from 'vue'
import type { DiagramPort, ImagePort, LaterPort, NoteContent, NoteContentPort, WantPort } from '../../core/ports.ts'
import { basisOf, mentionsOf, neighbours, relatedNotes, resolveNoteLink, resolvePath, seriesNotes, topicNames } from '../../core/queries.ts'
import type { KnowledgeIndex, NoteCard } from '../../core/types.ts'
import AppLink from '../../ui/AppLink.vue'
import OutsideLink from '../../ui/OutsideLink.vue'
import PrivateMark from '../../ui/PrivateMark.vue'
import { bodyComponents } from './body/index.ts'
import FinishLater from './FinishLater.vue'
import LaterButton from './LaterButton.vue'
import LinkPreview from './LinkPreview.vue'
import NeedList from './NeedList.vue'
import NextNotes from './NextNotes.vue'
import NoteRows from './NoteRows.vue'
import TermMark from './TermMark.vue'
import { provideNoteContext } from './context.ts'
import { kindHeaders } from './kinds/index.ts'
import { useTrail } from './trail.ts'
import './note-body.css'

const props = defineProps<{
  index: KnowledgeIndex
  note: NoteCard
  content: NoteContent
  /** 能画出 content.body 的组件。 */
  renderer: Component
  /** 文章里能用的互动演示，键是 Markdown 里写的名字。 */
  demos: Record<string, Component>
  images: ImagePort
  diagrams: DiagramPort
  /** 预览别的笔记时用。 */
  load: NoteContentPort['load']
  later: LaterPort
  /** 能不能把不懂的词记进「待补知识」，没解锁时是 null。 */
  wants: WantPort | null
}>()
const article = ref<HTMLElement>()
const { from } = useTrail()

provideNoteContext({
  linkTo: href => resolveNoteLink(props.index, props.note, href),
  findImage: src => /^([a-z]+:|\/)/i.test(src) ? src : props.images.find(resolvePath(props.note.path, src), props.note.isPrivate),
  drawDiagram: (source, look) => props.diagrams.draw(source, look),
})

const placeOf = (note: NoteCard) => topicNames(props.index, note.home).join(' / ')
const alsoPlaces = computed(() => props.note.also.map(ref => topicNames(props.index, ref).join(' / ')).filter(Boolean))
const series = computed(() => seriesNotes(props.index, props.note))
const basis = computed(() => basisOf(props.index, props.note.slug).map(({ note, why }) => ({ note, text: why })))
const related = computed(() => relatedNotes(props.index, props.note).map(note => ({ note, text: note.summary })))
const mentions = computed(() => mentionsOf(props.index, props.note).map(note => ({ note, text: placeOf(note) })))
const near = computed(() => neighbours(props.index, props.note))
const components = { ...bodyComponents, ...props.demos }
</script>

<template>
  <article ref="article" class="mx-auto max-w-[45rem]">
    <h1 class="note-title text-[clamp(1.875rem,4vw,2.5rem)] leading-[1.25] font-semibold tracking-[-.01em] text-pretty">{{ note.title }}</h1>
    <p class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[.9375rem] text-mute">
      <time v-if="note.date" :datetime="note.date" class="tabular-nums">{{ note.date }}</time>
      <span v-if="note.isPrivate" class="inline-flex items-center gap-1"><PrivateMark />需要解锁，别人看不到</span>
      <span v-if="alsoPlaces.length" class="text-[.875rem]">也属于 {{ alsoPlaces.join('、') }}</span>
      <OutsideLink v-if="note.source" :href="note.source" class="transition-colors hover:text-ink">原文</OutsideLink>
      <LaterButton :later="later" :slug="note.slug" :from="from[0] ?? null" class="-my-2 py-2" />
    </p>
    <ul v-if="note.tags.length" class="mt-3 flex flex-wrap gap-1.5" aria-label="标签">
      <li v-for="tag in note.tags" :key="tag" class="rounded-full bg-well px-2.5 py-0.5 text-[.8125rem] text-mute"># {{ tag }}</li>
    </ul>

    <NeedList v-if="note.needs.length" :needs="note.needs" data-preview />
    <component :is="kindHeaders[note.kind]" v-if="kindHeaders[note.kind]" :fields="content.fields" />
    <component :is="renderer" class="note-body" :body="content.body" :components="components" />
    <FinishLater :later="later" :slug="note.slug" />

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

    <NoteRows title="它是这些内容的基础" :rows="basis" />
    <NoteRows title="相关笔记" :rows="related" />
    <NoteRows title="这些笔记提到了它" :rows="mentions" :first="5" />
    <NextNotes v-if="near.previous || near.next" v-bind="near" />
    <TermMark v-if="wants" :index="index" :wants="wants" :slug="note.slug" :sections="content.sections" :within="article" />
    <LinkPreview :index="index" :load="load" :later="later" :from="note.slug" :within="article" />
  </article>
</template>

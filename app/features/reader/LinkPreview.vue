<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import type { LaterPort, NoteContentPort } from '../../core/ports.ts'
import { topicNames } from '../../core/queries.ts'
import type { KnowledgeIndex, NoteCard } from '../../core/types.ts'
import LaterButton from './LaterButton.vue'

/** 鼠标停在指向别的笔记的链接上，先看一眼那篇讲什么，再决定点开，还是先记下来。手机没有悬停，点了直接打开。 */
const props = defineProps<{ index: KnowledgeIndex, load: NoteContentPort['load'], later: LaterPort, from: string, within?: HTMLElement }>()

const SHOW = 180
const HIDE = 140
const GAP = 8

const card = ref<HTMLElement>()
const shown = ref<{ note: NoteCard, text: string, section: string, hash: string }>()
const spot = ref({ left: '0px', top: '0px' })
let link: HTMLAnchorElement | null = null
let timer = 0

function noteOf(target: EventTarget | null): [HTMLAnchorElement, NoteCard] | null {
  const found = (target as Element | null)?.closest?.<HTMLAnchorElement>('.note-body a, [data-preview] a')
  const slug = found?.host === location.host && /\/notes\/([a-z0-9-]+)\/?$/.exec(found.pathname)?.[1]
  const note = slug && props.index.notes[slug]
  return note && !found!.pathname.replace(/\/$/, '').endsWith(location.pathname.replace(/\/$/, '')) ? [found!, note] : null
}

/** 链接折成两行时，卡片贴着鼠标所在的那一行。 */
async function show(target: HTMLAnchorElement, note: NoteCard, y?: number) {
  const content = await props.load(note).catch(() => null)
  if (link !== target || !card.value) return
  const id = decodeURIComponent(target.hash.slice(1))
  shown.value = { note, text: note.summary || content?.opening || '', section: content?.sections.find(s => s.id === id)?.title ?? '', hash: target.hash }
  await nextTick()
  if (link !== target) return
  card.value.showPopover()
  const lines = [...target.getClientRects()]
  const line = lines.find(r => y !== undefined && y >= r.top - 2 && y <= r.bottom + 2) ?? lines[0]
  if (!line) return hide()
  const { offsetWidth: width, offsetHeight: height } = card.value
  // 不伸到正文外面太多，右边的小节列表和面板的边都不压住。
  const right = Math.min(props.within!.getBoundingClientRect().right + 16, document.documentElement.clientWidth - GAP)
  const fits = line.bottom + GAP + height < innerHeight - GAP
  spot.value = {
    left: `${Math.max(GAP, Math.min(line.left - 16, right - width))}px`,
    top: `${fits ? line.bottom + GAP : Math.max(GAP, line.top - GAP - height)}px`,
  }
}
function plan(found: ReturnType<typeof noteOf>, y?: number) {
  if (!found) return
  clearTimeout(timer)
  if (found[0] === link) return
  hide()
  link = found[0]
  timer = window.setTimeout(show, SHOW, ...found, y)
}
function hide() {
  clearTimeout(timer)
  link = null
  if (card.value?.matches(':popover-open')) card.value.hidePopover()
}
function hideSoon() {
  clearTimeout(timer)
  if (link) timer = window.setTimeout(hide, HIDE)
}

const onOver = (event: PointerEvent) => { if (event.pointerType === 'mouse') plan(noteOf(event.target), event.clientY) }
const onOut = (event: PointerEvent) => { if (link && !link.contains(event.relatedTarget as Node | null)) hideSoon() }
/** 用 Tab 键走到链接上，也能看到。 */
function onKey(event: KeyboardEvent) {
  if (event.key !== 'Tab' && event.key !== 'Escape') return
  hide()
  if (event.key === 'Tab') plan(noteOf(document.activeElement))
}

// 文章元素要等外层画好才拿得到，所以盯着它，而不是在挂载时取一次。
watch(() => props.within, (root, _, onCleanup) => {
  if (!root) return
  const off = new AbortController()
  const { signal } = off
  root.addEventListener('pointerover', onOver, { signal })
  root.addEventListener('pointerout', onOut, { signal })
  root.addEventListener('pointerdown', (event) => { if (!card.value?.contains(event.target as Node)) hide() }, { signal })
  window.addEventListener('keyup', onKey, { signal })
  window.addEventListener('scroll', hide, { capture: true, passive: true, signal })
  onCleanup(() => off.abort())
}, { immediate: true })
onBeforeUnmount(hide)
</script>

<template>
  <div ref="card" popover="manual" role="group" aria-label="链接预览" class="card bg-panel dark:bg-well" :style="spot" @pointerenter="plan(link && shown ? [link, shown.note] : null)" @pointerleave="hideSoon">
    <template v-if="shown">
      <p class="text-[.8125rem] text-mute">{{ topicNames(index, shown.note.home).join(' / ') }}</p>
      <p class="mt-1 font-semibold">{{ shown.note.title }}</p>
      <p v-if="shown.section" class="mt-1 text-[.9375rem]">跳到「{{ shown.section }}」</p>
      <p v-if="shown.text" class="mt-1.5 line-clamp-3 text-[.9375rem] leading-relaxed text-mute">{{ shown.text }}</p>
      <LaterButton :key="shown.note.slug" :later="later" :slug="shown.note.slug" :from="from" :hash="shown.hash" class="-mx-2 mt-1.5 -mb-1.5 rounded-lg px-2 py-1.5 text-[.9375rem] text-mute hover:bg-hover" />
    </template>
  </div>
</template>

<style scoped>
.card {
  position: fixed;
  inset: auto;
  width: 23rem;
  max-width: calc(100vw - 1rem);
  margin: 0;
  padding: .875rem 1rem 1rem;
  border: 1px solid var(--line);
  border-radius: 1rem;
  color: var(--ink);
  line-height: 1.5;
  box-shadow: 0 .75rem 2.25rem rgb(10 14 31 / .14);
}
.card:popover-open { animation: appear .12s var(--ease-snappy); }
:global(.dark) .card {
  border-color: color-mix(in srgb, var(--track) 65%, var(--line));
  box-shadow: 0 1rem 3rem rgb(0 0 0 / .52);
}
@keyframes appear { from { opacity: 0; transform: translateY(3px); } }
</style>

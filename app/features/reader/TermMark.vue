<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { nameKey, termFrom } from '../../core/needs.ts'
import type { Section, WantPort } from '../../core/ports.ts'
import { noteNamed } from '../../core/queries.ts'
import type { KnowledgeIndex, NoteCard } from '../../core/types.ts'
import AppLink from '../../ui/AppLink.vue'

/** 选中正文里一个还不懂的词，旁边出现「记为待补」。已经有笔记的，换成打开那篇。 */
const props = defineProps<{ index: KnowledgeIndex, wants: WantPort, slug: string, sections: Section[], within?: HTMLElement }>()

const GAP = 8
/** 手机选中文字后，下面有两个拖动的圆点，上面有系统自己的菜单，都要让开。 */
const HANDLES = 40
const MENU = 72

const bar = ref<HTMLElement>()
const term = ref<{ name: string, hash: string, note?: NoteCard }>()
const spot = ref({ left: '0px', top: '0px' })
const marked = computed(() => props.wants.list().some(w => w.from && w.state === 'want' && nameKey(w.name) === nameKey(term.value?.name ?? '')))

let timer = 0
let byTouch = false
/** 鼠标还按着，正在选。 */
let selecting = false
/** 正在点这里的按钮。有的手机一点就取消选中，不能跟着收起来。 */
let pressing = false

function selected(): Range | null {
  const selection = getSelection()
  const body = props.within?.querySelector('.note-body')
  if (!body || !selection?.rangeCount || selection.isCollapsed) return null
  const range = selection.getRangeAt(0)
  return body.contains(range.commonAncestorContainer) ? range : null
}
function sectionOf({ startContainer }: Range): string {
  const above = props.sections.filter(s => (document.getElementById(s.id)?.compareDocumentPosition(startContainer) ?? 0) & Node.DOCUMENT_POSITION_FOLLOWING)
  return above.length ? `#${above.at(-1)!.id}` : ''
}

async function update() {
  if (selecting) return
  const range = selected()
  const name = range && termFrom(getSelection()!.toString())
  const note = name ? noteNamed(props.index, name) : undefined
  if (!name || note?.slug === props.slug) return hide()
  term.value = { name, note, hash: sectionOf(range) }
  await nextTick()
  if (!bar.value) return
  bar.value.showPopover()
  place(range)
}
function place(range: Range) {
  const lines = [...range.getClientRects()].filter(r => r.width)
  const { offsetWidth: width, offsetHeight: height } = bar.value!
  const [first, last] = [lines[0], lines.at(-1)]
  if (!first || !last || last.bottom < 0 || first.top > innerHeight) return hide()
  const above = first.top - height - (byTouch ? MENU : GAP)
  const below = last.bottom + (byTouch ? HANDLES : GAP)
  const headerBottom = props.within?.closest('.column')?.querySelector('.top')?.getBoundingClientRect().bottom ?? 56
  const safeTop = Math.max(56, headerBottom + GAP)
  const top = byTouch ? (below + height < innerHeight - GAP ? below : above) : (above > safeTop ? above : below)
  const line = top === above ? first : last
  const left = line.left + line.width / 2 - width / 2
  spot.value = { left: `${Math.max(GAP, Math.min(left, document.documentElement.clientWidth - width - GAP))}px`, top: `${top}px` }
}
function hide() {
  if (bar.value?.matches(':popover-open')) bar.value.hidePopover()
}
function soon(wait = byTouch ? 300 : 100) {
  clearTimeout(timer)
  timer = window.setTimeout(update, wait)
}

function toggle() {
  const { name, hash } = term.value!
  if (marked.value) props.wants.remove(name)
  else props.wants.add(name, props.slug, hash)
  pressing = false
  // 选中被取消了的话，看清楚结果再收起来。
  soon(1200)
}

onMounted(() => {
  byTouch = matchMedia('(pointer: coarse)').matches
  const off = new AbortController()
  const { signal } = off
  document.addEventListener('selectionchange', () => { if (!pressing) soon() }, { signal })
  document.addEventListener('pointerdown', (event) => {
    pressing = !!bar.value?.contains(event.target as Node)
    if (pressing) return
    byTouch = event.pointerType !== 'mouse'
    selecting = !byTouch
  }, { signal, capture: true })
  for (const type of ['pointerup', 'pointercancel'] as const) {
    document.addEventListener(type, () => {
      selecting = false
      if (!pressing) soon()
    }, { signal, capture: true })
  }
  window.addEventListener('scroll', () => {
    hide()
    soon(200)
  }, { capture: true, passive: true, signal })
  onBeforeUnmount(() => {
    off.abort()
    clearTimeout(timer)
    hide()
  })
})
</script>

<template>
  <div ref="bar" popover="manual" class="bar bg-panel text-[.9375rem] dark:bg-well" :style="spot" @mousedown.prevent>
    <AppLink v-if="term?.note" :to="`/notes/${term.note.slug}`" class="item max-w-80"><span class="truncate">打开《{{ term.note.title }}》</span></AppLink>
    <button v-else type="button" class="item" :aria-pressed="marked" :title="marked ? '在「待补知识」里。再点一次去掉' : '记到「待补知识」里，以后再学'" @click="toggle">
      <svg class="mark size-4 shrink-0" :class="{ marked }" viewBox="0 0 16 16" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6" /><path :d="marked ? 'm5.5 8.25 1.75 1.75 3.25-3.75' : 'M8 5.25v5.5M5.25 8h5.5'" /></svg>{{ marked ? '已经记下' : '记为待补' }}
    </button>
  </div>
</template>

<style scoped>
@reference "../../ui/styles/main.css";
.bar {
  position: fixed;
  inset: auto;
  margin: 0;
  padding: .25rem;
  border: 1px solid var(--line);
  border-radius: 1.5rem;
  color: var(--ink);
  user-select: none;
  box-shadow: 0 .5rem 1.5rem rgb(10 14 31 / .16);
}
.bar:popover-open { animation: appear .14s var(--ease-settle); }
:global(.dark) .bar {
  border-color: color-mix(in srgb, var(--track) 65%, var(--line));
  box-shadow: 0 .75rem 2.25rem rgb(0 0 0 / .52);
}
@keyframes appear { from { opacity: 0; transform: translateY(3px); } }
.item { @apply flex h-8 items-center gap-1.5 rounded-full px-3 whitespace-nowrap transition-colors hover:bg-hover max-wide:h-11; }

.mark { fill: transparent; stroke: currentColor; transition: fill .2s; }
.mark.marked circle { fill: var(--accent); stroke: var(--accent); }
.mark.marked path { stroke: var(--panel); stroke-width: 1.75; }
</style>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import type { LaterPort, LayoutMode, ReadingLogPort, SearchPort } from '../../core/ports.ts'
import { topicNames } from '../../core/queries.ts'
import { isFinished } from '../../core/readings.ts'
import type { KnowledgeIndex, NoteCard } from '../../core/types.ts'
import AppIcon from '../../ui/AppIcon.vue'
import MarkText from '../../ui/MarkText.vue'
import PrivateMark from '../../ui/PrivateMark.vue'
import { useNoteSearch } from './useNoteSearch.ts'

/** 全局快速跳转与命令面板：专注模式下不用展开侧栏也能搜笔记、继续读或切换视图。 */
const props = defineProps<{
  index: KnowledgeIndex
  search: SearchPort
  readings: ReadingLogPort
  later: LaterPort
  hasGaps: boolean
  mode: LayoutMode
  outline: boolean
  fromSlash?: boolean
}>()
const emit = defineEmits<{
  close: []
  openNote: [slug: string, hash?: string]
  navigate: [to: string]
  setMode: [mode: LayoutMode]
  toggleOutline: []
  toggleTheme: []
}>()

interface PaletteItem {
  id: string
  group: string
  title: string
  subtitle?: string
  meta?: string
  color?: string
  isPrivate?: boolean
  shortcut?: string
  run: () => void
}

const dialog = ref<HTMLDialogElement>()
const input = ref<HTMLInputElement>()
const list = ref<HTMLElement>()
const shown = ref(false)
const isDark = ref(false)
const active = ref(0)
let swallowSlash = Boolean(props.fromSlash)

function onBeforeInput(event: Event) {
  const e = event as InputEvent
  if (swallowSlash && e.data === '/') {
    swallowSlash = false
    e.preventDefault()
  }
}

const { query, active: searching, results, message } = useNoteSearch(props.search, () => props.index)

const domainColors = computed(() =>
  Object.fromEntries(props.index.domains.map(d => [d.id, d.color ?? 'var(--mute)'])),
)

const resumeItems = computed<PaletteItem[]>(() => {
  const seen = new Set<string>()
  const items: PaletteItem[] = []
  const push = (note: NoteCard, meta: string, hash?: string) => {
    if (seen.has(note.slug) || items.length >= 4) return
    seen.add(note.slug)
    items.push({
      id: `resume:${note.slug}`,
      group: '继续阅读',
      title: note.title,
      subtitle: topicNames(props.index, note.home).join(' / '),
      meta,
      color: domainColors.value[note.home.domain],
      isPrivate: note.isPrivate,
      run: () => emit('openNote', note.slug, hash),
    })
  }
  for (const item of props.later.list()) {
    const note = props.index.notes[item.slug]
    if (note) push(note, '稍后再看', item.hash)
  }
  for (const visit of props.readings.list()) {
    const note = props.index.notes[visit.slug]
    if (!note) continue
    const label = isFinished(visit) ? '读完了' : visit.place ? `读到 ${Math.max(1, visit.progress)}%` : '看过'
    push(note, label)
  }
  return items
})

const actionItems = computed<PaletteItem[]>(() => {
  const items: PaletteItem[] = [
    {
      id: 'act:focus',
      group: '视图与跳转',
      title: props.mode === 'focus' ? '退出专注阅读，恢复侧栏' : '进入专注阅读（收起左右侧栏）',
      shortcut: 'Ctrl+\\',
      run: () => emit('setMode', props.mode === 'focus' ? 'full' : 'focus'),
    },
    {
      id: 'act:rail',
      group: '视图与跳转',
      title: props.mode === 'rail' ? '展开完整领域栏' : '收拢左侧为图标窄轨（60px）',
      run: () => emit('setMode', props.mode === 'rail' ? 'full' : 'rail'),
    },
    {
      id: 'act:outline',
      group: '视图与跳转',
      title: props.outline ? '隐藏右侧本篇大纲（退为顶栏浮窗）' : '在右侧常驻显示本篇大纲',
      run: () => emit('toggleOutline'),
    },
    {
      id: 'act:theme',
      group: '视图与跳转',
      title: isDark.value ? '切换到浅色模式' : '切换到深色模式',
      run: () => emit('toggleTheme'),
    },
    {
      id: 'nav:recent',
      group: '视图与跳转',
      title: '接着看',
      subtitle: '稍后再看与阅读进度',
      run: () => emit('navigate', '/notes/recent'),
    },
    {
      id: 'nav:notes',
      group: '视图与跳转',
      title: '最近更新',
      subtitle: '按时间查看全部笔记',
      run: () => emit('navigate', '/notes'),
    },
  ]
  if (props.hasGaps) {
    items.push({
      id: 'nav:gaps',
      group: '视图与跳转',
      title: '待补知识',
      subtitle: '还没写的知识点与划词记录',
      run: () => emit('navigate', '/notes/gaps'),
    })
  }
  return items
})

const searchItems = computed<PaletteItem[]>(() =>
  results.value.slice(0, 12).map(note => ({
    id: `note:${note.slug}`,
    group: '搜索结果',
    title: note.title,
    subtitle: note.summary || topicNames(props.index, note.home).join(' / '),
    meta: note.summary ? topicNames(props.index, note.home).join(' / ') : undefined,
    color: domainColors.value[note.home.domain],
    isPrivate: note.isPrivate,
    run: () => emit('openNote', note.slug),
  })),
)

const flatItems = computed(() =>
  searching.value ? searchItems.value : [...resumeItems.value, ...actionItems.value],
)

const grouped = computed(() => {
  const map = new Map<string, { item: PaletteItem, index: number }[]>()
  flatItems.value.forEach((item, index) => {
    map.set(item.group, [...(map.get(item.group) ?? []), { item, index }])
  })
  return [...map.entries()].map(([name, rows]) => ({ name, rows }))
})

watch(flatItems, () => { active.value = 0 })

async function move(delta: -1 | 1) {
  const total = flatItems.value.length
  if (!total) return
  active.value = (active.value + delta + total) % total
  await nextTick()
  list.value?.querySelector<HTMLElement>('[data-active]')?.scrollIntoView({ block: 'nearest' })
}

async function runItem(item?: PaletteItem) {
  if (!item) return
  await close()
  item.run()
}

function onKeydown(event: KeyboardEvent) {
  if (event.isComposing) return
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    void move(1)
  }
  else if (event.key === 'ArrowUp') {
    event.preventDefault()
    void move(-1)
  }
  else if (event.key === 'Enter') {
    event.preventDefault()
    void runItem(flatItems.value[active.value])
  }
  else if (event.key === 'Escape') {
    event.preventDefault()
    if (query.value) query.value = ''
    else void close()
  }
}

let closing = false
async function close() {
  if (closing) return
  closing = true
  shown.value = false
  await nextTick()
  await Promise.allSettled((dialog.value?.getAnimations() ?? []).map(a => a.finished))
  dialog.value?.close()
}

onMounted(() => {
  isDark.value = document.documentElement.classList.contains('dark')
  props.search.prepare()
  dialog.value!.showModal()
  if (swallowSlash) {
    const done = () => { swallowSlash = false }
    window.addEventListener('keyup', done, { once: true })
    window.setTimeout(done, 160)
  }
  requestAnimationFrame(() => {
    shown.value = true
    input.value?.focus()
  })
})
</script>

<template>
  <dialog ref="dialog" class="palette" :class="{ shown }" aria-label="快速跳转与搜索" @cancel.prevent="close" @close="emit('close')" @pointerdown.self="close">
    <div class="box" @keydown="onKeydown">
      <div class="flex items-center gap-2.5 border-b border-line px-4 py-3">
        <AppIcon name="search" class="size-[1.125rem] shrink-0 text-mute" />
        <input
          ref="input"
          v-model="query"
          type="text"
          autocomplete="off"
          spellcheck="false"
          aria-label="搜索全部笔记或快捷操作"
          placeholder="搜索笔记、切换专注模式或视图…"
          class="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-mute"
          @beforeinput="onBeforeInput"
        >
        <button
          v-if="query"
          type="button"
          aria-label="清空输入"
          class="grid size-6 shrink-0 place-items-center rounded-full text-mute transition-colors hover:bg-hover hover:text-ink"
          @click="query = ''; input?.focus()"
        >
          <AppIcon name="close" class="size-3.5" />
        </button>
        <kbd v-else class="rounded-md border border-line px-1.5 py-0.5 font-mono text-[.6875rem] leading-none text-mute">Esc</kbd>
      </div>

      <div ref="list" class="thin-scroll max-h-[min(25rem,56dvh)] p-2">
        <template v-if="grouped.length">
          <section v-for="(section, sIdx) in grouped" :key="section.name" :class="{ 'mt-2.5': sIdx > 0 }">
            <p class="px-2.5 py-1 text-[.75rem] text-mute">{{ section.name }}</p>
            <ul>
              <li v-for="{ item, index } in section.rows" :key="item.id">
                <button
                  type="button"
                  :data-active="active === index ? '' : undefined"
                  class="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors duration-75"
                  :class="active === index ? 'bg-hover text-ink' : 'text-ink/85 hover:bg-hover/60'"
                  @pointermove="active = index"
                  @click="runItem(item)"
                >
                  <i v-if="item.color" class="size-2 shrink-0 rounded-full" :style="{ background: item.color }" aria-hidden="true" />
                  <span class="min-w-0 flex-1">
                    <span class="flex items-center gap-1.5 text-[.9375rem] font-medium">
                      <span class="truncate"><MarkText :text="item.title" :query="searching ? query : undefined" /></span>
                      <PrivateMark v-if="item.isPrivate" />
                    </span>
                    <span v-if="item.subtitle" class="mt-0.5 block truncate text-[.8125rem] text-mute">
                      <MarkText :text="item.subtitle" :query="searching ? query : undefined" />
                    </span>
                  </span>
                  <span v-if="item.meta" class="max-w-36 shrink-0 truncate text-[.75rem] text-mute tabular-nums">{{ item.meta }}</span>
                  <kbd v-else-if="item.shortcut" class="shrink-0 rounded-md border border-line px-1.5 py-0.5 font-mono text-[.6875rem] leading-none text-mute">{{ item.shortcut }}</kbd>
                </button>
              </li>
            </ul>
          </section>
        </template>
        <p v-else class="px-3 py-8 text-center text-[.9375rem] text-mute">{{ message || '没有匹配的笔记' }}</p>
      </div>

      <div class="flex items-center justify-between border-t border-line px-4 py-2 text-[.75rem] text-mute">
        <span>↑↓ 选择 · ↵ 打开</span>
        <span v-if="searching && results.length" class="tabular-nums">共 {{ results.length }} 篇</span>
        <span v-else>Ctrl+\ 专注阅读</span>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.palette {
  width: min(36rem, 100vw - 2rem);
  margin: 12dvh auto auto;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: 1.125rem;
  background: var(--panel);
  color: var(--ink);
  box-shadow: 0 1.5rem 4rem rgb(10 14 31 / .2);
  opacity: 0;
  transform: translateY(-.5rem) scale(.985);
  transition: opacity .14s ease-out, transform .2s var(--ease-snappy);
}
:global(.dark) .palette {
  border-color: color-mix(in srgb, var(--track) 65%, var(--line));
  box-shadow: 0 1.75rem 4.5rem rgb(0 0 0 / .62);
}
.palette::backdrop { background: rgb(10 14 31 / .42); opacity: 0; transition: opacity .14s; }
:global(.dark) .palette::backdrop { background: rgb(0 0 0 / .58); }
.shown, .shown::backdrop { opacity: 1; }
.shown { transform: none; }
</style>

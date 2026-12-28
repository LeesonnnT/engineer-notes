<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { NuxtPage } from '#components'
import { navigateTo, useAsyncData, useRoute } from '#imports'
import type { LayoutMode } from '~/core/ports'
import { groupsAround, knowledgeGaps, topicOutline } from '~/core/queries'
import { isFinished } from '~/core/readings'
import LockButton from '~/features/lock/LockButton.vue'
import BackButton from '~/features/reader/BackButton.vue'
import DomainRail from '~/features/reader/DomainRail.vue'
import NoteList from '~/features/reader/NoteList.vue'
import type { NoteGroup } from '~/features/reader/NoteList.vue'
import ReaderShell from '~/features/reader/ReaderShell.vue'
import { provideReaderLayout } from '~/features/reader/layout'
import { createTrail, provideTrail, stepsOf } from '~/features/reader/trail'
import QuickPalette from '~/features/search/QuickPalette.vue'
import { useNoteSearch } from '~/features/search/useNoteSearch'
import { useServices } from '~/services'
import AppIcon from '~/ui/AppIcon.vue'
import AppLink from '~/ui/AppLink.vue'
import BrandMark from '~/ui/BrandMark.vue'
import SearchField from '~/ui/SearchField.vue'
import ThemeToggle from '~/ui/ThemeToggle.vue'
import type { IconName } from '~/ui/icons'

const { catalog, search, lock, readings, later, wants, prefs } = useServices()
const route = useRoute()
const { data } = await useAsyncData('catalog', () => catalog.load())
const index = computed(() => data.value ?? { domains: [], notes: {} })
const { query, active: searching, results, message } = useNoteSearch(search, () => index.value)

const slug = computed(() => String(route.params.slug ?? ''))
const note = computed(() => index.value.notes[slug.value])
const domainOf = (id: string) => index.value.domains.find(d => d.id === id)
const isUtilityPage = computed(() => ['/notes', '/notes/recent', '/notes/gaps'].includes(route.path.replace(/\/$/, '')))

const trail = createTrail(readings)
provideTrail(trail)
const steps = computed(() => stepsOf(trail, index.value.notes))

const shown = ref(note.value?.home.domain ?? index.value.domains.find(d => d.place === 'layer')?.id ?? '')
// 打开别的领域的笔记时，列表跟过去；这篇也关联在当前领域里，就留在原地。
watch(note, (next) => {
  if (!next) return
  const listed = domainOf(shown.value)?.topics.some(t => t.notes.includes(next.slug))
  if (!listed) shown.value = next.home.domain
})

const accent = computed(() => domainOf(note.value?.home.domain ?? shown.value)?.color ?? 'var(--mute)')

// 桌面端三态布局（full 完整三栏 / rail 60px 图标窄轨 / focus 纯专注）、右侧大纲开关、专注浮层与全局命令面板
const mode = ref<LayoutMode>('full')
const outline = ref(true)
const lastExpandedMode = ref<'full' | 'rail'>('full')
const peeking = ref(false)
const paletteOpen = ref(false)
const paletteFromSlash = ref(false)
const searchScope = ref<'all' | 'domain'>('all')
const isWide = ref(true)

/** 仅桌面端且未在浮层展开时，图标窄轨启用紧凑图标形态。 */
const compactRail = computed(() => isWide.value && mode.value === 'rail' && !peeking.value)

function openPalette(fromSlash = false) {
  paletteFromSlash.value = fromSlash
  paletteOpen.value = true
}

function setMode(next: LayoutMode) {
  if (next !== 'focus') lastExpandedMode.value = next
  mode.value = next
  prefs.save({ mode: next })
}
function toggleFocus() {
  setMode(mode.value === 'focus' ? lastExpandedMode.value : 'focus')
}
function toggleRail() {
  setMode(mode.value === 'rail' ? 'full' : 'rail')
}
function toggleOutline() {
  outline.value = !outline.value
  prefs.save({ outline: outline.value })
}
function toggleTheme() {
  const dark = document.documentElement.classList.toggle('dark')
  try { localStorage.setItem('theme', dark ? 'dark' : 'light') }
  catch { /* 浏览器禁用了存储，这次有效就行 */ }
}

provideReaderLayout({
  mode,
  outline,
  peeking,
  setMode,
  toggleFocus,
  toggleRail,
  toggleOutline,
  openPeek: () => { peeking.value = true },
  closePeek: () => { peeking.value = false },
  openPalette: () => openPalette(false),
})

const scopedResults = computed(() =>
  searchScope.value === 'domain'
    ? results.value.filter(n => n.home.domain === shown.value)
    : results.value,
)

const groups = computed<NoteGroup[]>(() => {
  if (searching.value) {
    const list = scopedResults.value
    const rank = (g: NoteGroup) => list.indexOf(g.items[0]!.note!)
    return index.value.domains
      .map(d => ({ id: d.id, name: d.name, items: list.filter(n => n.home.domain === d.id).map(note => ({ key: note.slug, name: note.title, depth: 0, note, count: 0 })) }))
      .filter(g => g.items.length)
      .sort((a, b) => rank(a) - rank(b))
  }
  const domain = domainOf(shown.value)
  return (domain?.topics ?? []).map(t => ({ id: t.id, name: t.name, items: topicOutline(index.value, { domain: domain!.id, topic: t.id }) }))
})

const searchEmpty = computed(() =>
  searching.value && searchScope.value === 'domain' && results.value.length > 0 && !scopedResults.value.length
    ? `当前领域没有匹配结果，可切到「全部笔记」查看 ${results.value.length} 篇`
    : message.value,
)

const searchOrder = computed(() => searching.value ? groups.value.flatMap(g => g.items.map(i => i.note!)) : [])
const highlighted = ref(0)
watch(searchOrder, () => { highlighted.value = 0 })
const highlightedSlug = computed(() => searching.value ? searchOrder.value[highlighted.value]?.slug : undefined)

// 分组默认收起，打开一篇笔记时展开它所在的分组。换领域再回来，展开过的还在。
const opened = ref(new Set<string>())
const currentPathKeys = computed(() =>
  note.value ? new Set(groupsAround(topicOutline(index.value, note.value.home), note.value.slug)) : new Set<string>(),
)
watch(note, (next) => {
  if (next) groupsAround(topicOutline(index.value, next.home), next.slug).forEach(key => opened.value.add(key))
}, { immediate: true })
function toggle(key: string) {
  if (!opened.value.delete(key)) opened.value.add(key)
}

const currentDomainKeys = computed(() =>
  new Set(groups.value.flatMap(g => g.items.filter(i => i.count).map(i => i.key))),
)
const inCurrentDomain = computed(() => note.value?.home.domain === shown.value)
const canCollapse = computed(() =>
  !searching.value && [...currentDomainKeys.value].some(key => opened.value.has(key) && (!inCurrentDomain.value || !currentPathKeys.value.has(key))),
)
const canExpand = computed(() =>
  !searching.value && [...currentDomainKeys.value].some(key => !opened.value.has(key)),
)
const foldAction = computed<'expand' | 'collapse' | null>(() =>
  canCollapse.value ? 'collapse' : canExpand.value ? 'expand' : null,
)
const foldLabel = computed(() =>
  foldAction.value === 'expand'
    ? '展开全部分组'
    : inCurrentDomain.value ? '收起其他分组' : '收起全部分组',
)
const canLocate = computed(() => !!note.value && !searching.value)

function toggleFoldAll() {
  if (foldAction.value === 'collapse') {
    for (const key of currentDomainKeys.value) {
      if (!inCurrentDomain.value || !currentPathKeys.value.has(key)) opened.value.delete(key)
    }
  }
  else if (foldAction.value === 'expand') {
    for (const key of currentDomainKeys.value) opened.value.add(key)
  }
}

const noteList = ref<InstanceType<typeof NoteList>>()
async function locateCurrent() {
  if (!note.value) return
  query.value = ''
  shown.value = note.value.home.domain
  currentPathKeys.value.forEach(key => opened.value.add(key))
  await nextTick()
  noteList.value?.reveal()
  window.setTimeout(() => noteList.value?.reveal(), 280)
}

// 记录在浏览器里，生成网页时还没有。
const mounted = ref(false)
let wideQuery: MediaQueryList | undefined
const syncWide = () => { isWide.value = wideQuery?.matches ?? true }
onMounted(() => {
  mounted.value = true
  wideQuery = matchMedia('(min-width: 56rem)')
  syncWide()
  wideQuery.addEventListener('change', syncWide)
  const saved = prefs.read()
  mode.value = saved.mode
  outline.value = saved.outline
  if (saved.mode !== 'focus') lastExpandedMode.value = saved.mode
})
onBeforeUnmount(() => wideQuery?.removeEventListener('change', syncWide))

const laterSlugs = computed(() => new Set(mounted.value ? later.list().map(i => i.slug) : []))
const unfinishedSlugs = computed(() => new Set(
  mounted.value ? readings.list().filter(v => v.place && !isFinished(v)).map(v => v.slug) : [],
))
const waiting = computed(() => mounted.value ? later.list().filter(i => index.value.notes[i.slug]).length : 0)
const missing = computed(() => knowledgeGaps(index.value, mounted.value ? wants.list() : []).filter(g => !g.known).length)
const hasGaps = computed(() => !lock || lock.isOpen)

interface FooterLink {
  to: string
  name: string
  icon: IconName
  count: number
  unit: string
}
const lists = computed<FooterLink[]>(() => [
  // 有些知识的笔记需要解锁，没解锁时缺口不准，先不放出来。
  ...(hasGaps.value ? [{ to: '/notes/gaps', name: '待补知识', icon: 'gaps' as const, count: missing.value, unit: '条' }] : []),
  { to: '/notes/recent', name: '接着看', icon: 'bookmark' as const, count: waiting.value, unit: '篇稍后再看' },
  { to: '/notes', name: '最近更新', icon: 'updates' as const, count: 0, unit: '' },
])
const shell = ref<InstanceType<typeof ReaderShell>>()
const searchField = ref<InstanceType<typeof SearchField>>()

function select(id: string) {
  shown.value = id
  query.value = ''
}
function move(delta: -1 | 1) {
  const total = searchOrder.value.length
  if (!total) return
  highlighted.value = (highlighted.value + delta + total) % total
}
function openHighlighted() {
  const target = searchOrder.value[highlighted.value] ?? searchOrder.value[0]
  if (!searching.value || !target) return
  navigateTo(`/notes/${target.slug}`)
  shell.value?.hide()
  peeking.value = false
}

async function onGlobalKey(event: KeyboardEvent) {
  if (document.querySelector('dialog[open]')) return
  const el = document.activeElement as HTMLElement | null
  const typing = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)
  const isCmdK = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k'
  const isToggleFocus = ((event.metaKey || event.ctrlKey) && event.key === '\\')
    || (event.key === '[' && !event.metaKey && !event.ctrlKey && !event.altKey && !typing)
  const isSlash = event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey && !typing

  if (isToggleFocus && !matchMedia('(width < 56rem)').matches) {
    event.preventDefault()
    toggleFocus()
    return
  }
  if (isCmdK) {
    event.preventDefault()
    openPalette(false)
    return
  }
  if (!isSlash) return
  event.preventDefault()
  if (matchMedia('(width < 56rem)').matches) {
    await shell.value?.show()
    await nextTick()
    searchField.value?.focus(true)
    return
  }
  if (mode.value === 'focus' && !peeking.value) {
    openPalette(true)
    return
  }
  searchField.value?.focus(true)
}
onMounted(() => window.addEventListener('keydown', onGlobalKey, { capture: true }))
onBeforeUnmount(() => window.removeEventListener('keydown', onGlobalKey, { capture: true }))
</script>

<template>
  <ReaderShell
    ref="shell"
    v-model:peeking="peeking"
    :mode="mode"
    class="text-[.9375rem]"
    :style="{ '--accent': accent }"
  >
    <template #brand>
      <BackButton v-if="steps.length" :steps="steps" class="-ml-3" @back="trail.back" />
      <AppLink v-else to="/" class="inline-flex items-center gap-2 text-[1.0625rem] font-semibold">
        <BrandMark class="size-5 shrink-0" />
        <span>工程师手记</span>
      </AppLink>
    </template>
    <template #actions><ThemeToggle /></template>

    <template #corner>
      <button
        v-if="mode === 'focus'"
        type="button"
        class="inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[.8125rem] text-mute transition-[background-color,color,transform] duration-100 hover:bg-hover hover:text-ink active:scale-95"
        aria-label="快速跳转与搜索"
        data-tip="快速搜索与命令"
        data-tip-key="Ctrl+K"
        data-tip-side="bottom"
        @click="openPalette(false)"
      >
        <AppIcon name="search" class="size-4" />
        <kbd class="font-mono text-[.6875rem] opacity-75">⌘K</kbd>
      </button>
      <LockButton v-if="lock" :lock="lock" tip-side="bottom" class="!size-9" />
      <ThemeToggle tip-side="bottom" class="!size-9" />
    </template>

    <template #rail>
      <div class="flex min-h-0 w-full flex-1 flex-col" :class="compactRail ? 'items-center' : ''">
        <!-- 顶部品牌区：宽轨显示菱形徽标 + 站点名，60px 窄轨严格居中只留菱形徽标 -->
        <AppLink
          to="/"
          :aria-label="compactRail ? '工程师手记 · 首页' : undefined"
          :data-tip="compactRail ? '工程师手记 · 首页' : undefined"
          :data-tip-side="compactRail ? 'right' : undefined"
          class="mb-2.5 flex shrink-0 items-center rounded-[.625rem] transition-[background-color,transform] duration-100 hover:bg-hover/70 active:scale-[.98]"
          :class="[
            compactRail ? 'mx-auto size-10 justify-center' : 'h-9 w-full gap-2.5 px-2.5 text-[1.0625rem] font-semibold',
            { 'max-wide:hidden': !steps.length },
          ]"
        >
          <BrandMark class="size-5 shrink-0" />
          <span :class="compactRail ? 'sr-only' : 'truncate'">工程师手记</span>
        </AppLink>

        <!-- 中部领域列表：独立滚动，保证底部 Footer 始终固定沉底 -->
        <div
          class="min-h-0 w-full flex-1"
          :class="compactRail ? 'rail-scroll-hidden' : 'thin-scroll'"
        >
          <DomainRail
            :domains="index.domains"
            :active="searching ? '' : shown"
            :muted="isUtilityPage"
            :compact="compactRail"
            @select="select"
          />
        </div>

        <!-- 底部 Footer：严格分离「个人阅读视图」与「系统工具栏」 -->
        <div
          class="mt-2 flex w-full shrink-0 flex-col border-t border-line/70 pt-2 text-mute"
          :class="compactRail ? 'items-center gap-1' : 'gap-1.5'"
        >
          <!-- Layer 1：个人阅读视图（页面跳转） -->
          <div :class="compactRail ? 'flex w-full flex-col items-center gap-0.5' : 'space-y-0.5'">
            <AppLink
              v-for="link in lists"
              :key="link.to"
              :to="link.to"
              :aria-label="compactRail ? (link.count ? `${link.name}（${link.count} ${link.unit}）` : link.name) : undefined"
              :data-tip="compactRail ? (link.count ? `${link.name} · ${link.count}` : link.name) : undefined"
              :data-tip-side="compactRail ? 'right' : undefined"
              class="footer-link relative flex items-center rounded-lg transition-[background-color,color,transform] duration-120 hover:bg-hover/65 hover:text-ink active:scale-[.97]"
              :class="compactRail ? 'mx-auto size-10 justify-center' : 'h-8.5 w-full gap-2.5 px-2.5 text-[.875rem] max-wide:h-11'"
              :current="route.path.replace(/\/$/, '') === link.to"
            >
              <AppIcon :name="link.icon" class="shrink-0 opacity-75 transition-opacity" :class="compactRail ? 'size-[1.125rem]' : 'size-4'" />
              <span :class="compactRail ? 'sr-only' : 'truncate'">{{ link.name }}</span>
              <span
                v-if="link.count && !compactRail"
                class="ml-auto shrink-0 text-[.75rem] opacity-75 tabular-nums"
                :aria-label="`${link.count} ${link.unit}`"
              >{{ link.count }}</span>
              <span
                v-else-if="link.count && compactRail"
                class="pointer-events-none absolute top-0.5 right-0.5 grid min-w-4 place-items-center rounded-full bg-hover px-1 text-[.625rem] leading-4 font-semibold text-ink ring-2 ring-ground tabular-nums"
                aria-hidden="true"
              >{{ link.count > 99 ? '99+' : link.count }}</span>
            </AppLink>
          </div>

          <!-- Layer 2：系统控制栏（宽轨左侧放主题/锁、右下角放双折收拢；60px 窄轨严格居中竖排） -->
          <div
            class="border-t border-line/70 pt-1.5"
            :class="compactRail
              ? 'flex w-full flex-col items-center gap-0.5'
              : 'flex w-full items-center gap-1 px-0.5 max-wide:justify-end'"
          >
            <ThemeToggle
              compact
              :tip-side="compactRail ? 'right' : 'top'"
              class="max-wide:hidden"
              :class="compactRail ? '!size-10' : ''"
            />
            <LockButton
              v-if="lock"
              :lock="lock"
              compact
              :tip-side="compactRail ? 'right' : 'top'"
              :class="compactRail ? '!size-10' : 'max-wide:!size-11'"
            />
            <button
              type="button"
              class="grid shrink-0 place-items-center rounded-[.625rem] transition-[background-color,color,transform] duration-100 hover:bg-hover hover:text-ink active:scale-95 max-wide:hidden"
              :class="compactRail ? 'size-10' : 'ml-auto size-9'"
              :aria-label="compactRail ? '展开完整领域栏' : '收拢为图标窄轨'"
              :data-tip="compactRail ? '展开领域栏' : '收拢为图标窄轨'"
              :data-tip-side="compactRail ? 'right' : 'top'"
              @click="toggleRail"
            >
              <AppIcon :name="compactRail ? 'rail-expand' : 'rail-collapse'" class="size-[1.125rem]" />
            </button>
          </div>
        </div>
      </div>
    </template>

    <template #list>
      <SearchField ref="searchField" v-model="query" placeholder="搜索全部笔记" shortcut="/" class="mx-3 mt-4 shrink-0 rounded-xl bg-panel dark:bg-well" @focus="search.prepare()" @move="move" @submit="openHighlighted" />
      <div v-if="searching" class="mx-3 mt-2 flex shrink-0 items-center gap-1 text-[.75rem]" role="group" aria-label="搜索范围">
        <button
          type="button"
          :aria-pressed="searchScope === 'all'"
          class="h-7 rounded-full px-2.5 text-mute transition-colors hover:bg-hover hover:text-ink aria-pressed:bg-ink aria-pressed:text-on-ink"
          @click="searchScope = 'all'"
        >全部笔记</button>
        <button
          type="button"
          :aria-pressed="searchScope === 'domain'"
          class="h-7 max-w-36 truncate rounded-full px-2.5 text-mute transition-colors hover:bg-hover hover:text-ink aria-pressed:bg-ink aria-pressed:text-on-ink"
          @click="searchScope = 'domain'"
        >仅{{ domainOf(shown)?.name ?? '当前领域' }}</button>
      </div>
      <Transition name="list-swap" mode="out-in">
        <div :key="searching ? `search:${searchScope}` : shown" data-catalog class="thin-scroll min-h-0 flex-1 px-3 pb-6">
          <NoteList
            ref="noteList"
            :title="searching ? '搜索结果' : domainOf(shown)?.name ?? ''"
            :groups="groups"
            :current="slug"
            :opened="opened"
            :empty="searchEmpty"
            :query="searching ? query : undefined"
            :highlighted="highlightedSlug"
            :can-locate="canLocate"
            :fold-action="foldAction"
            :fold-label="foldLabel"
            :later-slugs="laterSlugs"
            :unfinished-slugs="unfinishedSlugs"
            @toggle="toggle"
            @locate="locateCurrent"
            @toggle-fold-all="toggleFoldAll"
          />
        </div>
      </Transition>
    </template>

    <NuxtPage :page-key="r => r.path" :transition="{ name: 'page-swap', mode: 'out-in' }" />

    <Teleport v-if="paletteOpen" to="body">
      <QuickPalette
        :index="index"
        :search="search"
        :readings="readings"
        :later="later"
        :has-gaps="hasGaps"
        :mode="mode"
        :outline="outline"
        :from-slash="paletteFromSlash"
        @close="paletteOpen = false"
        @open-note="(s, hash) => navigateTo(`/notes/${s}${hash ?? ''}`)"
        @navigate="to => navigateTo(to)"
        @set-mode="setMode"
        @toggle-outline="toggleOutline"
        @toggle-theme="toggleTheme"
      />
    </Teleport>
  </ReaderShell>
</template>

<style scoped>
.rail-scroll-hidden {
  overflow-y: auto;
  scrollbar-width: none;
}
.rail-scroll-hidden::-webkit-scrollbar {
  display: none;
}
.footer-link:hover :deep(.app-icon),
.footer-link[aria-current] :deep(.app-icon) {
  opacity: 1;
}
.footer-link[aria-current] {
  background: color-mix(in srgb, var(--ink) 6.5%, transparent);
  color: var(--ink);
  font-weight: 500;
}
:global(.dark) .footer-link[aria-current] {
  background: rgb(255 255 255 / .085);
}
</style>

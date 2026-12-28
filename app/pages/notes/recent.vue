<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useAsyncData, useHead } from '#imports'
import type { Later, SyncState, Visit } from '~/core/ports'
import { topicNames } from '~/core/queries'
import { isFinished } from '~/core/readings'
import { useTrail } from '~/features/reader/trail'
import { useServices } from '~/services'
import AppLink from '~/ui/AppLink.vue'
import PrivateMark from '~/ui/PrivateMark.vue'

const { catalog, lock, readings, later, sync } = useServices()
const { data } = await useAsyncData('catalog', () => catalog.load())
const trail = useTrail()
useHead({ title: '接着看 - 工程师手记' })

const WHERE: Record<SyncState, string> = {
  off: '记录只存在这个浏览器里。',
  starting: '正在和其他设备同步。',
  ok: '几台设备的记录已经同步。',
  offline: '现在连不上 GitHub，记录先存在这台设备上，连上后自动补。',
  denied: '同步用的令牌失效了，要换一个新的。记录先存在这台设备上。',
}
const where = computed(() => sync.isOffered && lock && !lock.isOpen ? '记录只存在这个浏览器里，解锁后才会同步到其他设备。' : WHERE[sync.state])
const syncDot = computed(() => {
  if (sync.isOffered && lock && !lock.isOpen) return 'bg-track'
  return {
    off: 'bg-track',
    starting: 'bg-amber-500 animate-pulse',
    ok: 'bg-emerald-500',
    offline: 'bg-amber-500',
    denied: 'bg-rose-500',
  }[sync.state]
})

/** 记录在浏览器里，生成网页时还没有。 */
const mounted = ref(false)
onMounted(() => { mounted.value = true })
const noteOf = (slug: string) => data.value?.notes[slug]

/** 刚划掉的留在原位，划错了能放回去；离开这一页再清走。 */
const listed = ref<Later[]>([])
watch(() => mounted.value ? later.list() : [], (waiting) => {
  const finished = listed.value.filter(i => !waiting.some(w => w.slug === i.slug)).map(i => ({ ...i, done: true }))
  listed.value = [...waiting, ...finished].sort((a, b) => b.added - a.added)
}, { immediate: true })
function drop(slug: string) {
  listed.value = listed.value.filter(i => i.slug !== slug)
  later.remove(slug)
}
const waiting = computed(() => listed.value.flatMap((item) => {
  const note = noteOf(item.slug)
  return note ? [{ item, note, from: item.from && noteOf(item.from)?.title, visit: visits.value.find(v => v.visit.slug === item.slug)?.visit }] : []
}))

const visits = computed(() => (mounted.value ? readings.list() : []).flatMap((visit) => {
  const note = noteOf(visit.slug)
  return note ? [{ note, visit }] : []
}))
/** 上面列了的不再列一遍。没读完的直接看得到，其他的收起来。 */
const groups = computed(() => {
  const rest = visits.value.filter(({ visit }) => !listed.value.some(i => i.slug === visit.slug))
  const isHalfway = ({ visit }: { visit: Visit }) => !!visit.place && !isFinished(visit)
  return [
    { name: '没读完', folded: false, items: rest.filter(isHalfway) },
    { name: '其他看过的', folded: true, items: rest.filter(v => !isHalfway(v)) },
  ].filter(g => g.items.length)
})
const progressOf = (visit?: Visit) => !visit ? '' : isFinished(visit) ? '读完了' : visit.place ? `读到 ${Math.max(1, visit.progress)}%` : ''
const barOf = (visit?: Visit) => visit?.place && !isFinished(visit) ? Math.max(2, Math.min(100, visit.progress)) : 0
function dayOf({ at }: Visit): string {
  const daysAgo = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 86_400_000)
  return ['今天', '昨天'][daysAgo] ?? new Date(at).toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })
}
</script>

<template>
  <div class="px-[clamp(1.25rem,4vw,3.5rem)] pt-11 pb-16 max-wide:pt-7 wide:thin-scroll wide:h-full">
    <div class="mx-auto max-w-[45rem]">
      <h1 class="text-[clamp(1.875rem,4vw,2.5rem)] leading-[1.25] font-semibold tracking-[-.01em]">接着看</h1>
      <p data-catalog class="mt-2 flex items-center gap-2 text-mute">
        <span class="size-2 shrink-0 rounded-full" :class="syncDot" aria-hidden="true" />
        <span>{{ where }}</span>
      </p>
      <div data-catalog>
        <section class="mt-7">
          <h2 class="text-[.8125rem] text-mute">稍后再看</h2>
          <ul v-if="waiting.length" class="mt-1 -mx-4">
            <li v-for="{ item, note, from, visit } in waiting" :key="note.slug" class="group relative">
              <AppLink :to="`/notes/${note.slug}${item.hash}`" class="block rounded-xl py-3 pr-32 pl-4 transition-colors hover:bg-hover" @click.exact="item.hash || trail.resume(note.slug)">
                <span class="flex items-center gap-2 text-[1.0625rem] font-medium" :class="{ 'text-mute line-through': item.done }">{{ note.title }}<PrivateMark v-if="note.isPrivate" /></span>
                <span class="mt-0.5 flex gap-x-4 text-[.875rem] text-mute">
                  <span class="min-w-0 truncate">{{ from ? `在《${from}》里看到` : topicNames(data!, note.home).join(' / ') }}</span>
                  <span v-if="visit?.place" class="shrink-0 tabular-nums">{{ progressOf(visit) }}</span>
                </span>
                <span v-if="barOf(visit) && !item.done" class="mt-2 block h-[2.5px] max-w-44 overflow-hidden rounded-full bg-line" aria-hidden="true">
                  <span class="block h-full rounded-full bg-ink/60" :style="{ width: `${barOf(visit)}%` }" />
                </span>
              </AppLink>
              <div class="absolute inset-y-0 right-1.5 flex items-center gap-0.5">
                <button type="button" class="h-9 rounded-full px-3 text-[.875rem] text-mute transition-colors hover:bg-track hover:text-ink max-wide:h-11" @click="item.done ? later.restore(note.slug) : later.finish(note.slug)">{{ item.done ? '放回去' : '看完了' }}</button>
                <button v-if="!item.done" type="button" aria-label="从稍后再看移除" title="移除" class="grid size-8 place-items-center rounded-full text-mute opacity-0 transition-opacity hover:bg-track hover:text-ink group-hover:opacity-100 focus-visible:opacity-100 max-wide:size-10 max-wide:opacity-100" @click="drop(note.slug)">
                  <svg class="size-3.5" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" /></svg>
                </button>
              </div>
            </li>
          </ul>
          <p v-else-if="mounted" class="mt-2">碰到一时没空看的，点文章标题下面或链接预览里的「稍后再看」，就会列在这里。</p>
        </section>
        <component :is="group.folded ? 'details' : 'section'" v-for="group in groups" :key="group.name" class="mt-7">
          <component :is="group.folded ? 'summary' : 'h2'" class="text-mute" :class="group.folded ? '-mx-3 w-fit cursor-pointer rounded-[.5625rem] px-3 py-2 transition-colors hover:bg-hover hover:text-ink' : 'text-[.8125rem]'">{{ group.folded ? `${group.name} ${group.items.length} 篇` : group.name }}</component>
          <ul class="mt-1 -mx-4">
            <li v-for="{ note, visit } in group.items" :key="note.slug">
              <AppLink :to="`/notes/${note.slug}`" class="block rounded-xl px-4 py-3 transition-colors hover:bg-hover" @click.exact="trail.resume(note.slug)">
                <span class="flex items-center gap-2 text-[1.0625rem] font-medium">{{ note.title }}<PrivateMark v-if="note.isPrivate" /></span>
                <span class="mt-0.5 flex gap-x-4 text-[.875rem] text-mute">
                  <span class="min-w-0 truncate">{{ topicNames(data!, note.home).join(' / ') }}</span>
                  <span class="shrink-0 tabular-nums">{{ progressOf(visit) }}</span>
                  <span class="ml-auto shrink-0 tabular-nums">{{ dayOf(visit) }}</span>
                </span>
                <span v-if="barOf(visit)" class="mt-2 block h-[2.5px] max-w-44 overflow-hidden rounded-full bg-line" aria-hidden="true">
                  <span class="block h-full rounded-full bg-ink/60" :style="{ width: `${barOf(visit)}%` }" />
                </span>
              </AppLink>
            </li>
          </ul>
        </component>
      </div>
    </div>
  </div>
</template>

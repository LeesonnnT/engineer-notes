<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useAsyncData, useHead } from '#imports'
import type { Later, SyncState, Visit } from '~/core/ports'
import { topicNames } from '~/core/queries'
import { useTrail } from '~/features/reader/trail'
import { useServices } from '~/services'
import AppLink from '~/ui/AppLink.vue'
import PrivateMark from '~/ui/PrivateMark.vue'

const { catalog, readings, later, sync } = useServices()
const { data } = await useAsyncData('catalog', () => catalog.load())
const trail = useTrail()
useHead({ title: '接着看 - 工程师手记' })

const WHERE: Record<SyncState, string> = {
  off: '记录只存在这个浏览器里。',
  ok: '几台设备的记录已经同步。',
  offline: '现在连不上 GitHub，记录先存在这台设备上，连上后自动补。',
  denied: '同步用的令牌失效了，要换一个新的。记录先存在这台设备上。',
}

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
const waiting = computed(() => listed.value.flatMap((item) => {
  const note = noteOf(item.slug)
  return note ? [{ item, note, from: item.from && noteOf(item.from)?.title }] : []
}))

const groups = computed(() => {
  const today = new Date().setHours(0, 0, 0, 0)
  const yesterday = new Date(today).setDate(new Date(today).getDate() - 1)
  const items = (mounted.value ? readings.list() : []).flatMap((visit) => {
    const note = noteOf(visit.slug)
    return note ? [{ note, visit, day: visit.at >= today ? '今天看过' : visit.at >= yesterday ? '昨天看过' : '更早看过' }] : []
  })
  return ['今天看过', '昨天看过', '更早看过'].map(day => ({ day, items: items.filter(i => i.day === day) })).filter(g => g.items.length)
})
const progressOf = ({ place, progress }: Visit) => !place ? '' : progress >= 97 ? '读完了' : `读到 ${Math.max(1, progress)}%`
</script>

<template>
  <div class="px-[clamp(1.25rem,4vw,3.5rem)] pt-11 pb-16 max-wide:pt-7 wide:thin-scroll wide:h-full">
    <div class="mx-auto max-w-[45rem]">
      <h1 class="text-[clamp(1.875rem,4vw,2.5rem)] leading-[1.25] font-semibold tracking-[-.01em]">接着看</h1>
      <p class="mt-2 text-mute">{{ WHERE[sync.state] }}</p>
      <div data-catalog>
        <section class="mt-7">
          <h2 class="text-[.8125rem] text-mute">稍后再看</h2>
          <ul v-if="waiting.length" class="mt-1 -mx-4">
            <li v-for="{ item, note, from } in waiting" :key="note.slug" class="relative">
              <AppLink :to="`/notes/${note.slug}${item.hash}`" class="block rounded-xl py-3 pr-24 pl-4 transition-colors hover:bg-hover" @click.exact="item.hash || trail.resume(note.slug)">
                <span class="flex items-center gap-2 text-[1.0625rem] font-medium" :class="{ 'text-mute line-through': item.done }">{{ note.title }}<PrivateMark v-if="note.isPrivate" /></span>
                <span class="mt-0.5 block truncate text-[.875rem] text-mute">{{ from ? `在《${from}》里看到` : topicNames(data!, note.home).join(' / ') }}</span>
              </AppLink>
              <button type="button" class="absolute inset-y-0 right-1.5 my-auto h-9 rounded-full px-3 text-[.875rem] text-mute transition-colors hover:bg-track hover:text-ink max-wide:h-11" @click="item.done ? later.restore(note.slug) : later.finish(note.slug)">{{ item.done ? '放回去' : '看完了' }}</button>
            </li>
          </ul>
          <p v-else-if="mounted" class="mt-2">碰到一时没空看的，点文章标题下面或链接预览里的「稍后再看」，就会列在这里。</p>
        </section>
        <section v-for="group in groups" :key="group.day" class="mt-7">
          <h2 class="text-[.8125rem] text-mute">{{ group.day }}</h2>
          <ul class="mt-1 -mx-4">
            <li v-for="{ note, visit } in group.items" :key="note.slug">
              <AppLink :to="`/notes/${note.slug}`" class="block rounded-xl px-4 py-3 transition-colors hover:bg-hover" @click.exact="trail.resume(note.slug)">
                <span class="flex items-center gap-2 text-[1.0625rem] font-medium">{{ note.title }}<PrivateMark v-if="note.isPrivate" /></span>
                <span class="mt-0.5 flex gap-x-4 text-[.875rem] text-mute">
                  <span class="min-w-0 truncate">{{ topicNames(data!, note.home).join(' / ') }}</span>
                  <span class="shrink-0 tabular-nums">{{ progressOf(visit) }}</span>
                </span>
              </AppLink>
            </li>
          </ul>
        </section>
      </div>
    </div>
  </div>
</template>

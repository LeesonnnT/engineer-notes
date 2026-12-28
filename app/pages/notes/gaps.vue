<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useAsyncData, useHead } from '#imports'
import { knowledgeGaps, topicNames } from '~/core/queries'
import type { Gap } from '~/core/queries'
import LayoutToggle from '~/features/reader/LayoutToggle.vue'
import { useServices } from '~/services'
import AppIcon from '~/ui/AppIcon.vue'
import AppLink from '~/ui/AppLink.vue'
import FoldSection from '~/ui/FoldSection.vue'

const { catalog, lock, wants } = useServices()
const { data } = await useAsyncData('catalog', () => catalog.load())
useHead({ title: '待补知识 - 工程师手记' })

/** 记录在浏览器里，生成网页时还没有。 */
const mounted = ref(false)
onMounted(() => { mounted.value = true })
const gaps = computed(() => data.value ? knowledgeGaps(data.value, mounted.value ? wants.list() : []) : [])

/** 刚点了「懂了」的留在原位，点错了能放回去；离开这一页再收到最下面。 */
const settled = ref(new Set<string>())
function settle(name: string) {
  settled.value.add(name)
  wants.finish(name)
}
const listed = computed(() => gaps.value.filter(g => !g.known || settled.value.has(g.name)))
const known = computed(() => gaps.value.filter(g => g.known && !settled.value.has(g.name)))

const mine = computed(() => listed.value.filter(g => !g.neededBy.length))
/** 按学科分开，靠它的内容最多的学科在前；没写明学科的放最后。 */
const groups = computed(() => {
  const found = new Map<string, Gap[]>()
  for (const gap of listed.value.filter(g => g.neededBy.length)) {
    const name = gap.place ? topicNames(data.value!, gap.place).join(' / ') : ''
    found.set(name, [...(found.get(name) ?? []), gap])
  }
  return [...found].sort(([a], [b]) => Number(!a) - Number(!b)).map(([name, gaps]) => ({ name: name || '还没分类', gaps, removable: false }))
})
const sections = computed(() => [
  ...(mine.value.length ? [{ name: '自己记下的', gaps: mine.value, removable: true }] : []),
  ...groups.value,
])
function remove(name: string) {
  settled.value.delete(name)
  wants.remove(name)
}
/** 每条下面列出从哪来：哪些笔记要先懂它，自己又是在哪篇里碰到的。 */
const sourcesOf = ({ neededBy, seen }: Gap) => [
  ...neededBy.map(({ note, why }) => ({ to: `/notes/${note.slug}`, title: note.title, text: why })),
  ...(seen?.note ? [{ to: `/notes/${seen.note.slug}${seen.hash}`, title: seen.note.title, text: '读到这里时记下的' }] : []),
]
</script>

<template>
  <div class="px-[clamp(1.25rem,4vw,3.5rem)] pt-11 pb-16 max-wide:pt-7 wide:thin-scroll wide:h-full wide:pt-2.5">
    <div class="mx-auto max-w-[45rem]">
      <div class="mb-2 -ml-2 hidden h-9 items-center wide:flex"><LayoutToggle /></div>
      <div class="flex items-baseline gap-3">
        <h1 class="text-[clamp(1.875rem,4vw,2.5rem)] leading-[1.25] font-semibold tracking-[-.01em]">待补知识</h1>
        <span v-if="(!lock || lock.isOpen) && listed.length" class="text-[.875rem] text-mute tabular-nums">{{ listed.filter(g => !g.known).length }} 条</span>
      </div>
      <p v-if="lock && !lock.isOpen" class="mt-2 text-mute">解锁后才能看。有些知识的笔记需要解锁，现在列出来不准。</p>
      <template v-else>
        <p class="mt-2 text-mute">这些知识还没有笔记。写好同名的笔记，它就会从这里消失；弄明白了、不用单独写一篇的，点「懂了」。读文章时碰到不懂的词，选中它点「记为待补」也会收到这里。</p>
        <section v-for="group in sections" :key="group.name" class="mt-8">
          <h2 class="text-[.8125rem] text-mute">{{ group.name }}</h2>
          <article v-for="gap in group.gaps" :key="gap.name" class="group mt-3 border-b border-line/65 pb-4 last:border-b-0 last:pb-0">
            <div class="flex items-center gap-2.5">
              <h3 class="min-w-0 flex-1 text-[1.1875rem] font-semibold" :class="{ 'text-mute line-through': gap.known }">{{ gap.name }}</h3>
              <span v-if="gap.reach" class="shrink-0 text-[.8125rem] text-mute tabular-nums">后面 {{ gap.reach }} 篇靠它</span>
              <button type="button" class="h-8 min-w-[4rem] shrink-0 rounded-full border border-line bg-well/70 px-3.5 text-center text-[.8125rem] text-ink/85 transition-[background-color,color,border-color,transform] duration-100 hover:border-track hover:bg-hover hover:text-ink active:scale-[.97] max-wide:h-10" @click="gap.known ? wants.restore(gap.name) : settle(gap.name)">{{ gap.known ? '放回去' : '懂了' }}</button>
              <button v-if="group.removable && !gap.known" type="button" aria-label="删除这条待补知识" data-tip="删除" data-tip-side="top" class="-mr-1 grid size-8 shrink-0 place-items-center rounded-full text-mute opacity-0 transition-[opacity,background-color,color,transform] duration-100 hover:bg-hover hover:text-ink active:scale-90 group-hover:opacity-100 focus-visible:opacity-100 max-wide:size-10 max-wide:opacity-100" @click="remove(gap.name)">
                <AppIcon name="close" class="size-3.5" />
              </button>
            </div>
            <ul class="mt-1 -mx-3">
              <li v-for="source in sourcesOf(gap)" :key="source.to">
                <AppLink :to="source.to" class="block rounded-[.5625rem] px-3 py-2 transition-colors hover:bg-hover">
                  {{ source.title }}<span class="block text-[.9375rem] text-mute">{{ source.text }}</span>
                </AppLink>
              </li>
            </ul>
          </article>
        </section>
        <div v-if="!sections.length && mounted" class="mt-8 rounded-2xl border border-line bg-well/50 px-5 py-4 text-mute">
          目前没有待补的知识。读文章时碰到不懂的词，选中它点「记为待补」，就会列在这里。
        </div>
        <FoldSection v-if="known.length" class="mt-8 -mx-3" :label="`已经懂了的 ${known.length} 条`">
          <ul class="mt-2 space-y-1.5 px-3">
            <li v-for="gap in known" :key="gap.name" class="flex items-center gap-3">
              <span class="min-w-0 flex-1">{{ gap.name }}</span>
              <button type="button" class="h-8 min-w-[4rem] shrink-0 rounded-full border border-line bg-well/70 px-3.5 text-center text-[.8125rem] text-ink/85 transition-[background-color,color,border-color,transform] duration-100 hover:border-track hover:bg-hover hover:text-ink active:scale-[.97] max-wide:h-10" @click="wants.restore(gap.name)">放回去</button>
            </li>
          </ul>
        </FoldSection>
      </template>
    </div>
  </div>
</template>

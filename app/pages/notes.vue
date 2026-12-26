<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { NuxtPage } from '#components'
import { navigateTo, useAsyncData, useRoute } from '#imports'
import { groupsAround, topicOutline } from '~/core/queries'
import LockButton from '~/features/lock/LockButton.vue'
import DomainRail from '~/features/reader/DomainRail.vue'
import ReaderShell from '~/features/reader/ReaderShell.vue'
import NoteList from '~/features/reader/NoteList.vue'
import type { NoteGroup } from '~/features/reader/NoteList.vue'
import { useNoteSearch } from '~/features/search/useNoteSearch'
import { useServices } from '~/services'
import AppLink from '~/ui/AppLink.vue'
import SearchField from '~/ui/SearchField.vue'
import ThemeToggle from '~/ui/ThemeToggle.vue'

const { catalog, search, lock } = useServices()
const route = useRoute()
const { data } = await useAsyncData('catalog', () => catalog.load())
const index = computed(() => data.value ?? { domains: [], notes: {} })
const { query, active: searching, results, message } = useNoteSearch(search, () => index.value)

const slug = computed(() => String(route.params.slug ?? ''))
const note = computed(() => index.value.notes[slug.value])
const domainOf = (id: string) => index.value.domains.find(d => d.id === id)

const shown = ref(note.value?.home.domain ?? index.value.domains.find(d => d.place === 'layer')?.id ?? '')
// 打开别的领域的笔记时，列表跟过去；这篇也关联在当前领域里，就留在原地。
watch(note, (next) => {
  if (!next) return
  const listed = domainOf(shown.value)?.topics.some(t => t.notes.includes(next.slug))
  if (!listed) shown.value = next.home.domain
})

const accent = computed(() => domainOf(note.value?.home.domain ?? shown.value)?.color ?? 'var(--mute)')

const groups = computed<NoteGroup[]>(() => {
  if (searching.value) {
    const rank = (g: NoteGroup) => results.value.indexOf(g.items[0]!.note!)
    return index.value.domains
      .map(d => ({ id: d.id, name: d.name, items: results.value.filter(n => n.home.domain === d.id).map(note => ({ key: note.slug, name: note.title, depth: 0, note, count: 0 })) }))
      .filter(g => g.items.length)
      .sort((a, b) => rank(a) - rank(b))
  }
  const domain = domainOf(shown.value)
  return (domain?.topics ?? []).map(t => ({ id: t.id, name: t.name, items: topicOutline(index.value, { domain: domain!.id, topic: t.id }) }))
})

// 分组默认收起，打开一篇笔记时展开它所在的分组。换领域再回来，展开过的还在。
const opened = ref(new Set<string>())
watch(note, (next) => {
  if (next) groupsAround(topicOutline(index.value, next.home), next.slug).forEach(key => opened.value.add(key))
}, { immediate: true })
function toggle(key: string) {
  if (!opened.value.delete(key)) opened.value.add(key)
}

const shell = ref<InstanceType<typeof ReaderShell>>()

function select(id: string) {
  shown.value = id
  query.value = ''
}
function openFirst() {
  const first = groups.value[0]?.items[0]?.note
  if (!searching.value || !first) return
  navigateTo(`/notes/${first.slug}`)
  shell.value?.hide()
}
</script>

<template>
  <ReaderShell ref="shell" class="text-[.9375rem]" :style="{ '--accent': accent }">
    <template #brand><AppLink to="/" class="text-[1.0625rem] font-semibold">工程师手记</AppLink></template>
    <template #actions><ThemeToggle /></template>

    <template #rail>
      <AppLink to="/" class="mb-5 px-3.5 text-lg font-semibold max-wide:hidden">工程师手记</AppLink>
      <DomainRail :domains="index.domains" :active="searching ? '' : shown" @select="select" />
      <div class="mt-auto flex flex-wrap items-center pt-2 text-mute">
        <AppLink to="/notes" class="mr-auto flex h-11 items-center px-3.5 transition-colors hover:text-ink">最近更新</AppLink>
        <LockButton v-if="lock" :lock="lock" />
        <ThemeToggle class="max-wide:hidden" />
      </div>
    </template>

    <template #list>
      <SearchField v-model="query" placeholder="搜索全部笔记" class="mx-3 mt-4 shrink-0 rounded-xl bg-well" @focus="search.prepare()" @submit="openFirst" />
      <div :key="searching ? 'search' : shown" data-catalog class="thin-scroll min-h-0 flex-1 px-3 pb-6">
        <NoteList :title="searching ? '搜索结果' : domainOf(shown)?.name ?? ''" :groups="groups" :current="slug" :opened="opened" :empty="message" @toggle="toggle" />
      </div>
    </template>

    <NuxtPage />
  </ReaderShell>
</template>

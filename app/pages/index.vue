<script setup lang="ts">
import { computed, ref } from 'vue'
import { navigateTo, useAsyncData } from '#imports'
import DomainChips from '~/features/home/DomainChips.vue'
import DomainPanel from '~/features/home/DomainPanel.vue'
import HomeStack from '~/features/home/HomeStack.vue'
import NoteLinks from '~/features/home/NoteLinks.vue'
import LockButton from '~/features/lock/LockButton.vue'
import { useNoteSearch } from '~/features/search/useNoteSearch'
import { useServices } from '~/services'
import AppLink from '~/ui/AppLink.vue'
import SearchField from '~/ui/SearchField.vue'
import ThemeToggle from '~/ui/ThemeToggle.vue'

const { catalog, search, lock } = useServices()
const { data } = await useAsyncData('catalog', () => catalog.load())
const index = computed(() => data.value ?? { domains: [], notes: {} })

const selected = ref(index.value.domains.find(d => d.place === 'layer')?.id ?? '')
const domain = computed(() => index.value.domains.find(d => d.id === selected.value))
const { query, active, results, message } = useNoteSearch(search, () => index.value)

// 手机上搜索时收起标题和立体图，结果紧跟在搜索框下面，不用往下翻。
const hiddenBySearch = computed(() => active.value ? 'max-wide:hidden' : '')

function select(id: string) {
  selected.value = id
  query.value = ''
}
function openFirst() {
  const [first] = results.value
  if (first) navigateTo(`/notes/${first.slug}`)
}
</script>

<template>
  <div class="flex min-h-dvh flex-col overflow-x-clip">
    <header class="mx-auto flex w-full max-w-[87.5rem] flex-wrap items-center gap-x-2 gap-y-1 max-wide:gap-x-0 px-[clamp(1.25rem,4.7vw,4rem)] py-3.5 text-[.9375rem] max-wide:py-1.5">
      <AppLink to="/" class="mr-auto text-[1.0625rem] font-semibold">工程师手记</AppLink>
      <AppLink to="/notes/recent" class="flex h-11 items-center rounded-full px-4 transition-colors hover:bg-hover max-wide:px-2">接着看</AppLink>
      <AppLink to="/notes" class="flex h-11 items-center rounded-full px-4 transition-colors hover:bg-hover max-wide:px-2">最近更新</AppLink>
      <LockButton v-if="lock" :lock="lock" />
      <ThemeToggle class="max-wide:-mr-3" />
      <SearchField v-model="query" placeholder="搜索笔记" class="rounded-full bg-panel max-wide:w-full wide:ml-2 wide:w-64" @focus="search.prepare()" @submit="openFirst" />
    </header>

    <!-- 窄屏时左栏的外框不参与布局，标题、立体图、领域按钮、笔记依次往下排 -->
    <main class="mx-auto flex w-full max-w-[87.5rem] flex-1 px-[clamp(1.25rem,4.7vw,4rem)] pb-4 max-wide:flex-col wide:items-center wide:gap-6">
      <div class="shrink-0 max-wide:contents wide:w-[clamp(20rem,40.5vw,32.5rem)]">
        <div class="max-wide:mt-6" :class="hiddenBySearch">
          <h1 class="hero text-6xl leading-[1.12] font-semibold tracking-[-.02em]">从二进制<br class="max-wide:hidden">到 AI</h1>
          <p class="mt-3.5 text-[1.0625rem] text-mute max-wide:mt-1.5 max-wide:text-base">学过的东西，一层一层放好。</p>
        </div>
        <div data-catalog class="panel mt-9 min-h-[18.25rem] max-wide:order-3 max-wide:mt-5">
          <section v-if="active" aria-live="polite">
            <h2 class="text-[1.375rem] font-semibold">搜索结果</h2>
            <NoteLinks :notes="results" :empty="message" />
          </section>
          <DomainPanel v-else-if="domain" :domain="domain" :notes="index.notes" />
        </div>
      </div>
      <HomeStack class="min-w-0 max-wide:order-1 wide:flex-1" :class="hiddenBySearch" :domains="index.domains" :selected="selected" @select="select" />
      <DomainChips class="-mx-5 px-5 max-wide:order-2 wide:hidden" :class="hiddenBySearch" :domains="index.domains" :selected="selected" @select="select" />
    </main>
  </div>
</template>

<style scoped>
@media (width >= 56rem) and (max-height: 680px) {
  .hero { font-size: 2.75rem; }
  .panel { margin-top: 1rem; min-height: 15.625rem; }
}
@media (width < 56rem) {
  .hero { font-size: 2.25rem; }
}
</style>

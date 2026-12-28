<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useAsyncData, useHead } from '#imports'
import { topicNames } from '~/core/queries'
import LayoutToggle from '~/features/reader/LayoutToggle.vue'
import { useServices } from '~/services'
import AppLink from '~/ui/AppLink.vue'
import PrivateMark from '~/ui/PrivateMark.vue'

const PAGE = 20
const { catalog } = useServices()
const { data } = await useAsyncData('catalog', () => catalog.load())

const domainId = ref('')
const limit = ref(PAGE)
watch(domainId, () => { limit.value = PAGE })

const all = computed(() =>
  Object.values(data.value?.notes ?? {}).sort((a, b) => b.date.localeCompare(a.date)),
)
const domains = computed(() =>
  (data.value?.domains ?? [])
    .map(d => ({ ...d, count: all.value.filter(n => n.home.domain === d.id).length }))
    .filter(d => d.count > 0),
)
const filtered = computed(() =>
  domainId.value ? all.value.filter(n => n.home.domain === domainId.value) : all.value,
)
const recent = computed(() => filtered.value.slice(0, limit.value))
const rest = computed(() => filtered.value.length - recent.value.length)
const domainColors = computed(() => Object.fromEntries((data.value?.domains ?? []).map(d => [d.id, d.color ?? 'var(--mute)'])))
useHead({ title: '最近更新 - 工程师手记' })
</script>

<template>
  <div class="px-[clamp(1.25rem,4vw,3.5rem)] pt-11 pb-16 max-wide:pt-7 wide:thin-scroll wide:h-full wide:pt-2.5">
    <div class="mx-auto max-w-[45rem]">
      <div class="mb-2 -ml-2 hidden h-9 items-center wide:flex"><LayoutToggle /></div>
      <div class="flex items-baseline gap-3">
        <h1 class="text-[clamp(1.875rem,4vw,2.5rem)] leading-[1.25] font-semibold tracking-[-.01em]">最近更新</h1>
        <span v-if="filtered.length" class="text-[.875rem] text-mute tabular-nums">{{ filtered.length }} 篇</span>
      </div>

      <div v-if="domains.length > 1" class="mt-4 -mx-1 flex flex-wrap gap-1.5" role="group" aria-label="按领域筛选" data-catalog>
        <button
          type="button"
          :aria-pressed="!domainId"
          class="inline-flex h-8 items-center gap-1.5 rounded-full border border-line/70 bg-well px-3 text-[.875rem] transition-[background-color,color,border-color,transform] duration-100 hover:bg-hover active:scale-[.97] aria-pressed:border-transparent aria-pressed:bg-ink aria-pressed:text-on-ink max-wide:h-9"
          @click="domainId = ''"
        >
          <span>全部</span>
          <span class="text-[.75rem] opacity-65 tabular-nums">{{ all.length }}</span>
        </button>
        <button
          v-for="d in domains"
          :key="d.id"
          type="button"
          :aria-pressed="domainId === d.id"
          class="inline-flex h-8 items-center gap-1.5 rounded-full border border-line/70 bg-well px-3 text-[.875rem] transition-[background-color,color,border-color,transform] duration-100 hover:bg-hover active:scale-[.97] aria-pressed:border-transparent aria-pressed:bg-ink aria-pressed:text-on-ink max-wide:h-9"
          @click="domainId = d.id"
        >
          <i class="size-2 rounded-full" :style="{ background: d.color ?? 'currentColor' }" aria-hidden="true" />
          <span>{{ d.name }}</span>
          <span class="text-[.75rem] opacity-65 tabular-nums">{{ d.count }}</span>
        </button>
      </div>

      <ul class="mt-5 -mx-4" data-catalog>
        <li v-for="note in recent" :key="note.slug">
          <AppLink :to="`/notes/${note.slug}`" class="block rounded-xl px-4 py-3 transition-[background-color,transform] duration-100 hover:bg-hover active:scale-[.995]">
            <span class="flex items-center gap-2 text-[1.0625rem] font-medium">{{ note.title }}<PrivateMark v-if="note.isPrivate" /></span>
            <span v-if="note.summary" class="mt-0.5 block text-mute">{{ note.summary }}</span>
            <span class="mt-1.5 flex flex-wrap items-center gap-x-2 text-[.8125rem] text-mute">
              <time v-if="note.date" :datetime="note.date" class="tabular-nums">{{ note.date }}</time>
              <span v-if="note.date" aria-hidden="true" class="opacity-50">·</span>
              <span class="inline-flex items-center gap-1.5">
                <i class="size-1.5 shrink-0 rounded-full" :style="{ background: domainColors[note.home.domain] }" aria-hidden="true" />
                <span>{{ topicNames(data!, note.home).join(' / ') }}</span>
              </span>
            </span>
          </AppLink>
        </li>
      </ul>

      <div v-if="rest > 0" class="mt-4 flex items-center gap-3">
        <button type="button" class="h-10 rounded-full border border-line bg-well px-5 text-[.9375rem] transition-[background-color,border-color,transform] duration-100 hover:border-track hover:bg-hover active:scale-[.97] max-wide:h-11" @click="limit += PAGE">加载更多（还有 {{ rest }} 篇）</button>
        <button v-if="rest > PAGE" type="button" class="h-10 rounded-full px-3 text-[.875rem] text-mute transition-colors hover:text-ink" @click="limit = filtered.length">显示全部</button>
      </div>
    </div>
  </div>
</template>

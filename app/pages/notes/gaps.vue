<script setup lang="ts">
import { computed } from 'vue'
import { useAsyncData, useHead } from '#imports'
import { knowledgeGaps, topicNames } from '~/core/queries'
import type { Gap } from '~/core/queries'
import { useServices } from '~/services'
import AppLink from '~/ui/AppLink.vue'

const { catalog, lock } = useServices()
const { data } = await useAsyncData('catalog', () => catalog.load())
useHead({ title: '待补知识 - 工程师手记' })

/** 按学科分开，靠它的内容最多的学科在前；没写明学科的放最后。 */
const groups = computed(() => {
  const found = new Map<string, Gap[]>()
  for (const gap of data.value ? knowledgeGaps(data.value) : []) {
    const name = gap.place ? topicNames(data.value!, gap.place).join(' / ') : ''
    found.set(name, [...(found.get(name) ?? []), gap])
  }
  return [...found].sort(([a], [b]) => Number(!a) - Number(!b)).map(([name, gaps]) => ({ name: name || '还没分类', gaps }))
})
</script>

<template>
  <div class="px-[clamp(1.25rem,4vw,3.5rem)] pt-11 pb-16 max-wide:pt-7 wide:thin-scroll wide:h-full">
    <div class="mx-auto max-w-[45rem]">
      <h1 class="text-[clamp(1.875rem,4vw,2.5rem)] leading-[1.25] font-semibold tracking-[-.01em]">待补知识</h1>
      <p v-if="lock && !lock.isOpen" class="mt-2 text-mute">解锁后才能看。有些知识的笔记需要解锁，现在列出来不准。</p>
      <template v-else>
        <p class="mt-2 text-mute">有笔记要先懂它，但它自己还没有笔记。靠它的越多，越值得先补。</p>
        <section v-for="group in groups" :key="group.name" class="mt-8">
          <h2 class="text-[.8125rem] text-mute">{{ group.name }}</h2>
          <article v-for="gap in group.gaps" :key="gap.name" class="mt-3 mb-6">
            <h3 class="flex items-baseline justify-between gap-4 text-[1.1875rem] font-semibold">
              {{ gap.name }}<span class="shrink-0 text-[.875rem] font-normal text-mute tabular-nums">后面 {{ gap.reach }} 篇靠它</span>
            </h3>
            <ul class="mt-1 -mx-3">
              <li v-for="{ note, why } in gap.neededBy" :key="note.slug">
                <AppLink :to="`/notes/${note.slug}`" class="block rounded-[.5625rem] px-3 py-2 transition-colors hover:bg-hover">
                  {{ note.title }}<span class="block text-[.9375rem] text-mute">{{ why }}</span>
                </AppLink>
              </li>
            </ul>
          </article>
        </section>
        <p v-if="!groups.length" class="mt-7">现在没有缺口。</p>
      </template>
    </div>
  </div>
</template>

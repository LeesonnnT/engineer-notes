<script setup lang="ts">
import { computed } from 'vue'
import { useAsyncData, useHead } from '#imports'
import { topicNames } from '~/core/queries'
import { useServices } from '~/services'
import AppLink from '~/ui/AppLink.vue'
import PrivateMark from '~/ui/PrivateMark.vue'

const { catalog } = useServices()
const { data } = await useAsyncData('catalog', () => catalog.load())
const recent = computed(() =>
  Object.values(data.value?.notes ?? {}).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 20))
useHead({ title: '最近更新 - 工程师手记' })
</script>

<template>
  <div class="px-[clamp(1.25rem,4vw,3.5rem)] pt-11 pb-16 max-wide:pt-7 wide:thin-scroll wide:h-full">
    <div class="mx-auto max-w-[45rem]">
      <h1 class="text-[clamp(1.875rem,4vw,2.5rem)] leading-[1.25] font-semibold tracking-[-.01em]">最近更新</h1>
      <ul class="mt-6 -mx-4" data-catalog>
        <li v-for="note in recent" :key="note.slug">
          <AppLink :to="`/notes/${note.slug}`" class="block rounded-xl px-4 py-3 transition-colors hover:bg-hover">
            <span class="flex items-center gap-2 text-[1.0625rem] font-medium">{{ note.title }}<PrivateMark v-if="note.isPrivate" /></span>
            <span class="mt-0.5 block text-mute">{{ note.summary }}</span>
            <span class="mt-0.5 block text-[.8125rem] text-mute">{{ note.date }}　{{ topicNames(data!, note.home).join(' / ') }}</span>
          </AppLink>
        </li>
      </ul>
    </div>
  </div>
</template>

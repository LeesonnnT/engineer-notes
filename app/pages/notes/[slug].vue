<script setup lang="ts">
import { onMounted } from 'vue'
import { createError, useAsyncData, useHead, useRoute } from '#imports'
import { demos } from '~/features/demos'
import NoteArticle from '~/features/reader/NoteArticle.vue'
import { useServices } from '~/services'

const { catalog, content, diagrams, NoteBody, mediaUrl } = useServices()
const route = useRoute()
const slug = String(route.params.slug)

const { data, error } = await useAsyncData(`note:${slug}`, async () => {
  const index = await catalog.load()
  const note = index.notes[slug]
  return note ? { index, note, content: await content.load(note) } : null
})
if (!data.value) {
  throw createError(error.value
    ? { statusCode: 500, statusMessage: 'Note failed to load', fatal: true }
    : { statusCode: 404, statusMessage: 'Note not found', fatal: true })
}
const page = data.value
// 宽屏时滚动的是正文这一栏而不是整个窗口，带 # 的链接要自己滚过去。
onMounted(() => {
  if (route.hash) document.getElementById(decodeURIComponent(route.hash.slice(1)))?.scrollIntoView()
})

useHead({
  title: `${page.note.title} - 工程师手记`,
  meta: [{ name: 'description', content: page.note.summary }],
})
</script>

<template>
  <div class="px-[clamp(1.25rem,4vw,3.5rem)] pt-11 pb-16 max-wide:pt-7 wide:thin-scroll wide:h-full">
    <NoteArticle :index="page.index" :note="page.note" :content="page.content" :renderer="NoteBody" :demos="demos" :media-url="mediaUrl" :diagrams="diagrams" />
  </div>
</template>

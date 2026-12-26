<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { createError, useAsyncData, useHead, useRoute } from '#imports'
import { demos } from '~/features/demos'
import NoteArticle from '~/features/reader/NoteArticle.vue'
import { useServices } from '~/services'

const { catalog, content, images, diagrams, NoteBody } = useServices()
const route = useRoute()
const slug = String(route.params.slug)

const { data: index } = await useAsyncData('catalog', () => catalog.load())
const { data: body, error } = await useAsyncData(`note:${slug}`, async () => {
  const found = (await catalog.load()).notes[slug]
  return found ? content.load(found) : null
})
const note = computed(() => index.value?.notes[slug])
if (!note.value || !body.value) {
  throw createError(error.value
    ? { statusCode: 500, statusMessage: 'Note failed to load', fatal: true }
    : { statusCode: 404, statusMessage: 'Note not found', fatal: true })
}
// 宽屏时滚动的是正文这一栏而不是整个窗口，带 # 的链接要自己滚过去。
onMounted(() => {
  if (route.hash) document.getElementById(decodeURIComponent(route.hash.slice(1)))?.scrollIntoView()
})

useHead({
  title: `${note.value.title} - 工程师手记`,
  meta: [{ name: 'description', content: note.value.summary }],
})
</script>

<template>
  <div class="px-[clamp(1.25rem,4vw,3.5rem)] pt-11 pb-16 max-wide:pt-7 wide:thin-scroll wide:h-full">
    <NoteArticle v-if="index && note && body" :index="index" :note="note" :content="body" :renderer="NoteBody" :demos="demos" :images="images" :diagrams="diagrams" />
  </div>
</template>

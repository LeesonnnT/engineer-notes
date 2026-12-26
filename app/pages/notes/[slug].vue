<script setup lang="ts">
import { computed } from 'vue'
import { createError, useAsyncData, useHead, useRoute } from '#imports'
import { demos } from '~/features/demos'
import NoteArticle from '~/features/reader/NoteArticle.vue'
import NoteColumn from '~/features/reader/NoteColumn.vue'
import NotePath from '~/features/reader/NotePath.vue'
import { stepsOf, useTrail } from '~/features/reader/trail'
import { useServices } from '~/services'

const { catalog, content, images, diagrams, later, wants, lock, NoteBody } = useServices()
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
const trail = useTrail()
const steps = computed(() => stepsOf(trail, index.value?.notes ?? {}))

useHead({
  title: `${note.value.title} - 工程师手记`,
  meta: [{ name: 'description', content: note.value.summary }],
})
</script>

<template>
  <NoteColumn v-if="index && note && body" :slug="slug" :hash="route.hash" :sections="body.sections" :steps="steps">
    <template #path><NotePath :index="index" :note="note" /></template>
    <NoteArticle :index="index" :note="note" :content="body" :renderer="NoteBody" :demos="demos" :images="images" :diagrams="diagrams" :load="content.load" :later="later" :wants="!lock || lock.isOpen ? wants : null" />
  </NoteColumn>
</template>

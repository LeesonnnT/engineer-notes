<script setup lang="ts">
import { computed } from 'vue'
import AppLink from '../../../ui/AppLink.vue'
import OutsideLink from '../../../ui/OutsideLink.vue'
import { useNoteContext } from '../context.ts'

const props = defineProps<{ href?: string }>()
const context = useNoteContext()
const href = computed(() => props.href ?? '')
const link = computed(() => context.linkTo(href.value))
</script>

<template>
  <AppLink v-if="link?.note" :to="`/notes/${link.note.slug}${link.hash}`"><slot /></AppLink>
  <a v-else-if="link" :href="link.hash"><slot /></a>
  <OutsideLink v-else-if="/^https?:/i.test(href)" :href="href"><slot /></OutsideLink>
  <a v-else :href="href"><slot /></a>
</template>

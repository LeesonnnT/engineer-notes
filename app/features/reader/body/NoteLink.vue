<script setup lang="ts">
import { computed } from 'vue'
import AppLink from '../../../ui/AppLink.vue'
import { useNoteContext } from '../context.ts'

const props = defineProps<{ href?: string }>()
const context = useNoteContext()
const href = computed(() => props.href ?? '')
const note = computed(() => context.linkTo(href.value))
const hash = computed(() => /#.*$/.exec(href.value)?.[0] ?? '')
const external = computed(() => /^https?:/i.test(href.value))
</script>

<template>
  <AppLink v-if="note" :to="`/notes/${note.slug}${hash}`"><slot /></AppLink>
  <a v-else :href="href" :target="external ? '_blank' : undefined" :rel="external ? 'noopener' : undefined"><slot /></a>
</template>

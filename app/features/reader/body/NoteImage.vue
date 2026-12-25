<script setup lang="ts">
import { computed } from 'vue'
import { useNoteContext } from '../context.ts'

const props = defineProps<{ src?: string, alt?: string }>()
const context = useNoteContext()
const url = computed(() => context.imageUrl(props.src ?? ''))
</script>

<template>
  <img :src="url" :alt="alt ?? ''" loading="lazy">
</template>

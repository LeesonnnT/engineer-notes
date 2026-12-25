<script setup lang="ts">
import type { Component } from 'vue'
import { ContentRenderer } from '#components'

defineProps<{ body: unknown, components: Record<string, Component> }>()
</script>

<template>
  <ContentRenderer :value="body as Record<string, unknown>" :components="components" :prose="false" />
</template>

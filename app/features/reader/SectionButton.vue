<script setup lang="ts">
import AppIcon from '../../ui/AppIcon.vue'
import { SECTION_PANEL } from './element-ids.ts'
</script>

<template>
  <button type="button" :popovertarget="SECTION_PANEL" class="flex min-w-0 items-center gap-2 rounded-full transition-colors hover:bg-hover">
    <AppIcon name="toc" class="size-[1.0625rem] shrink-0" />
    <span class="truncate"><slot /></span>
  </button>
</template>

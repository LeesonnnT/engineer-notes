<script setup lang="ts">
import { SECTION_PANEL } from './element-ids.ts'
</script>

<template>
  <button type="button" :popovertarget="SECTION_PANEL" class="flex min-w-0 items-center gap-2 rounded-full transition-colors hover:bg-hover">
    <svg class="size-4 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M2.5 3v10M6 4h7.5M6 8h7.5M6 12h4.5" /></svg>
    <span class="truncate"><slot /></span>
  </button>
</template>

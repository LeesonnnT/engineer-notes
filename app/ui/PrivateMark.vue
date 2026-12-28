<script setup lang="ts">
import AppIcon from './AppIcon.vue'
</script>

<template>
  <span class="inline-grid size-4 shrink-0 place-items-center text-mute" data-tip="私有笔记 · 需解锁查看" data-tip-side="top">
    <AppIcon name="lock" class="size-3.5" />
    <span class="sr-only">需要解锁的笔记</span>
  </span>
</template>

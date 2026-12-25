<script setup lang="ts">
import { NuxtLink } from '#components'

/** 站内和站外链接统一从这里走，换路由方案时只改这一个文件。 */
defineProps<{ to: string, current?: boolean }>()
</script>

<template>
  <NuxtLink :to="to" :aria-current="current ? 'page' : undefined"><slot /></NuxtLink>
</template>

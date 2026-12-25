<script setup lang="ts">
import { computed } from 'vue'
import { clearError } from '#imports'

const props = defineProps<{ error: { statusCode?: number } }>()
const missing = computed(() => props.error.statusCode === 404)
</script>

<template>
  <main class="mx-auto flex min-h-dvh max-w-[45rem] flex-col justify-center px-14 pb-24">
    <h1 class="text-[2.5rem] font-semibold tracking-[-.01em]">{{ missing ? '这里没有笔记' : '页面没有打开' }}</h1>
    <p class="mt-3 text-[1.0625rem] text-mute">
      {{ missing ? '网址可能写错了，或者这篇是私密笔记。回到首页搜索标题试试。' : '刷新一次通常就好。还是不行，就回到首页重新进来。' }}
    </p>
    <p class="mt-8"><button type="button" class="h-11 rounded-full bg-ink px-6 text-on-ink" @click="clearError({ redirect: '/' })">回到首页</button></p>
  </main>
</template>

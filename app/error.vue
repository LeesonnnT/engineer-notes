<script setup lang="ts">
import { computed } from 'vue'
import { clearError } from '#imports'
import LockButton from '~/features/lock/LockButton.vue'
import { useServices } from '~/services'
import ThemeToggle from '~/ui/ThemeToggle.vue'

const props = defineProps<{ error: { statusCode?: number } }>()
const missing = computed(() => props.error.statusCode === 404)
const { lock } = useServices()
const locked = computed(() => !!lock && !lock.isOpen)

const message = computed(() => {
  if (!missing.value) return '刷新一次通常就好。还是不行，就回到首页重新进来。'
  if (locked.value) return '网址可能写错了，或者这篇需要解锁才能看。点右上角的锁输入密钥，或者回到首页搜索标题试试。'
  return '网址可能写错了，回到首页搜索标题试试。'
})
const reload = () => location.reload()
</script>

<template>
  <main class="relative mx-auto flex min-h-dvh max-w-[45rem] flex-col justify-center px-14 pb-24 max-wide:px-6">
    <div class="absolute top-3 right-3 flex items-center gap-1">
      <LockButton v-if="lock" :lock="lock" @opened="reload" />
      <ThemeToggle />
    </div>
    <h1 class="text-[2.5rem] font-semibold tracking-[-.01em]">{{ missing ? '这里没有笔记' : '页面没有打开' }}</h1>
    <p class="mt-3 text-[1.0625rem] text-mute">{{ message }}</p>
    <p class="mt-8"><button type="button" class="h-11 rounded-full bg-ink px-6 text-on-ink transition-[opacity,transform] duration-100 hover:opacity-90 active:scale-[.98]" @click="clearError({ redirect: '/' })">回到首页</button></p>
  </main>
</template>

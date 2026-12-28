<script setup lang="ts">
import { ref } from 'vue'
import type { LockPort } from '../../core/ports.ts'
import UnlockDialog from './UnlockDialog.vue'

defineProps<{ lock: LockPort }>()
defineEmits<{ opened: [] }>()
const asking = ref(false)
</script>

<template>
  <button type="button" :aria-label="lock.isOpen ? '已经解锁' : '解锁全部笔记'" :title="lock.isOpen ? '已经解锁' : '解锁全部笔记'" class="grid size-11 shrink-0 place-items-center rounded-full transition-[background-color,transform] duration-100 hover:bg-hover active:scale-95" @click="asking = true">
    <svg class="size-[1.125rem]" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
      <rect x="3.5" y="8" width="11" height="7.25" rx="1.75" />
      <path class="shackle" :class="{ open: lock.isOpen }" d="M6 8V5.5a3 3 0 0 1 6 0V8" />
    </svg>
    <Teleport v-if="asking" to="body">
      <UnlockDialog :lock="lock" @opened="$emit('opened')" @close="asking = false" />
    </Teleport>
  </button>
</template>

<style scoped>
/* 解锁时锁梁绕右边那只脚转开 */
.shackle { transform-origin: 12px 8px; transition: transform .45s var(--ease-spring); }
.shackle.open { transform: rotate(32deg); }
</style>

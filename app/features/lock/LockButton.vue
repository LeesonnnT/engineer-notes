<script setup lang="ts">
import { ref } from 'vue'
import type { LockPort } from '../../core/ports.ts'
import AppIcon from '../../ui/AppIcon.vue'
import UnlockDialog from './UnlockDialog.vue'

defineProps<{ lock: LockPort, compact?: boolean, tipSide?: 'top' | 'bottom' | 'left' | 'right' }>()
defineEmits<{ opened: [] }>()
const asking = ref(false)
</script>

<template>
  <button
    type="button"
    :aria-label="lock.isOpen ? '已经解锁' : '解锁全部笔记'"
    :data-tip="lock.isOpen ? '私有库已解锁' : '解锁全部笔记'"
    :data-tip-side="tipSide ?? 'bottom'"
    class="grid shrink-0 place-items-center transition-[background-color,color,transform] duration-100 hover:bg-hover hover:text-ink active:scale-95"
    :class="compact ? 'size-9 rounded-[.625rem]' : 'size-11 rounded-full'"
    @click="asking = true"
  >
    <AppIcon :name="lock.isOpen ? 'lock-open' : 'lock'" class="size-[1.1875rem]" />
    <Teleport v-if="asking" to="body">
      <UnlockDialog :lock="lock" @opened="$emit('opened')" @close="asking = false" />
    </Teleport>
  </button>
</template>

<script setup lang="ts">
import AppIcon from '../../ui/AppIcon.vue'
import { useReaderLayout } from './layout.ts'

/** 桌面端正文顶栏左侧的专注阅读控件：普通态一键进入专注阅读（摊开书页图标），专注态提供临时目录与退出专注。 */
const layout = useReaderLayout()
</script>

<template>
  <div v-if="layout" class="flex shrink-0 items-center gap-1 text-mute max-wide:hidden">
    <template v-if="layout.mode.value === 'focus'">
      <button
        type="button"
        class="grid size-8 place-items-center rounded-lg transition-[background-color,color,transform] duration-100 hover:bg-hover hover:text-ink active:scale-95"
        :class="{ 'bg-hover text-ink': layout.peeking.value }"
        aria-label="临时展开目录"
        data-tip="临时展开目录"
        data-tip-side="bottom"
        @click="layout.peeking.value ? layout.closePeek() : layout.openPeek()"
      >
        <AppIcon name="menu" class="size-[1.0625rem]" />
      </button>
      <button
        type="button"
        class="inline-flex h-8 items-center gap-1.5 rounded-lg bg-hover/90 px-2.5 text-[.8125rem] font-medium text-ink transition-[background-color,color,transform] duration-100 hover:bg-track/40 active:scale-95"
        aria-label="退出专注阅读，恢复侧栏"
        data-tip="退出专注阅读"
        data-tip-key="Ctrl+\"
        data-tip-side="bottom"
        @click="layout.toggleFocus()"
      >
        <AppIcon name="focus" class="size-4" />
        <span>专注中</span>
      </button>
    </template>
    <button
      v-else
      type="button"
      class="grid size-8 place-items-center rounded-lg text-mute/85 transition-[background-color,color,transform] duration-100 hover:bg-hover hover:text-ink active:scale-95"
      aria-label="进入专注阅读模式"
      data-tip="专注阅读"
      data-tip-key="Ctrl+\"
      data-tip-side="bottom"
      @click="layout.toggleFocus()"
    >
      <AppIcon name="focus" class="size-[1.0625rem]" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { BAR_TOOLS } from './element-ids.ts'

/**
 * 阅读页的外框。宽屏是领域、列表、正文三栏；
 * 窄屏只留正文，领域和列表收进从左边打开的目录。
 */
const open = ref(false)
const opener = ref<HTMLElement>()
const closer = ref<HTMLElement>()

async function show() {
  open.value = true
  await nextTick()
  closer.value?.focus({ preventScroll: true })
}
async function hide() {
  if (!open.value) return
  open.value = false
  await nextTick()
  opener.value?.focus({ preventScroll: true })
}
defineExpose({ show, hide })

/** 点了目录里的任何链接就关上，点的是正在看的这篇也一样。 */
function onDirectoryClick(event: MouseEvent) {
  if ((event.target as HTMLElement).closest('a')) hide()
}

// 窄屏打开抽屉时锁住底层页面滚动，避免滚动穿透。
watch(open, (opened) => {
  document.documentElement.style.overflow = opened ? 'hidden' : ''
})

// 打开目录后把窗口拉宽，要恢复成三栏，不能让正文继续点不动。
let wide: MediaQueryList | undefined
const onWide = () => { if (wide?.matches) open.value = false }
onMounted(() => {
  wide = matchMedia('(min-width: 56rem)')
  wide.addEventListener('change', onWide)
})
onBeforeUnmount(() => {
  wide?.removeEventListener('change', onWide)
  document.documentElement.style.overflow = ''
})
</script>

<template>
  <div class="shell">
    <header class="bar" :inert="open">
      <slot name="brand" />
      <div :id="BAR_TOOLS" class="ml-auto shrink-0" />
      <button ref="opener" type="button" class="flex h-11 shrink-0 items-center gap-2 rounded-full px-2.5 hover:bg-hover" :aria-expanded="open" aria-controls="directory" @click="show">
        <svg class="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M2 4h12M2 8h12M2 12h7" /></svg>目录
      </button>
      <slot name="actions" />
    </header>

    <div id="directory" class="directory" :class="{ open }" @click="onDirectoryClick" @keydown.esc="hide">
      <div class="directory-head">
        <span class="text-lg font-semibold">目录</span>
        <button ref="closer" type="button" aria-label="关闭目录" class="grid size-11 place-items-center rounded-full hover:bg-hover" @click="hide">
          <svg class="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" /></svg>
        </button>
      </div>
      <nav class="rail thin-scroll" aria-label="领域"><slot name="rail" /></nav>
      <section class="list" aria-label="笔记列表"><slot name="list" /></section>
    </div>

    <main class="main" :inert="open"><slot /></main>
  </div>
</template>

<style scoped>
.rail { display: flex; flex-direction: column; min-height: 0; }
.list { display: flex; flex-direction: column; min-width: 0; min-height: 0; background: var(--panel); }
.main { min-width: 0; min-height: 0; background: var(--panel); }

@media (width >= 56rem) {
  .shell {
    display: grid;
    grid-template-columns: clamp(9.5rem, 16vw, 13.75rem) clamp(14rem, 23vw, 19.5rem) minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
    height: 100dvh;
    padding: .625rem;
  }
  .bar, .directory-head { display: none; }
  .directory { display: contents; }
  .rail { padding: .75rem .875rem .25rem .25rem; }
  .list { border-right: 1px solid var(--line); border-radius: 1.125rem 0 0 1.125rem; }
  .main { overflow: hidden; border-radius: 0 1.125rem 1.125rem 0; }
}

@media (width < 56rem) {
  .bar {
    position: sticky;
    top: 0;
    z-index: 10;
    display: flex;
    align-items: center;
    height: 3.5rem;
    padding: 0 .5rem 0 1.25rem;
    background: var(--ground);
  }
  .main { min-height: calc(100dvh - 3.5rem); border-radius: 1.125rem 1.125rem 0 0; }
  .directory {
    position: fixed;
    inset: 0;
    z-index: 20;
    display: grid;
    grid-template: 3.5rem minmax(0, 1fr) / 9.75rem minmax(0, 1fr);
    background: var(--ground);
    visibility: hidden;
    transform: translateX(-100%);
    will-change: transform;
    transition: transform .22s var(--ease-snappy), visibility 0s .22s;
  }
  .directory.open { visibility: visible; transform: none; transition-delay: 0s; }
  .directory-head { grid-column: 1 / -1; display: flex; align-items: center; justify-content: space-between; padding: 0 .5rem 0 1.25rem; }
  .rail { padding: .25rem .5rem 1rem; }
  .list { border-radius: 1.125rem 0 0; }
}
</style>

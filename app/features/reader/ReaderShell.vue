<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { LayoutMode } from '../../core/ports.ts'
import AppIcon from '../../ui/AppIcon.vue'
import { BAR_TOOLS } from './element-ids.ts'

/**
 * 阅读页的外框。
 * 宽屏支持三种工作态：full 完整三栏、rail 60px 图标窄轨、focus 专注单栏（左中都收起，支持左缘浮层临时呼出目录）。
 * 窄屏只留正文，领域和列表收进从左边打开的抽屉。
 */
const props = withDefaults(defineProps<{
  mode?: LayoutMode
  peeking?: boolean
}>(), {
  mode: 'full',
  peeking: false,
})
const emit = defineEmits<{
  'update:peeking': [open: boolean]
}>()

const open = ref(false)
const closing = ref(false)
const opener = ref<HTMLElement>()
const closer = ref<HTMLElement>()
const directory = ref<HTMLElement>()
let closeTimer = 0

// 桌面端专注模式下的左缘悬停临时呼出
const hoverPeek = ref(false)
let peekEnterTimer = 0
let peekLeaveTimer = 0

const isPeekOpen = computed(() => props.mode === 'focus' && props.peeking)

async function show() {
  clearTimeout(closeTimer)
  closing.value = false
  open.value = true
  await nextTick()
  closer.value?.focus({ preventScroll: true })
}
async function hide() {
  if (!open.value) return
  closing.value = true
  open.value = false
  clearTimeout(closeTimer)
  closeTimer = window.setTimeout(() => { closing.value = false }, 240)
  await nextTick()
  opener.value?.focus({ preventScroll: true })
}
function onTransitionEnd(event: TransitionEvent) {
  if (event.target === event.currentTarget && !open.value) {
    clearTimeout(closeTimer)
    closing.value = false
  }
}
defineExpose({ show, hide })

function closePeek() {
  clearTimeout(peekEnterTimer)
  clearTimeout(peekLeaveTimer)
  hoverPeek.value = false
  if (props.peeking) emit('update:peeking', false)
}

function onEdgeEnter() {
  if (props.mode !== 'focus' || props.peeking) return
  clearTimeout(peekLeaveTimer)
  clearTimeout(peekEnterTimer)
  peekEnterTimer = window.setTimeout(() => {
    hoverPeek.value = true
    emit('update:peeking', true)
  }, 130)
}
function onEdgeLeave() {
  clearTimeout(peekEnterTimer)
}
function onDirectoryEnter() {
  clearTimeout(peekLeaveTimer)
}
function onDirectoryLeave() {
  if (!isPeekOpen.value || !hoverPeek.value) return
  // 如果用户正在浮层里输入搜索，不要鼠标移开就收起。
  if (directory.value?.contains(document.activeElement) && document.activeElement?.tagName === 'INPUT') return
  clearTimeout(peekLeaveTimer)
  peekLeaveTimer = window.setTimeout(() => {
    closePeek()
  }, 240)
}

/** 点了目录里的任何链接就关上抽屉或浮层，点的是正在看的这篇也一样。 */
function onDirectoryClick(event: MouseEvent) {
  if ((event.target as HTMLElement).closest('a')) {
    hide()
    if (isPeekOpen.value) closePeek()
  }
}

function onDirectoryKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  if (open.value) hide()
  else if (isPeekOpen.value) closePeek()
}

watch(() => props.mode, (next) => {
  if (next !== 'focus') closePeek()
})

// 窄屏打开抽屉时锁住底层页面滚动，避免滚动穿透。
watch(open, (opened) => {
  document.documentElement.style.overflow = opened ? 'hidden' : ''
})

// 打开目录后把窗口拉宽，要恢复成桌面布局，不能让正文继续点不动。
let wide: MediaQueryList | undefined
const onWide = () => {
  if (!wide?.matches) return
  clearTimeout(closeTimer)
  closing.value = false
  open.value = false
}
onMounted(() => {
  wide = matchMedia('(min-width: 56rem)')
  wide.addEventListener('change', onWide)
})
onBeforeUnmount(() => {
  wide?.removeEventListener('change', onWide)
  clearTimeout(closeTimer)
  clearTimeout(peekEnterTimer)
  clearTimeout(peekLeaveTimer)
  document.documentElement.style.overflow = ''
})
</script>

<template>
  <div class="shell" :class="[`mode-${mode}`, { peeking: isPeekOpen }]">
    <header class="bar" :inert="open">
      <slot name="brand" />
      <div :id="BAR_TOOLS" class="ml-auto shrink-0" />
      <button ref="opener" type="button" class="flex h-11 shrink-0 items-center gap-1.5 rounded-full px-2.5 transition-[background-color,transform] duration-100 hover:bg-hover active:scale-95" :aria-expanded="open" aria-controls="directory" @click="show">
        <AppIcon name="menu" class="size-[1.125rem]" />目录
      </button>
      <slot name="actions" />
    </header>

    <!-- 专注模式下屏幕最左缘的隐形感应条，鼠标轻触即可滑出临时目录 -->
    <div
      v-if="mode === 'focus' && !peeking"
      class="peek-edge"
      aria-hidden="true"
      @pointerenter="onEdgeEnter"
      @pointerleave="onEdgeLeave"
    />

    <!-- 专注模式点击呼出浮层时的轻背景遮罩 -->
    <div
      v-if="isPeekOpen"
      class="peek-backdrop"
      aria-hidden="true"
      @pointerdown="closePeek"
    />

    <div
      id="directory"
      ref="directory"
      class="directory"
      :class="{ open, closing, peek: isPeekOpen }"
      @click="onDirectoryClick"
      @keydown="onDirectoryKeydown"
      @pointerenter="onDirectoryEnter"
      @pointerleave="onDirectoryLeave"
      @transitionend="onTransitionEnd"
    >
      <div class="directory-head">
        <span class="text-lg font-semibold">目录</span>
        <button ref="closer" type="button" aria-label="关闭目录" class="grid size-11 place-items-center rounded-full transition-[background-color,transform] duration-100 hover:bg-hover active:scale-95" @click="hide">
          <AppIcon name="close" class="size-[1.125rem]" />
        </button>
      </div>
      <nav class="rail" :inert="mode === 'focus' && !isPeekOpen && !open || undefined" aria-label="领域">
        <slot name="rail" />
      </nav>
      <section class="list" :inert="mode === 'focus' && !isPeekOpen && !open || undefined" aria-label="笔记列表">
        <slot name="list" />
      </section>
    </div>

    <main class="main" :inert="open">
      <div v-if="mode === 'focus'" class="corner-tools">
        <slot name="corner" />
      </div>
      <slot />
    </main>
  </div>
</template>

<style scoped>
.rail { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
.list {
  --list-bg: color-mix(in srgb, var(--ground) 45%, var(--panel));
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  background: var(--list-bg);
}
:global(.dark) .list {
  --list-bg: color-mix(in srgb, var(--ground) 36%, var(--panel));
}
.main { position: relative; min-width: 0; min-height: 0; background: var(--panel); }

.peek-edge, .peek-backdrop, .corner-tools { display: none; }

@media (width >= 56rem) {
  .shell {
    --rail-w: clamp(10.5rem, 14vw, 11.75rem);
    --list-w: clamp(14.75rem, 22vw, 18.25rem);
    display: grid;
    grid-template-columns: var(--rail-w) var(--list-w) minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
    height: 100dvh;
    padding: .625rem;
    transition: grid-template-columns .24s var(--ease-snappy);
  }
  .shell.mode-rail { grid-template-columns: 3.75rem var(--list-w) minmax(0, 1fr); }
  .shell.mode-focus { grid-template-columns: 0px 0px minmax(0, 1fr); }
  .shell.peeking { grid-template-columns: minmax(0, 1fr); }

  .bar, .directory-head { display: none; }
  .directory { display: contents; }
  .rail {
    overflow: hidden;
    padding: .625rem .625rem .25rem .125rem;
    transition: opacity .18s ease-out, padding .24s var(--ease-snappy);
  }
  .mode-rail:not(.peeking) .rail {
    padding: .625rem 0 .25rem;
    align-items: center;
  }
  .list {
    border-right: 1px solid var(--line);
    border-radius: 1.125rem 0 0 1.125rem;
    transition: opacity .18s ease-out, border-radius .24s var(--ease-snappy);
  }
  .main {
    overflow: hidden;
    border-radius: 0 1.125rem 1.125rem 0;
    transition: border-radius .24s var(--ease-snappy);
  }

  .mode-focus:not(.peeking) .rail {
    opacity: 0;
    padding-inline: 0;
    pointer-events: none;
  }
  .mode-focus:not(.peeking) .list {
    opacity: 0;
    border-right-color: transparent;
    overflow: hidden;
    pointer-events: none;
  }
  .mode-focus .main { border-radius: 1.125rem; }

  /* 专注模式左缘隐形感应热区 */
  .peek-edge {
    display: block;
    position: fixed;
    top: .625rem;
    bottom: .625rem;
    left: 0;
    z-index: 20;
    width: .75rem;
  }

  .peek-backdrop {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 24;
    background: rgb(10 14 31 / .14);
    animation: fade-in .16s ease-out;
  }
  :global(.dark) .peek-backdrop { background: rgb(0 0 0 / .36); }
  @keyframes fade-in { from { opacity: 0; } }

  /* 专注模式浮层滑出目录：不挤压正文宽度 */
  .directory.peek {
    position: fixed;
    top: .625rem;
    bottom: .625rem;
    left: .625rem;
    z-index: 25;
    display: grid;
    grid-template-columns: clamp(10.5rem, 14vw, 11.75rem) minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
    width: min(32rem, calc(100vw - 2rem));
    padding: .25rem;
    border: 1px solid var(--line);
    border-radius: 1.125rem;
    background: var(--ground);
    box-shadow: 0 1.25rem 3.5rem rgb(10 14 31 / .2);
    animation: peek-in .2s var(--ease-snappy);
  }
  :global(.dark) .directory.peek {
    border-color: color-mix(in srgb, var(--track) 65%, var(--line));
    box-shadow: 0 1.5rem 4rem rgb(0 0 0 / .58);
  }
  .directory.peek .rail { opacity: 1; padding: .5rem .5rem .25rem .125rem; pointer-events: auto; align-items: stretch; }
  .directory.peek .list { opacity: 1; border-right: 0; border-radius: .875rem; pointer-events: auto; }
  @keyframes peek-in { from { opacity: 0; transform: translateX(-1rem); } }

  /* 专注模式时，右上角柔和承接搜索、锁与主题切换 */
  .corner-tools {
    display: flex;
    align-items: center;
    gap: .125rem;
    position: absolute;
    top: .25rem;
    right: .875rem;
    z-index: 6;
    color: var(--mute);
  }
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
    display: none;
    grid-template: 3.5rem minmax(0, 1fr) / 10.5rem minmax(0, 1fr);
    background: var(--ground);
    pointer-events: none;
    transform: translateX(-100%);
    will-change: transform;
    transition: transform .22s var(--ease-snappy);
  }
  .directory.open, .directory.closing { display: grid; }
  .directory.open { pointer-events: auto; transform: none; }
  @starting-style { .directory.open { transform: translateX(-100%); } }
  .directory-head { grid-column: 1 / -1; display: flex; align-items: center; justify-content: space-between; padding: 0 .5rem 0 1.25rem; }
  .rail { overflow: hidden; padding: .25rem .5rem .75rem; }
  .list { border-radius: 1.125rem 0 0; }
}
</style>

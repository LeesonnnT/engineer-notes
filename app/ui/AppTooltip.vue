<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

/**
 * 全局统一悬浮提示层。
 * 挂在应用根节点，利用浏览器原生 popover 顶层机制自动压过所有滚动区、抽屉与 modal dialog。
 * 使用方式：在任意元素上写 data-tip="说明"，可选 data-tip-key="Ctrl+\" 与 data-tip-side="top|bottom|left|right"。
 */
type Side = 'top' | 'bottom' | 'left' | 'right'

const GAP = 8
const EDGE = 10
const COLD_DELAY = 200
const WARM_WINDOW = 260

const box = ref<HTMLElement>()
const text = ref('')
const shortcut = ref('')
const side = ref<Side>('top')
const visible = ref(false)
const pos = ref({ left: '0px', top: '0px' })

let anchor: HTMLElement | null = null
let showTimer = 0
let warmTimer = 0
let warm = false

function sideOf(el: HTMLElement): Side {
  const value = el.dataset.tipSide
  return value === 'top' || value === 'bottom' || value === 'left' || value === 'right' ? value : 'top'
}

function coordsFor(rect: DOMRect, w: number, h: number, s: Side) {
  if (s === 'right') return { x: rect.right + GAP, y: rect.top + rect.height / 2 - h / 2 }
  if (s === 'left') return { x: rect.left - w - GAP, y: rect.top + rect.height / 2 - h / 2 }
  if (s === 'bottom') return { x: rect.left + rect.width / 2 - w / 2, y: rect.bottom + GAP }
  return { x: rect.left + rect.width / 2 - w / 2, y: rect.top - h - GAP }
}

function flip(s: Side): Side {
  if (s === 'top') return 'bottom'
  if (s === 'bottom') return 'top'
  if (s === 'left') return 'right'
  return 'left'
}

function fits(x: number, y: number, w: number, h: number, s: Side): boolean {
  const vw = document.documentElement.clientWidth
  const vh = document.documentElement.clientHeight
  if (s === 'top') return y >= EDGE
  if (s === 'bottom') return y + h <= vh - EDGE
  if (s === 'left') return x >= EDGE
  return x + w <= vw - EDGE
}

async function openFor(el: HTMLElement) {
  const tip = el.dataset.tip?.trim()
  if (!tip || !box.value) return hide()
  anchor = el
  text.value = tip
  shortcut.value = el.dataset.tipKey?.trim() ?? ''
  const preferred = sideOf(el)
  side.value = preferred
  await nextTick()
  if (anchor !== el || !box.value) return

  if (!box.value.matches(':popover-open')) {
    try { box.value.showPopover() }
    catch { return }
  }

  const rect = el.getBoundingClientRect()
  if (!rect.width && !rect.height) return hide()
  const w = box.value.offsetWidth
  const h = box.value.offsetHeight
  let chosen = preferred
  let { x, y } = coordsFor(rect, w, h, chosen)
  if (!fits(x, y, w, h, chosen)) {
    const alt = flip(chosen)
    const next = coordsFor(rect, w, h, alt)
    if (fits(next.x, next.y, w, h, alt)) {
      chosen = alt
      x = next.x
      y = next.y
    }
  }
  const vw = document.documentElement.clientWidth
  const vh = document.documentElement.clientHeight
  const clampedX = Math.max(EDGE, Math.min(x, vw - w - EDGE))
  const clampedY = Math.max(EDGE, Math.min(y, vh - h - EDGE))
  side.value = chosen
  pos.value = { left: `${Math.round(clampedX)}px`, top: `${Math.round(clampedY)}px` }
  visible.value = true
  warm = true
  clearTimeout(warmTimer)
}

function hide(coolNow = false) {
  clearTimeout(showTimer)
  anchor = null
  visible.value = false
  if (box.value?.matches(':popover-open')) {
    try { box.value.hidePopover() }
    catch { /* 已关闭 */ }
  }
  clearTimeout(warmTimer)
  if (coolNow) {
    warm = false
  }
  else if (warm) {
    warmTimer = window.setTimeout(() => { warm = false }, WARM_WINDOW)
  }
}

function schedule(el: HTMLElement, instant = false) {
  if (anchor === el && visible.value) return
  clearTimeout(showTimer)
  clearTimeout(warmTimer)
  anchor = el
  const delay = instant || warm ? 0 : COLD_DELAY
  if (delay === 0) void openFor(el)
  else showTimer = window.setTimeout(() => void openFor(el), delay)
}

onMounted(() => {
  const off = new AbortController()
  const { signal } = off

  document.addEventListener('pointerover', (event) => {
    if (event.pointerType === 'touch') return
    const target = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-tip]')
    if (!target || !target.dataset.tip) {
      if (anchor) hide()
      return
    }
    schedule(target)
  }, { signal })

  document.addEventListener('pointerout', (event) => {
    if (!anchor) return
    const next = event.relatedTarget as HTMLElement | null
    if (next && anchor.contains(next)) return
    const nextTip = next?.closest<HTMLElement>('[data-tip]')
    if (!nextTip) hide()
  }, { signal })

  document.addEventListener('focusin', (event) => {
    const el = event.target as HTMLElement | null
    const target = el?.closest<HTMLElement>('[data-tip]')
    if (target && target.dataset.tip && target.matches(':focus-visible')) {
      schedule(target, true)
    }
  }, { signal })

  document.addEventListener('focusout', () => {
    if (anchor) hide()
  }, { signal })

  document.addEventListener('pointerdown', () => hide(true), { capture: true, signal })
  window.addEventListener('scroll', () => hide(true), { capture: true, passive: true, signal })
  window.addEventListener('resize', () => hide(true), { signal })
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') hide(true)
  }, { capture: true, signal })

  onBeforeUnmount(() => {
    off.abort()
    clearTimeout(showTimer)
    clearTimeout(warmTimer)
    hide(true)
  })
})
</script>

<template>
  <div
    ref="box"
    popover="manual"
    role="tooltip"
    class="app-tooltip"
    :class="[`side-${side}`, { visible }]"
    :style="pos"
  >
    <span class="label">{{ text }}</span>
    <kbd v-if="shortcut" class="key">{{ shortcut }}</kbd>
  </div>
</template>

<style scoped>
.app-tooltip {
  position: fixed;
  inset: auto;
  display: inline-flex;
  align-items: center;
  gap: .375rem;
  max-width: min(18rem, calc(100vw - 1.25rem));
  margin: 0;
  padding: .34375rem .625rem;
  border: 1px solid rgb(255 255 255 / .1);
  border-radius: .5rem;
  background: #141722;
  color: #f4f6fb;
  font-size: .75rem;
  font-weight: 500;
  line-height: 1.3;
  letter-spacing: .01em;
  white-space: nowrap;
  pointer-events: none;
  user-select: none;
  box-shadow: 0 .375rem 1.25rem rgb(10 14 31 / .22), 0 1px 2px rgb(10 14 31 / .12);
  opacity: 0;
  transition: opacity .12s ease-out, transform .14s var(--ease-snappy);
}
:global(.dark) .app-tooltip {
  border-color: rgb(255 255 255 / .14);
  background: #222736;
  color: #f1f4fa;
  box-shadow: 0 .5rem 1.75rem rgb(0 0 0 / .52), 0 1px 2px rgb(0 0 0 / .32);
}

.app-tooltip.side-top { transform: translateY(3px); }
.app-tooltip.side-bottom { transform: translateY(-3px); }
.app-tooltip.side-right { transform: translateX(-3px); }
.app-tooltip.side-left { transform: translateX(3px); }
.app-tooltip.visible { opacity: 1; transform: none; }

.label { overflow: hidden; text-overflow: ellipsis; }
.key {
  display: inline-flex;
  align-items: center;
  padding: .0625rem .3125rem;
  border: 1px solid rgb(255 255 255 / .16);
  border-radius: .25rem;
  background: rgb(255 255 255 / .1);
  color: rgb(244 246 251 / .9);
  font-family: var(--font-mono);
  font-size: .6875rem;
  font-weight: 500;
  line-height: 1.15;
}
</style>

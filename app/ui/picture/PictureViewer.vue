<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import AppIcon from '../AppIcon.vue'
import type { Point } from './geometry.ts'
import { usePictureView } from './usePictureView.ts'
import type { Frame } from './usePictureView.ts'

export interface SvgMedia {
  markup: string
  width: number
  height: number
  element: Element
  label?: string
}

/** 全屏看一张图或流程图。内容从页面上原来的位置放大出来，关上时回到原处。 */
const props = defineProps<{
  /** 页面上的那张图，已经加载完。 */
  picture?: HTMLImageElement
  /** 页面上的矢量图（如 Mermaid）。 */
  svg?: SvgMedia
  /** 在屏幕上点了哪里，从这里开始放大。 */
  at: Point
}>()
const emit = defineEmits<{ close: [] }>()

const dialog = ref<HTMLDialogElement>()
const shown = ref(false)
const size = props.svg
  ? { width: Math.max(1, props.svg.width), height: Math.max(1, props.svg.height) }
  : { width: props.picture!.naturalWidth, height: props.picture!.naturalHeight }

const caption = computed(() => {
  const raw = (props.svg ? props.svg.label : props.picture?.alt)?.trim() ?? ''
  if (!raw || /\.(png|jpe?g|gif|webp|avif|svg)$/i.test(raw) || /^image$/i.test(raw)) return ''
  return raw
})

function inPage(): Frame {
  const el = props.svg ? props.svg.element : props.picture!
  const box = el.getBoundingClientRect()
  const round = props.svg ? 0 : (Number.parseFloat(getComputedStyle(el).borderRadius) || 0)
  return { scale: box.width / size.width, x: box.left, y: box.top, round }
}

const view = usePictureView(size, inPage(), () => void close())
const { frame, dragging, canShrink, canGrow } = view
const percent = computed(() => `${Math.round(frame.value.scale * 100)}%`)
const placed = computed(() => {
  const { scale, x, y, round } = frame.value
  return { width: `${size.width}px`, height: `${size.height}px`, transform: `translate(${x}px, ${y}px) scale(${scale})`, borderRadius: `${round / scale}px` }
})

const room = () => ({ width: dialog.value!.clientWidth, height: dialog.value!.clientHeight })
const onResize = () => view.resize(room())

onMounted(() => {
  dialog.value!.showModal()
  void view.open(room(), props.at)
  shown.value = true
  addEventListener('resize', onResize)
})
onBeforeUnmount(() => removeEventListener('resize', onResize))

let closing = false
async function close() {
  if (closing) return
  closing = true
  shown.value = false
  await view.close(inPage())
  dialog.value?.close()
}

function onKey(event: KeyboardEvent) {
  if (!event.ctrlKey && !event.metaKey && !event.altKey && view.key(event.key)) event.preventDefault()
}
</script>

<template>
  <dialog ref="dialog" class="viewer" :class="{ shown }" aria-modal="true" :aria-label="caption ? `图片：${caption}` : svg ? '流程图' : '图片'" @cancel.prevent="close" @close="emit('close')" @keydown="onKey" @wheel.prevent="view.wheel">
    <div class="stage" :class="{ larger: canShrink, dragging }" @pointerdown="view.down" @pointermove="view.move" @pointerup="view.up" @pointercancel="view.up">
      <!-- eslint-disable-next-line vue/no-v-html -- 图在本机由 Mermaid 生成并清理 -->
      <div v-if="svg" class="media svg-media" :style="placed" v-html="svg.markup" />
      <img v-else-if="picture" class="media" :src="picture.currentSrc" :alt="picture.alt" :style="placed" decoding="sync" draggable="false">
    </div>
    <div class="tools">
      <button type="button" aria-label="缩小" data-tip="缩小" data-tip-key="-" data-tip-side="bottom" :aria-disabled="!canShrink" @click="view.zoomBy(1 / 1.5)">
        <AppIcon name="minus" />
      </button>
      <button type="button" class="scale-btn" aria-label="适应屏幕" data-tip="适应屏幕" data-tip-key="0" data-tip-side="bottom" :aria-disabled="!canShrink" @click="view.reset()">{{ percent }}</button>
      <button type="button" aria-label="放大" data-tip="放大" data-tip-key="+" data-tip-side="bottom" :aria-disabled="!canGrow" @click="view.zoomBy(1.5)">
        <AppIcon name="plus" />
      </button>
      <button type="button" aria-label="关闭" data-tip="关闭" data-tip-key="Esc" data-tip-side="bottom" autofocus @click="close">
        <AppIcon name="close" />
      </button>
    </div>
    <p v-if="caption" class="caption">{{ caption }}</p>
  </dialog>
</template>

<style scoped>
.viewer { position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; overflow: hidden; background: none; color: var(--ink); touch-action: none; }
.viewer::backdrop { background: none; }

/* 底色和正文一样，透明底的图在这里和在页面里看起来相同。 */
.viewer::before { content: ''; position: absolute; inset: 0; background: var(--panel); opacity: 0; transition: opacity .26s; }
.tools, .caption { opacity: 0; transition: opacity .2s; }
.shown::before, .shown .tools, .shown .caption { opacity: 1; }

.stage { position: absolute; inset: 0; user-select: none; }
.media { position: absolute; top: 0; left: 0; max-width: none; transform-origin: 0 0; cursor: zoom-in; }
.svg-media :deep(svg) { display: block; width: 100%; height: 100%; max-width: none; }
.stage.larger .media { cursor: grab; }
.stage.dragging, .stage.dragging .media { cursor: grabbing; }

.tools { position: absolute; top: .75rem; right: .75rem; display: flex; align-items: center; border-radius: 9999px; background: var(--ink); color: var(--on-ink); }
.tools button { display: grid; width: 2.75rem; height: 2.75rem; place-items: center; border-radius: 9999px; transition: background-color .16s, transform .1s; }
.tools .scale-btn { width: auto; min-width: 3.25rem; padding-inline: .5rem; font-size: .8125rem; font-variant-numeric: tabular-nums; }
.tools button:hover { background: color-mix(in srgb, var(--on-ink) 18%, transparent); }
.tools button:not([aria-disabled='true']):active { transform: scale(.93); }
.tools button:focus-visible { outline-offset: -4px; outline-color: var(--on-ink); border-radius: 9999px; }
.tools button[aria-disabled='true'] { cursor: default; background: none; }
.tools button[aria-disabled='true'] svg, .tools .scale-btn[aria-disabled='true'] { opacity: .45; }
.tools svg { width: 1.0625rem; height: 1.0625rem; }

.caption {
  position: absolute;
  bottom: 1rem;
  left: 50%;
  max-width: min(36rem, calc(100vw - 2rem));
  padding: .375rem .875rem;
  border: 1px solid var(--line);
  border-radius: 9999px;
  background: color-mix(in srgb, var(--panel) 88%, transparent);
  backdrop-filter: blur(8px);
  color: var(--mute);
  font-size: .875rem;
  text-align: center;
  transform: translateX(-50%);
  pointer-events: none;
}
</style>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { Point } from './geometry.ts'
import { usePictureView } from './usePictureView.ts'
import type { Frame } from './usePictureView.ts'

/** 全屏看一张图。图从页面上原来的位置放大出来，关上时回到原处。 */
const props = defineProps<{
  /** 页面上的那张图，已经加载完。 */
  picture: HTMLImageElement
  /** 在屏幕上点了哪里，从这里开始放大。 */
  at: Point
}>()
const emit = defineEmits<{ close: [] }>()

const dialog = ref<HTMLDialogElement>()
const shown = ref(false)
const size = { width: props.picture.naturalWidth, height: props.picture.naturalHeight }

function inPage(): Frame {
  const box = props.picture.getBoundingClientRect()
  return { scale: box.width / size.width, x: box.left, y: box.top, round: Number.parseFloat(getComputedStyle(props.picture).borderRadius) || 0 }
}

const view = usePictureView(size, inPage(), () => void close())
const { frame, dragging, canShrink, canGrow } = view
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
  <dialog ref="dialog" class="viewer" :class="{ shown }" :aria-label="picture.alt ? `图片：${picture.alt}` : '图片'" @cancel.prevent="close" @close="emit('close')" @keydown="onKey" @wheel.prevent="view.wheel">
    <div class="stage" :class="{ larger: canShrink, dragging }" @pointerdown="view.down" @pointermove="view.move" @pointerup="view.up" @pointercancel="view.up">
      <img :src="picture.currentSrc" :alt="picture.alt" :style="placed" decoding="sync" draggable="false">
    </div>
    <div class="tools">
      <button type="button" aria-label="缩小" title="缩小" :aria-disabled="!canShrink" @click="view.zoomBy(1 / 1.5)">
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10" /></svg>
      </button>
      <button type="button" aria-label="放大" title="放大" :aria-disabled="!canGrow" @click="view.zoomBy(1.5)">
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10" /></svg>
      </button>
      <button type="button" aria-label="关闭" title="关闭（Esc）" autofocus @click="close">
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" /></svg>
      </button>
    </div>
  </dialog>
</template>

<style scoped>
.viewer { position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; overflow: hidden; background: none; color: var(--ink); touch-action: none; }
.viewer::backdrop { background: none; }

/* 底色和正文一样，透明底的图在这里和在页面里看起来相同。 */
.viewer::before { content: ''; position: absolute; inset: 0; background: var(--panel); opacity: 0; transition: opacity .26s; }
.tools { opacity: 0; transition: opacity .2s; }
.shown::before, .shown .tools { opacity: 1; }

.stage { position: absolute; inset: 0; user-select: none; }
.stage img { position: absolute; top: 0; left: 0; max-width: none; transform-origin: 0 0; cursor: zoom-in; }
.stage.larger img { cursor: grab; }
.stage.dragging, .stage.dragging img { cursor: grabbing; }

.tools { position: absolute; top: .75rem; right: .75rem; display: flex; border-radius: 9999px; background: var(--ink); color: var(--on-ink); }
.tools button { display: grid; width: 2.75rem; height: 2.75rem; place-items: center; border-radius: 9999px; transition: background-color .2s; }
.tools button:hover { background: color-mix(in srgb, var(--on-ink) 18%, transparent); }
.tools button:focus-visible { outline-offset: -4px; outline-color: var(--on-ink); border-radius: 9999px; }
.tools button[aria-disabled='true'] { cursor: default; background: none; }
.tools button[aria-disabled='true'] svg { opacity: .35; }
.tools svg { width: 1rem; height: 1rem; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; }
</style>

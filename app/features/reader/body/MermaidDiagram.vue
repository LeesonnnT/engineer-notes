<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { Point } from '../../../ui/picture/geometry.ts'
import PictureViewer from '../../../ui/picture/PictureViewer.vue'
import type { SvgMedia } from '../../../ui/picture/PictureViewer.vue'
import { useNoteContext } from '../context.ts'

const props = defineProps<{ code: string }>()

const context = useNoteContext()
const frame = ref<HTMLElement>()
const svg = ref('')
const failed = ref(false)
const copied = ref(false)
const viewing = ref<{ at: Point, media: SvgMedia }>()
let copyTimer: ReturnType<typeof setTimeout> | undefined

function currentLook() {
  const root = document.documentElement
  const style = getComputedStyle(root)
  const color = (name: string) => style.getPropertyValue(`--${name}`).trim()
  return {
    ink: color('ink'), mute: color('mute'), line: color('line'), panel: color('panel'), well: color('well'),
    font: getComputedStyle(document.body).fontFamily, dark: root.classList.contains('dark'),
  }
}

async function draw() {
  try {
    svg.value = await context.drawDiagram(props.code, currentLook())
    failed.value = false
  }
  catch {
    failed.value = true
  }
}

function open(event: MouseEvent) {
  const el = frame.value?.querySelector('svg')
  if (!el) return
  const vb = el.viewBox.baseVal
  const box = el.getBoundingClientRect()
  const width = vb?.width || Number.parseFloat(el.getAttribute('width') ?? '') || box.width
  const height = vb?.height || Number.parseFloat(el.getAttribute('height') ?? '') || box.height
  if (!width || !height) return
  const at = event.detail
    ? { x: event.clientX, y: event.clientY }
    : { x: box.left + box.width / 2, y: box.top + box.height / 2 }
  viewing.value = { at, media: { markup: svg.value, width, height, element: el } }
}

async function copySource() {
  try {
    await navigator.clipboard.writeText(props.code.trimEnd())
    copied.value = true
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => { copied.value = false }, 1600)
  }
  catch { /* 忽略剪贴板权限拒绝 */ }
}

// 切换深浅色后重画一遍，颜色才跟得上。
let observer: MutationObserver | undefined
onMounted(() => {
  void draw()
  observer = new MutationObserver(() => void draw())
  observer.observe(document.documentElement, { attributeFilter: ['class'] })
})
onBeforeUnmount(() => {
  observer?.disconnect()
  clearTimeout(copyTimer)
})
</script>

<template>
  <figure v-if="svg" ref="frame" class="diagram ready">
    <div class="bar">
      <button type="button" class="tool" :class="{ done: copied }" @click.stop="copySource">{{ copied ? '已复制源码' : '源码' }}</button>
      <button type="button" class="tool" aria-label="放大流程图" @click="open">放大</button>
    </div>
    <!-- eslint-disable-next-line vue/no-v-html -- 图在本机生成，画图的库会先清理内容 -->
    <button type="button" class="canvas" :class="{ invisible: !!viewing }" aria-label="放大流程图" @click="open" v-html="svg" />
    <Teleport v-if="viewing" to="body">
      <PictureViewer :svg="viewing.media" :at="viewing.at" @close="viewing = undefined" />
    </Teleport>
  </figure>
  <div v-else class="diagram" :class="{ skeleton: !failed }">
    <p class="text-mute">{{ failed ? '这张图没画出来，下面是它的源码' : '正在画图…' }}</p>
    <pre v-if="failed">{{ code }}</pre>
  </div>
</template>

<style scoped>
.diagram { position: relative; margin-top: 1.25rem; padding: 1.25rem; overflow-x: auto; border: 1px solid color-mix(in srgb, var(--line) 80%, transparent); border-radius: 1rem; background: var(--well); scrollbar-width: thin; scrollbar-color: var(--track) transparent; }
.skeleton { display: grid; place-items: center; min-height: 11rem; font-size: .9375rem; animation: pulse 1.6s ease-in-out infinite; }
@keyframes pulse { 50% { opacity: .65; } }
.canvas { display: block; width: 100%; padding: 0; border: 0; background: none; cursor: zoom-in; }
.canvas :deep(svg) { display: block; max-width: none; margin-inline: auto; }
@media (min-width: 56rem) { .canvas :deep(svg) { max-width: 100%; } }
.bar {
  position: absolute;
  top: .5rem;
  right: .5rem;
  z-index: 1;
  display: flex;
  gap: .25rem;
  opacity: 0;
  transition: opacity .2s;
}
.diagram:hover .bar, .bar:focus-within { opacity: 1; }
@media (hover: none) {
  .bar { opacity: 1; }
  .ready { padding-top: 2.75rem; }
}
.tool {
  height: 1.875rem;
  padding-inline: .625rem;
  border: 1px solid var(--line);
  border-radius: .5rem;
  background: color-mix(in srgb, var(--panel) 94%, transparent);
  backdrop-filter: blur(6px);
  color: var(--ink);
  font-size: .8125rem;
  box-shadow: 0 .125rem .5rem rgb(10 14 31 / .08);
  transition: color .16s, background-color .16s, border-color .16s, transform .1s;
}
:global(.dark) .tool {
  border-color: color-mix(in srgb, var(--track) 65%, var(--line));
  background: color-mix(in srgb, var(--panel) 92%, transparent);
  box-shadow: 0 .25rem .75rem rgb(0 0 0 / .35);
}
.tool:hover { background: var(--hover); border-color: var(--track); color: var(--ink); }
.tool:active { transform: scale(.95); }
.tool.done { color: var(--accent, var(--ink)); }
pre { margin-top: .75rem; font: .9375rem/1.7 var(--font-mono); }
</style>

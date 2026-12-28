<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { stackLayers } from '../../core/queries.ts'
import type { DomainNode } from '../../core/types.ts'
import { splitPlate, stackGeometry } from './stack-geometry.ts'

const props = defineProps<{ domains: DomainNode[], selected: string }>()
const emit = defineEmits<{ select: [id: string] }>()

const layers = computed(() => stackLayers(props.domains))
const pillars = computed(() => props.domains.filter(d => d.place === 'pillar'))
const spaces = computed(() => props.domains.filter(d => d.place === 'space'))
const geometry = computed(() =>
  stackGeometry(layers.value.length, layers.value.findIndex(l => l.some(d => d.id === props.selected))))
const rodTop = computed(() => geometry.value.labelTop(layers.value.length - 1) - 26)

const u = (n: number) => `calc(var(--u) * ${n.toFixed(2)})`
const colorOf = (d: DomainNode) => d.color ?? 'var(--ink)'

const stage = ref<HTMLElement>()
const scene = ref<HTMLElement>()
const hovered = ref<string | null>(null)
const order = computed(() => [...layers.value.slice().reverse().flat(), ...pillars.value, ...spaces.value].map(d => d.id))

// 用 rAF 直接写 CSS 变量，移动鼠标时不触发整棵组件重渲染，跟手且不掉帧。
const current = { x: 0, z: 0 }
const target = { x: 0, z: 0 }
let frame = 0
let lastTime = 0

function tick(now: number) {
  const dt = Math.min(32, lastTime ? now - lastTime : 16)
  lastTime = now
  // 按帧长做指数趋近，60Hz/120Hz/144Hz 屏幕上手感一致。
  const alpha = 1 - Math.exp(-dt * 0.022)
  current.x += (target.x - current.x) * alpha
  current.z += (target.z - current.z) * alpha
  const el = scene.value
  if (el) {
    el.style.setProperty('--tilt-x', `${current.x.toFixed(3)}deg`)
    el.style.setProperty('--tilt-z', `${current.z.toFixed(3)}deg`)
  }
  if (Math.abs(target.x - current.x) > 0.01 || Math.abs(target.z - current.z) > 0.01) {
    frame = requestAnimationFrame(tick)
  }
  else {
    current.x = target.x
    current.z = target.z
    if (el) {
      el.style.setProperty('--tilt-x', `${target.x}deg`)
      el.style.setProperty('--tilt-z', `${target.z}deg`)
    }
    frame = 0
    lastTime = 0
  }
}
function wake() {
  if (!frame) frame = requestAnimationFrame(tick)
}

function onMove(event: PointerEvent) {
  if (event.pointerType !== 'mouse') return
  const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
  target.x = -((event.clientY - box.top) / box.height - 0.5) * 5
  target.z = ((event.clientX - box.left) / box.width - 0.5) * 6
  wake()
}
function onLeave() {
  target.x = 0
  target.z = 0
  hovered.value = null
  wake()
}
onBeforeUnmount(() => cancelAnimationFrame(frame))

function step(id: string, delta: -1 | 1) {
  const list = order.value
  const at = list.indexOf(id)
  if (at < 0) return
  const next = list[(at + delta + list.length) % list.length]!
  emit('select', next)
  stage.value?.querySelector<HTMLButtonElement>(`.label[data-domain="${next}"]`)?.focus({ preventScroll: true })
}
</script>

<template>
  <div class="fit">
  <div ref="stage" class="stage" @pointermove="onMove" @pointerleave="onLeave">
    <!-- 板子只是给鼠标用的大按钮，键盘和读屏走右侧的文字标签 -->
    <div ref="scene" class="scene" aria-hidden="true">
      <div class="shadow" />
      <template v-for="(layer, i) in layers" :key="i">
        <button
          v-for="(domain, j) in layer"
          :key="domain.id"
          type="button"
          tabindex="-1"
          class="plate"
          :class="{ on: domain.id === selected, hot: domain.id === hovered }"
          :style="{
            '--c': colorOf(domain),
            'left': u(splitPlate(layer.length, j).left),
            'width': u(splitPlate(layer.length, j).width),
            'transform': `translateZ(${u(geometry.lift(i))})`,
          }"
          @pointerenter="hovered = domain.id"
          @pointerleave="hovered === domain.id && (hovered = null)"
          @click="emit('select', domain.id)"
        />
      </template>
    </div>

    <button
      v-for="(pillar, i) in pillars"
      :key="pillar.id"
      type="button"
      tabindex="-1"
      class="rod"
      :class="{ on: pillar.id === selected, hot: pillar.id === hovered }"
      aria-hidden="true"
      :style="{ '--c': colorOf(pillar), 'top': u(rodTop), 'marginLeft': u(-9 * i) }"
      @pointerenter="hovered = pillar.id"
      @pointerleave="hovered === pillar.id && (hovered = null)"
      @click="emit('select', pillar.id)"
    />

    <div v-for="(layer, i) in layers" :key="i" class="tag" :class="{ on: layer.some(d => d.id === selected), hot: layer.some(d => d.id === hovered) }" :style="{ transform: `translateY(${u(geometry.labelTop(i))})` }">
      <button
        v-for="domain in layer"
        :key="domain.id"
        type="button"
        class="label"
        :class="{ hot: domain.id === hovered }"
        :data-domain="domain.id"
        :aria-pressed="domain.id === selected"
        @pointerenter="hovered = domain.id"
        @pointerleave="hovered === domain.id && (hovered = null)"
        @keydown.up.prevent="step(domain.id, -1)"
        @keydown.down.prevent="step(domain.id, 1)"
        @click="emit('select', domain.id)"
      >
        <i :style="{ background: colorOf(domain) }" />{{ domain.name }}
      </button>
    </div>
    <div v-if="pillars.length" class="tag" :class="{ on: pillars.some(p => p.id === selected), hot: pillars.some(p => p.id === hovered) }" :style="{ transform: `translateY(${u(522)})` }">
      <button
        v-for="pillar in pillars"
        :key="pillar.id"
        type="button"
        class="label"
        :class="{ hot: pillar.id === hovered }"
        :data-domain="pillar.id"
        :aria-pressed="pillar.id === selected"
        @pointerenter="hovered = pillar.id"
        @pointerleave="hovered === pillar.id && (hovered = null)"
        @keydown.up.prevent="step(pillar.id, -1)"
        @keydown.down.prevent="step(pillar.id, 1)"
        @click="emit('select', pillar.id)"
      >
        <i :style="{ background: colorOf(pillar) }" />{{ pillar.name }}
      </button>
    </div>

    <div v-if="spaces.length" class="spaces">
      <button
        v-for="domain in spaces"
        :key="domain.id"
        type="button"
        class="label"
        :class="{ hot: domain.id === hovered }"
        :data-domain="domain.id"
        :aria-pressed="domain.id === selected"
        @pointerenter="hovered = domain.id"
        @pointerleave="hovered === domain.id && (hovered = null)"
        @keydown.up.prevent="step(domain.id, -1)"
        @keydown.down.prevent="step(domain.id, 1)"
        @click="emit('select', domain.id)"
      >
        <b :style="{ '--c': colorOf(domain) }" />{{ domain.name }}
      </button>
    </div>
  </div>
  </div>
</template>

<style scoped>
.fit { container-type: inline-size; }

/*
 * --u 是设计稿里的 1 像素。窗口变矮或变窄时整张图一起缩小，右侧文字大小不变。
 * 466 是图形的总宽，--labels 是给右侧文字留的宽度。
 */
.stage {
  --labels: 12.25rem;
  --u: min(.0625rem, (100dvh - 5.5rem) / 640, (100cqw - var(--labels)) / 466);
  --x: calc(var(--u) * 322 + (100cqw - var(--u) * 466 - var(--labels)) / 2);
  --rod: calc(var(--x) + var(--u) * 122);
  position: relative;
  height: calc(var(--u) * 640);
}

.scene {
  --tilt-x: 0deg;
  --tilt-z: 0deg;
  position: absolute;
  left: calc(var(--x) - var(--u) * 260);
  top: calc(var(--u) * 318);
  width: calc(var(--u) * 300);
  height: calc(var(--u) * 300);
  transform-style: preserve-3d;
  transform: rotateX(calc(58deg + var(--tilt-x))) rotateZ(calc(-45deg + var(--tilt-z)));
  will-change: transform;
}

.shadow {
  position: absolute;
  inset: calc(var(--u) * 10);
  border-radius: calc(var(--u) * 40);
  background: rgb(30 40 110 / .32);
  filter: blur(calc(var(--u) * 30));
  transform: translateZ(calc(var(--u) * -50));
}
:global(.dark) .shadow { background: rgb(0 0 0 / .7); }

.plate {
  --edge: color-mix(in srgb, color-mix(in srgb, var(--c) 72%, black) 50%, transparent);
  position: absolute;
  top: 0;
  height: 100%;
  border: 1px solid rgb(255 255 255 / .75);
  border-radius: calc(var(--u) * 30);
  background-color: color-mix(in srgb, var(--c) 60%, transparent);
  background-image:
    linear-gradient(rgb(255 255 255 / .2) 1px, transparent 1px),
    linear-gradient(90deg, rgb(255 255 255 / .2) 1px, transparent 1px);
  background-size: calc(var(--u) * 30) calc(var(--u) * 30);
  box-shadow:
    calc(var(--u) * -1) calc(var(--u) * 1) 0 var(--edge), calc(var(--u) * -2) calc(var(--u) * 2) 0 var(--edge),
    calc(var(--u) * -3) calc(var(--u) * 3) 0 var(--edge), calc(var(--u) * -4) calc(var(--u) * 4) 0 var(--edge),
    calc(var(--u) * -5) calc(var(--u) * 5) 0 var(--edge), calc(var(--u) * -6) calc(var(--u) * 6) 0 var(--edge),
    calc(var(--u) * -7) calc(var(--u) * 7) 0 var(--edge);
  opacity: .62;
  will-change: transform, opacity;
  transition: transform .34s var(--ease-snappy), opacity .12s ease-out, background-color .14s ease-out, border-color .12s ease-out;
  animation: part .52s var(--ease-snappy) backwards;
}
.plate.on {
  --edge: color-mix(in srgb, var(--c) 72%, black);
  background-color: color-mix(in srgb, var(--c) 96%, transparent);
  opacity: 1;
}
.plate:not(.on):hover, .plate:not(.on).hot { opacity: .88; border-color: rgb(255 255 255 / .95); }
:global(.dark) .plate { border-color: rgb(255 255 255 / .38); }
:global(.dark) .plate:not(.on):hover, :global(.dark) .plate:not(.on).hot { border-color: rgb(255 255 255 / .68); }
@keyframes part { from { transform: translateZ(0); } }

.rod {
  position: absolute;
  left: var(--rod);
  bottom: calc(var(--u) * 118);
  width: calc(var(--u) * 8);
  padding: 0;
  border: 0;
  transform: translateX(-50%) scaleX(.25);
  background: var(--c);
  transition: top .34s var(--ease-snappy), transform .12s ease-out, opacity .12s;
}
/* 放大点击和悬停热区，细杆也能顺手点到 */
.rod::before { content: ''; position: absolute; inset: 0 -10px; }
.rod.hot:not(.on) { transform: translateX(-50%) scaleX(.65); }
.rod.on { transform: translateX(-50%); }

.tag {
  position: absolute;
  top: 0;
  left: var(--rod);
  display: flex;
  align-items: center;
  height: 2.75rem;
  margin-top: -1.375rem;
  white-space: nowrap;
  will-change: transform;
  transition: transform .34s var(--ease-snappy);
}
.tag::before {
  content: '';
  width: calc(var(--u) * 22);
  height: 1px;
  margin-right: .625rem;
  background: var(--track);
  transition: background-color .14s ease-out;
}
.tag.hot::before, .tag.on::before { background: var(--ink); }

.label {
  display: inline-flex;
  align-items: center;
  gap: .5rem;
  height: 2.75rem;
  margin-right: 1rem;
  color: var(--mute);
  transition: color .1s ease-out, transform .1s ease-out;
}
.label:hover, .label.hot { color: var(--ink); }
.label:active { transform: scale(.97); }
.label[aria-pressed='true'] { color: var(--ink); font-weight: 600; }
.label i { width: .5625rem; height: .5625rem; border-radius: 50%; transition: transform .12s var(--ease-snappy); }
.label:hover i, .label.hot i, .label[aria-pressed='true'] i { transform: scale(1.25); }

.spaces {
  position: absolute;
  left: calc(var(--x) - var(--u) * 322);
  bottom: 0;
  display: flex;
}
.label b {
  width: .8125rem;
  height: .8125rem;
  margin-inline: .25rem;
  border-radius: .1875rem;
  background: var(--c);
  opacity: .62;
  transform: scaleY(.55) rotate(45deg);
  transition: opacity .2s, transform .35s var(--ease-spring);
}
.label[aria-pressed='true'] b { opacity: 1; transform: translateY(-.1875rem) scaleY(.55) rotate(45deg); }

/* 手机上只留立体图，领域名称由下面的 DomainChips 显示。 */
@media (width < 56rem) {
  .stage { --labels: 0rem; --u: min(100cqw / 466, 40svh / 600); height: calc(var(--u) * 600); }
  .tag, .spaces { display: none; }
  /* 没有文字说明的竖线看不懂，选中「工具」时才显示 */
  .rod { transition: opacity .2s, transform .2s; }
  .rod:not(.on) { opacity: 0; }
}
</style>

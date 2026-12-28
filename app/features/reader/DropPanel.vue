<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'

/** 点按钮打开的面板，贴在按钮下面。窄屏左右撑满；按钮没显示出来时，从顶栏下面展开。 */
const props = defineProps<{ id: string, anchor?: HTMLElement, side: 'left' | 'right' }>()
const emit = defineEmits<{ open: [], toggle: [open: boolean] }>()

const panel = ref<HTMLElement>()
const spot = ref<Record<string, string>>({})

function onToggle(event: ToggleEvent) {
  if (event.newState === 'open') place()
}
/** 网速慢时，页面还没接管完就能点开，那时里面是空的，接管后补上。 */
onMounted(() => nextTick(() => { if (panel.value?.matches(':popover-open')) place() }))
function place() {
  emit('open')
  const at = props.anchor?.getBoundingClientRect()
  if (!at?.width) return void (spot.value = {})
  const gap = props.side === 'left' ? at.left : document.documentElement.clientWidth - at.right
  // 按钮太靠边时往回挪，整个面板都看得见。
  spot.value = { '--top': `${at.bottom + 4}px`, [`--${props.side}`]: `min(${gap}px, 100vw - 24.75rem)` }
}
defineExpose({ hide: () => panel.value?.hidePopover() })
</script>

<template>
  <div :id="id" ref="panel" popover class="panel thin-scroll bg-panel dark:bg-well" data-scrolls :style="spot" @beforetoggle="onToggle" @toggle="$emit('toggle', $event.newState === 'open')"><slot /></div>
</template>

<style scoped>
.panel {
  position: fixed;
  --top: 3.75rem;
  inset: var(--top) var(--right, auto) auto var(--left, auto);
  width: 24rem;
  max-height: min(34rem, 100dvh - var(--top) - 1.5rem);
  margin: 0;
  padding: 1rem 1rem 1rem 1.125rem;
  border: 1px solid var(--line);
  border-radius: 1.125rem;
  color: var(--ink);
  box-shadow: 0 1rem 3rem rgb(10 14 31 / .16);
  opacity: 0;
  transform: translateY(-.25rem);
  transition: opacity .12s ease-out, transform .16s var(--ease-snappy), overlay .16s allow-discrete, display .16s allow-discrete;
}
.panel:popover-open { opacity: 1; transform: none; }
:global(.dark) .panel {
  border-color: color-mix(in srgb, var(--track) 65%, var(--line));
  box-shadow: 0 1.25rem 3.5rem rgb(0 0 0 / .55);
}
@starting-style { .panel:popover-open { opacity: 0; transform: translateY(-.25rem); } }

@media (width < 56rem) {
  .panel { inset: var(--top) .75rem auto; width: auto; }
}
</style>

<script setup lang="ts">
import { ref } from 'vue'

/** 点按钮打开的面板。宽屏贴在按钮下面，窄屏从顶栏下面展开，左右撑满。 */
const props = defineProps<{ id: string, anchor?: HTMLElement, side: 'left' | 'right' }>()
defineEmits<{ toggle: [] }>()

const panel = ref<HTMLElement>()
const spot = ref<Record<string, string>>({ '--top': '0px' })

function onToggle(event: ToggleEvent) {
  const at = props.anchor?.getBoundingClientRect()
  if (event.newState !== 'open' || !at) return
  const gap = props.side === 'left' ? at.left : document.documentElement.clientWidth - at.right
  spot.value = { '--top': `${at.bottom + 4}px`, [`--${props.side}`]: `${gap}px` }
}
defineExpose({ hide: () => panel.value?.hidePopover() })
</script>

<template>
  <div :id="id" ref="panel" popover class="panel thin-scroll bg-panel dark:bg-well" data-scrolls :style="spot" @beforetoggle="onToggle" @toggle="$emit('toggle')"><slot /></div>
</template>

<style scoped>
.panel {
  position: fixed;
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
  transform: translateY(-.375rem);
  transition: opacity .16s, transform .24s var(--ease-settle), overlay .24s allow-discrete, display .24s allow-discrete;
}
.panel:popover-open { opacity: 1; transform: none; }
@starting-style { .panel:popover-open { opacity: 0; transform: translateY(-.375rem); } }

@media (width < 56rem) {
  .panel { inset: 3.75rem .75rem auto; width: auto; max-height: min(34rem, 100dvh - 7rem); }
}
</style>

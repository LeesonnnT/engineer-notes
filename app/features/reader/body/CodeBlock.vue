<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import MermaidDiagram from './MermaidDiagram.vue'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ code?: string, language?: string, filename?: string, highlights?: number[], meta?: string }>()

const state = ref<'idle' | 'done' | 'failed'>('idle')
const words = { idle: '复制', done: '已复制', failed: '没复制成' }
let timer: ReturnType<typeof setTimeout> | undefined

async function copy() {
  try {
    await navigator.clipboard.writeText((props.code ?? '').trimEnd())
    state.value = 'done'
  }
  catch {
    state.value = 'failed'
  }
  clearTimeout(timer)
  timer = setTimeout(() => { state.value = 'idle' }, 1600)
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <MermaidDiagram v-if="language === 'mermaid'" :code="code ?? ''" />
  <div v-else class="code">
    <pre v-bind="$attrs" tabindex="0"><slot /></pre>
    <button type="button" aria-live="polite" @click="copy">{{ words[state] }}</button>
  </div>
</template>

<style scoped>
.code { position: relative; margin-top: 1.25rem; }
pre {
  overflow-x: auto;
  padding: 1.125rem 1.375rem;
  border-radius: 1rem;
  background: var(--well);
  font: .9375rem/1.7 var(--font-mono);
  scrollbar-width: thin;
  scrollbar-color: var(--track) transparent;
}
button {
  position: absolute;
  top: .5rem;
  right: .5rem;
  width: 5.25rem;
  height: 2rem;
  border-radius: .625rem;
  background: var(--panel);
  color: var(--mute);
  font-size: .8125rem;
  text-align: center;
  opacity: 0;
  transition: opacity .2s, color .2s;
}
.code:hover button, button:focus-visible { opacity: 1; }
/* 触屏没有悬停，按钮一直显示，代码让出右上角 */
@media (hover: none) {
  button { opacity: 1; }
  pre { padding-top: 3rem; }
}
button:hover { color: var(--ink); }
</style>

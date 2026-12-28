<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import MermaidDiagram from './MermaidDiagram.vue'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ code?: string, language?: string, filename?: string, highlights?: number[], meta?: string }>()

const LANG_NAMES: Record<string, string> = {
  js: 'JavaScript',
  jsx: 'JSX',
  ts: 'TypeScript',
  tsx: 'TSX',
  py: 'Python',
  python: 'Python',
  cpp: 'C++',
  md: 'Markdown',
  sh: 'Shell',
  bash: 'Bash',
  sql: 'SQL',
  html: 'HTML',
  css: 'CSS',
  json: 'JSON',
  yaml: 'YAML',
  yml: 'YAML',
  xml: 'XML',
  java: 'Java',
  go: 'Go',
  vue: 'Vue',
  nginx: 'Nginx',
}
const label = computed(() => {
  if (props.filename) return props.filename
  const lang = props.language?.trim().toLowerCase()
  if (!lang || lang === 'text' || lang === 'plain' || lang === 'txt') return ''
  return LANG_NAMES[lang] ?? lang
})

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
  <div v-else class="code" :class="{ titled: label }">
    <div v-if="label" class="head">
      <span class="lang">{{ label }}</span>
      <button type="button" class="copy-bar" :class="{ done: state === 'done' }" aria-live="polite" @click="copy">
        <svg v-if="state === 'done'" class="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5" /></svg>
        <svg v-else class="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" /><path d="M3.5 10.5h-.5a1.5 1.5 0 0 1-1.5-1.5V3A1.5 1.5 0 0 1 3 1.5h6A1.5 1.5 0 0 1 10.5 3v.5" /></svg>
        <span>{{ words[state] }}</span>
      </button>
    </div>
    <pre v-bind="$attrs" tabindex="0"><slot /></pre>
    <button v-if="!label" type="button" class="copy-float" :class="{ done: state === 'done' }" aria-live="polite" @click="copy">
      <svg v-if="state === 'done'" class="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5" /></svg>
      <svg v-else class="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" /><path d="M3.5 10.5h-.5a1.5 1.5 0 0 1-1.5-1.5V3A1.5 1.5 0 0 1 3 1.5h6A1.5 1.5 0 0 1 10.5 3v.5" /></svg>
      <span>{{ words[state] }}</span>
    </button>
  </div>
</template>

<style scoped>
.code { position: relative; margin-top: 1.25rem; border-radius: 1rem; background: var(--well); overflow: hidden; }
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: .75rem;
  padding: .4375rem .625rem .4375rem 1.25rem;
  border-bottom: 1px solid var(--line);
}
.lang { color: var(--mute); font: .75rem/1 var(--font-mono); letter-spacing: .02em; }

pre {
  overflow-x: auto;
  padding: 1.125rem 1.375rem;
  background: transparent;
  font: .9375rem/1.7 var(--font-mono);
  scrollbar-width: thin;
  scrollbar-color: var(--track) transparent;
}
.titled pre { padding-top: .9375rem; }

.copy-bar, .copy-float {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: .3125rem;
  height: 1.875rem;
  padding-inline: .625rem;
  border-radius: .5rem;
  color: var(--mute);
  font-size: .8125rem;
  transition: opacity .2s, color .2s, background-color .2s;
}
.copy-bar:hover { background: var(--hover); color: var(--ink); }
.copy-bar.done, .copy-float.done { color: var(--accent, var(--ink)); }

.copy-float {
  position: absolute;
  top: .5rem;
  right: .5rem;
  background: var(--panel);
  opacity: 0;
}
.code:hover .copy-float, .copy-float:focus-visible, .copy-float.done { opacity: 1; }
/* 触屏没有悬停，无标题栏时按钮一直显示，代码让出右上角 */
@media (hover: none) {
  .copy-float { opacity: 1; }
  .code:not(.titled) pre { padding-top: 3rem; }
}
.copy-float:hover { color: var(--ink); }
</style>

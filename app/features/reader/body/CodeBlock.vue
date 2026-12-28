<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import AppIcon from '../../../ui/AppIcon.vue'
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
      <button type="button" class="copy-bar" :class="{ done: state === 'done' }" :aria-label="state === 'idle' ? '复制代码' : words[state]" aria-live="polite" @click="copy">
        <AppIcon :name="state === 'done' ? 'check' : 'copy'" class="size-4" />
        <span>{{ words[state] }}</span>
      </button>
    </div>
    <pre v-bind="$attrs" tabindex="0"><slot /></pre>
    <button v-if="!label" type="button" class="copy-float" :class="{ done: state === 'done' }" :aria-label="state === 'idle' ? '复制代码' : words[state]" aria-live="polite" @click="copy">
      <AppIcon :name="state === 'done' ? 'check' : 'copy'" class="size-4" />
      <span>{{ words[state] }}</span>
    </button>
  </div>
</template>

<style scoped>
.code { position: relative; margin-top: 1.25rem; border: 1px solid color-mix(in srgb, var(--line) 80%, transparent); border-radius: 1rem; background: var(--well); overflow: hidden; }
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
pre :deep(code) { display: block; }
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
  transition: opacity .16s, color .16s, background-color .16s, border-color .16s, transform .1s;
}
.copy-bar:hover { background: var(--hover); color: var(--ink); }
.copy-bar:active, .copy-float:active { transform: scale(.95); }
.copy-bar.done, .copy-float.done { color: var(--accent, var(--ink)); }

.copy-float {
  position: absolute;
  top: .5rem;
  right: .5rem;
  border: 1px solid var(--line);
  background: color-mix(in srgb, var(--panel) 94%, transparent);
  color: var(--ink);
  backdrop-filter: blur(6px);
  box-shadow: 0 .125rem .5rem rgb(10 14 31 / .08);
  opacity: 0;
}
:global(.dark) .copy-float {
  border-color: color-mix(in srgb, var(--track) 65%, var(--line));
  background: color-mix(in srgb, var(--panel) 92%, transparent);
  box-shadow: 0 .25rem .75rem rgb(0 0 0 / .35);
}
.code:hover .copy-float, .copy-float:focus-visible, .copy-float.done { opacity: 1; }
/* 触屏没有悬停，无标题栏时按钮一直显示，代码让出右上角 */
@media (hover: none) {
  .copy-float { opacity: 1; }
  .code:not(.titled) pre { padding-top: 3rem; }
}
.copy-float:hover { background: var(--hover); border-color: var(--track); color: var(--ink); }
</style>

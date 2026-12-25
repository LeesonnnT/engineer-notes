<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useNoteContext } from '../context.ts'

const props = defineProps<{ code: string }>()

const context = useNoteContext()
const svg = ref('')
const failed = ref(false)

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
  }
  catch {
    failed.value = true
  }
}

// 切换深浅色后重画一遍，颜色才跟得上。
let observer: MutationObserver | undefined
onMounted(() => {
  void draw()
  observer = new MutationObserver(() => void draw())
  observer.observe(document.documentElement, { attributeFilter: ['class'] })
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- 图在本机生成，画图的库会先清理内容 -->
  <figure v-if="svg" class="diagram" v-html="svg" />
  <div v-else class="diagram">
    <p class="text-mute">{{ failed ? '这张图没画出来，下面是它的源码' : '正在画图' }}</p>
    <pre v-if="failed">{{ code }}</pre>
  </div>
</template>

<style scoped>
.diagram { margin-top: 1.25rem; padding: 1.25rem; overflow-x: auto; border-radius: 1rem; background: var(--well); scrollbar-width: thin; scrollbar-color: var(--track) transparent; }
.diagram :deep(svg) { display: block; max-width: none; margin-inline: auto; }
@media (min-width: 56rem) { .diagram :deep(svg) { max-width: 100%; } }
pre { margin-top: .75rem; font: .9375rem/1.7 var(--font-mono); }
</style>

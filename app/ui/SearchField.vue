<script setup lang="ts">
import { ref } from 'vue'
import AppIcon from './AppIcon.vue'

defineProps<{ placeholder: string, shortcut?: string }>()
const emit = defineEmits<{ submit: [], focus: [], move: [delta: -1 | 1] }>()
const query = defineModel<string>({ required: true })

const input = ref<HTMLInputElement>()
const focused = ref(false)
let swallowSlash = false

function onBeforeInput(event: Event) {
  const e = event as InputEvent
  if (swallowSlash && e.data === '/') {
    swallowSlash = false
    e.preventDefault()
  }
}

function onKeydown(event: KeyboardEvent) {
  if (event.isComposing) return
  if (event.key === 'Enter') {
    emit('submit')
  }
  else if (event.key === 'Escape') {
    if (query.value) query.value = ''
    else input.value?.blur()
  }
  else if (query.value.trim() && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
    event.preventDefault()
    emit('move', event.key === 'ArrowDown' ? 1 : -1)
  }
}

function clear() {
  query.value = ''
  input.value?.focus()
}

function focus(fromSlash = false) {
  if (fromSlash) {
    swallowSlash = true
    const done = () => { swallowSlash = false }
    window.addEventListener('keyup', done, { once: true })
    setTimeout(done, 120)
  }
  input.value?.focus()
}

defineExpose({
  focus,
  blur: () => input.value?.blur(),
})
</script>

<template>
  <label class="flex h-11 items-center gap-2.5 border border-line/85 px-4 transition-[border-color,background-color] duration-150 hover:border-track focus-within:border-transparent focus-within:outline-2 focus-within:outline-[var(--focus)]">
    <AppIcon name="search" class="size-[1.0625rem] shrink-0 text-mute transition-colors" :class="{ 'text-ink': focused || query }" />
    <input
      ref="input"
      v-model="query"
      type="text"
      autocomplete="off"
      spellcheck="false"
      :aria-label="placeholder"
      :placeholder="placeholder"
      class="min-w-0 flex-1 bg-transparent outline-none placeholder:text-mute max-wide:text-base"
      @beforeinput="onBeforeInput"
      @focus="focused = true; $emit('focus')"
      @blur="focused = false"
      @keydown="onKeydown"
    >
    <!-- 一直占着位置，清空按钮和快捷键提示切换时输入框不会变窄 -->
    <span class="-mr-1.5 grid size-6 shrink-0 place-items-center">
      <button v-if="query" type="button" aria-label="清空搜索" class="grid size-6 place-items-center rounded-full text-mute transition-[background-color,color,transform] duration-100 hover:bg-hover hover:text-ink active:scale-90" @click="clear">
        <AppIcon name="close" class="size-3.5" />
      </button>
      <kbd v-else-if="shortcut && !focused" aria-hidden="true" class="grid h-5 min-w-5 place-items-center rounded-md border border-line px-1 font-mono text-[.75rem] leading-none text-mute max-wide:hidden">{{ shortcut }}</kbd>
    </span>
  </label>
</template>

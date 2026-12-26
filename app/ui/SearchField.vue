<script setup lang="ts">
defineProps<{ placeholder: string }>()
defineEmits<{ submit: [], focus: [] }>()
const query = defineModel<string>({ required: true })
</script>

<template>
  <label class="flex h-11 items-center gap-2.5 px-4 focus-within:outline-2 focus-within:outline-[var(--focus)]">
    <svg class="size-4 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
      <circle cx="7" cy="7" r="5" /><path d="M11 11l3.5 3.5" />
    </svg>
    <input
      v-model="query"
      type="text"
      autocomplete="off"
      spellcheck="false"
      :aria-label="placeholder"
      :placeholder="placeholder"
      class="min-w-0 flex-1 bg-transparent outline-none placeholder:text-mute max-wide:text-base"
      @focus="$emit('focus')"
      @keydown.esc="query = ''"
      @keydown.enter="!$event.isComposing && $emit('submit')"
    >
    <!-- 一直占着位置，出现时输入框不会变窄 -->
    <button type="button" aria-label="清空搜索" class="-mr-1.5 grid size-6 place-items-center rounded-full text-mute transition-opacity hover:text-ink" :class="query ? '' : 'invisible opacity-0'" @click="query = ''">
      <svg class="size-3" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" /></svg>
    </button>
  </label>
</template>

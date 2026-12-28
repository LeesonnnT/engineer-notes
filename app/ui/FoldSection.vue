<script setup lang="ts">
import { ref, useId } from 'vue'
import AppIcon from './AppIcon.vue'

/** 展开和收起带平滑高度过渡的折叠区，替代原生没有动效的 details。 */
const props = defineProps<{ label: string, defaultOpen?: boolean }>()
const open = ref(Boolean(props.defaultOpen))
const id = useId()
</script>

<template>
  <div>
    <button
      type="button"
      class="inline-flex items-center gap-1.5 rounded-[.5625rem] px-3 py-2 text-mute transition-[background-color,color,transform] duration-100 hover:bg-hover hover:text-ink active:scale-[.98]"
      :aria-expanded="open"
      :aria-controls="id"
      @click="open = !open"
    >
      <AppIcon
        name="caret-right"
        class="size-3.5 shrink-0 transition-transform duration-200 ease-[var(--ease-snappy)]"
        :class="{ 'rotate-90': open }"
      />
      <span>{{ label }}</span>
    </button>
    <div :id="id" class="fold" :class="{ open }" :inert="!open || undefined">
      <div class="fold-inner">
        <slot />
      </div>
    </div>
  </div>
</template>

<style scoped>
.fold {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  visibility: hidden;
  transition:
    grid-template-rows .24s var(--ease-snappy),
    opacity .18s ease-out,
    visibility 0s .24s;
}
.fold.open {
  grid-template-rows: 1fr;
  opacity: 1;
  visibility: visible;
  transition:
    grid-template-rows .26s var(--ease-snappy),
    opacity .2s ease-out .03s,
    visibility 0s;
}
.fold-inner {
  overflow: hidden;
  min-height: 0;
  transform: translateY(-.25rem);
  transition: transform .24s var(--ease-snappy);
}
.fold.open > .fold-inner {
  transform: none;
}
</style>

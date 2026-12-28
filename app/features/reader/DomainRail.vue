<script setup lang="ts">
import { computed } from 'vue'
import type { DomainNode } from '../../core/types.ts'

/** active 为空时（比如正在搜索）不显示选中的胶囊。 */
const props = defineProps<{ domains: DomainNode[], active: string }>()
defineEmits<{ select: [id: string] }>()
const at = computed(() => props.domains.findIndex(d => d.id === props.active))
</script>

<template>
  <div class="rail relative flex flex-col">
    <div class="pill" aria-hidden="true" :style="{ transform: `translateY(${Math.max(0, at) * 100}%)`, opacity: at < 0 ? 0 : 1 }" />
    <button
      v-for="domain in domains"
      :key="domain.id"
      type="button"
      :aria-pressed="domain.id === active"
      class="relative flex h-(--row) shrink-0 items-center gap-2.5 rounded-[.625rem] px-3 transition-[background-color,color,transform] duration-100 active:scale-[.98] not-aria-pressed:hover:bg-hover aria-pressed:text-on-ink"
      @click="$emit('select', domain.id)"
    >
      <i class="size-2 shrink-0 rounded-full" :style="{ background: domain.color ?? 'currentColor' }" aria-hidden="true" />
      <span class="truncate">{{ domain.name }}</span>
    </button>
  </div>
</template>

<style scoped>
.rail { --row: 2.5rem; }
@media (width < 56rem) { .rail { --row: 2.75rem; } }
/* 矮屏幕收紧一点，全部领域和下面的按钮不用滚动就能看到。 */
@media (width >= 56rem) and (height < 40rem) { .rail { --row: 2.25rem; } }
.pill {
  position: absolute;
  inset: 0 0 auto;
  height: var(--row);
  border-radius: .625rem;
  background: var(--ink);
  will-change: transform;
  transition: transform .22s var(--ease-snappy), opacity .12s;
}
</style>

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
      class="relative h-(--row) shrink-0 truncate rounded-[.625rem] px-3.5 transition-colors duration-200 not-aria-pressed:hover:bg-hover aria-pressed:text-on-ink"
      @click="$emit('select', domain.id)"
    >
      {{ domain.name }}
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
  transition: transform .38s var(--ease-spring), opacity .2s;
}
</style>

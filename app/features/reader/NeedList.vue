<script setup lang="ts">
import type { Need } from '../../core/types.ts'
import AppLink from '../../ui/AppLink.vue'

/** 读这篇之前先要懂什么。每条带一句为什么，懂了的扫一眼就过，没懂的点过去看。 */
defineProps<{ needs: Need[] }>()
</script>

<template>
  <nav class="mt-7 rounded-2xl border border-line bg-well/65 px-5 py-4 text-base leading-relaxed max-wide:px-4" aria-label="先要懂">
    <h2 class="text-[.8125rem] font-medium text-mute">阅读前先要懂</h2>
    <ul class="needs mt-1.5 -mx-2.5">
      <li v-for="need in needs" :key="need.name">
        <component :is="need.note ? AppLink : 'div'" :to="need.note ? `/notes/${need.note}` : undefined" class="need rounded-[.5625rem] px-2.5 py-1.5 transition-colors" :class="{ 'hover:bg-hover': need.note }">
          <span class="font-medium" :class="{ linked: need.note }">{{ need.name }}</span>
          <span class="why text-[.9375rem] text-mute">{{ need.why }}</span>
          <span v-if="!need.note" class="missing rounded-full border border-line px-2 py-0.5 text-[.75rem] leading-none text-mute">待补</span>
        </component>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.linked { text-decoration: underline var(--accent) .125em; text-underline-offset: .25em; }

.need { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; column-gap: 1.25rem; }
.why { order: 1; flex-basis: 100%; }

/* 放得下时排成一行，各条的名字和说明分别对齐 */
@container column (width >= 38rem) {
  .needs { display: grid; grid-template-columns: fit-content(14rem) minmax(0, 1fr) auto; column-gap: 1.25rem; }
  .needs > li, .need { display: grid; grid-column: 1 / -1; grid-template-columns: subgrid; }
  .why { order: 0; }
}
</style>

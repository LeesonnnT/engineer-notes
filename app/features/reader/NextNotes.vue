<script setup lang="ts">
import type { NoteCard } from '../../core/types.ts'
import AppLink from '../../ui/AppLink.vue'
import PrivateMark from '../../ui/PrivateMark.vue'

/** 按目录里的顺序接着读。第一篇没有上一篇，位置也空着，「下一篇」总在右边。 */
defineProps<{ previous: NoteCard | null, next: NoteCard | null }>()
</script>

<template>
  <nav class="near mt-12 -mx-3 border-t border-line pt-4" aria-label="上一篇和下一篇">
    <AppLink v-if="previous" :to="`/notes/${previous.slug}`" class="group block rounded-xl px-3 py-2.5 text-balance transition-colors hover:bg-hover">
      <span class="flex items-center gap-1 text-[.8125rem] text-mute">
        <svg class="size-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 8h-9M7 4 3 8l4 4" /></svg>
        <span>上一篇</span>
      </span>
      <span class="mt-0.5 flex items-center gap-1.5 font-medium">
        <span>{{ previous.title }}</span>
        <PrivateMark v-if="previous.isPrivate" />
      </span>
    </AppLink>
    <AppLink v-if="next" :to="`/notes/${next.slug}`" class="next group block rounded-xl px-3 py-2.5 text-balance transition-colors hover:bg-hover">
      <span class="flex items-center gap-1 text-[.8125rem] text-mute" :class="'next-label'">
        <span>下一篇</span>
        <svg class="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8h9M9 4l4 4-4 4" /></svg>
      </span>
      <span class="next-title mt-0.5 flex items-center gap-1.5 font-medium">
        <span>{{ next.title }}</span>
        <PrivateMark v-if="next.isPrivate" />
      </span>
    </AppLink>
  </nav>
</template>

<style scoped>
.near { display: grid; gap: .25rem 1.5rem; }
@container column (width >= 32rem) {
  .near { grid-template-columns: 1fr 1fr; }
  .next { grid-column: 2; text-align: right; }
  .next-label, .next-title { justify-content: flex-end; }
}
</style>

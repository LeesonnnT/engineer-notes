<script setup lang="ts">
import type { NoteCard } from '../../core/types.ts'
import AppLink from '../../ui/AppLink.vue'

/** 按目录里的顺序接着读。第一篇没有上一篇，位置也空着，「下一篇」总在右边。 */
defineProps<{ previous: NoteCard | null, next: NoteCard | null }>()
</script>

<template>
  <nav class="near mt-12 -mx-3 border-t border-line pt-4" aria-label="上一篇和下一篇">
    <AppLink v-if="previous" :to="`/notes/${previous.slug}`" class="block rounded-[.5625rem] px-3 py-2 text-balance transition-colors hover:bg-hover">
      <span class="block text-[.875rem] text-mute">上一篇</span>{{ previous.title }}
    </AppLink>
    <AppLink v-if="next" :to="`/notes/${next.slug}`" class="next block rounded-[.5625rem] px-3 py-2 text-balance transition-colors hover:bg-hover">
      <span class="block text-[.875rem] text-mute">下一篇</span>{{ next.title }}
    </AppLink>
  </nav>
</template>

<style scoped>
.near { display: grid; gap: .25rem 1.5rem; }
@container column (width >= 32rem) {
  .near { grid-template-columns: 1fr 1fr; }
  .next { grid-column: 2; text-align: right; }
}
</style>

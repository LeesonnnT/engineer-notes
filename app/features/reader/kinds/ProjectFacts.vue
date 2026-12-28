<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ fields: Record<string, string> }>()
const facts = computed(() => [
  { name: '背景', text: props.fields.background },
  { name: '取舍', text: props.fields.tradeoff },
  { name: '结果', text: props.fields.result },
])
</script>

<template>
  <dl class="mt-8 grid grid-cols-[4rem_minmax(0,1fr)] max-wide:grid-cols-[3.25rem_minmax(0,1fr)] gap-y-4 rounded-[1.375rem] bg-well px-7 py-6 max-wide:px-5 leading-[1.75]">
    <template v-for="fact in facts" :key="fact.name">
      <dt class="font-semibold">{{ fact.name }}</dt>
      <dd>{{ fact.text }}</dd>
    </template>
  </dl>
</template>

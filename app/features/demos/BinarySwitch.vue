<script setup lang="ts">
import { computed, ref } from 'vue'

const props = defineProps<{ value?: string | number }>()
const WEIGHTS = [128, 64, 32, 16, 8, 4, 2, 1]

const total = ref(Math.min(255, Math.max(0, Number(props.value) || 0)))
const sum = computed(() => {
  const lit = WEIGHTS.filter(w => total.value & w)
  return lit.length ? `= ${lit.join(' + ')}` : '全部关掉就是 0'
})
</script>

<template>
  <div class="demo">
    <div class="readout" aria-live="polite">
      <strong>{{ total }}</strong><span>{{ sum }}</span>
    </div>
    <div class="bits" role="group" aria-label="8 位二进制开关">
      <div v-for="w in WEIGHTS" :key="w">
        <button type="button" :aria-pressed="!!(total & w)" :aria-label="`代表 ${w} 的一位，当前是 ${total & w ? 1 : 0}`" @click="total ^= w"><i /></button>
        <span>{{ w }}</span>
      </div>
    </div>
    <!-- 文字说明在这里显示；换到没有这个组件的地方，也只会剩下这段文字 -->
    <div class="note"><slot /></div>
  </div>
</template>

<style scoped>
.demo { container-type: inline-size; margin-top: 1.5rem; padding: 1.625rem 1.75rem 1.375rem; border-radius: 1.375rem; background: var(--well); }
.readout { display: flex; align-items: baseline; gap: 1.25rem; height: 5.75rem; line-height: 1.1; }
.readout strong { min-width: 9.25rem; font-size: 5.25rem; font-weight: 500; letter-spacing: -.04em; font-variant-numeric: tabular-nums; }
.readout span { color: var(--mute); font-size: 1rem; }
.bits { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: .625rem; margin-top: 1rem; color: var(--mute); font-size: .875rem; text-align: center; }
button { position: relative; display: block; width: 100%; height: 5.75rem; border-radius: 1.5rem; background: var(--track); transition: background-color .2s; }
button i { position: absolute; inset: auto .3125rem .3125rem; height: 2.5rem; border-radius: 1.25rem; background: #fff; transition: transform .28s cubic-bezier(.3, 1.5, .5, 1); }
button[aria-pressed='true'] { background: var(--accent); }
button[aria-pressed='true'] i { transform: translateY(-2.625rem); }
.note { margin-top: .75rem; color: var(--mute); font-size: .9375rem; line-height: 1.7; }
.note :deep(p) { margin: 0; }
@container (max-width: 28rem) {
  .readout, .bits, .note { margin-inline: -.625rem; }
  .readout { height: 5rem; }
  .readout strong { min-width: 5.75rem; font-size: 3.25rem; }
  .bits { gap: .25rem; font-size: .8125rem; }
}
</style>

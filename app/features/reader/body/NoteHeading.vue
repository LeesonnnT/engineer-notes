<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref } from 'vue'

/** 小节标题。后面的小图标用来复制这一节的链接：电脑上移到标题上才出现，手机上一直在。 */
const props = defineProps<{ tag: string, id?: string }>()

const message = ref('')
const bubble = ref<HTMLElement>()
/** 右边放得下就接在图标后面，放不下才放到上面。 */
const beside = ref(true)
let timer = 0
async function copy() {
  const address = new URL(`#${props.id}`, location.href)
  address.search = ''
  try {
    await navigator.clipboard.writeText(address.href)
    message.value = '已复制'
  }
  catch {
    // 浏览器不让写剪贴板，就把地址放到地址栏里，自己也能复制。
    history.replaceState(history.state, '', address.hash)
    message.value = '没复制成，请从地址栏复制'
  }
  clearTimeout(timer)
  timer = window.setTimeout(() => { message.value = '' }, 1600)
  beside.value = true
  await nextTick()
  const heading = bubble.value?.closest('.heading')
  beside.value = !heading || bubble.value!.getBoundingClientRect().right <= heading.getBoundingClientRect().right
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <component :is="tag" :id="id" class="heading"><slot /><a v-if="id" :href="`#${id}`" class="copy" :class="{ done: message }" data-tip="复制本节链接" data-tip-side="top" @click.exact.prevent="copy"><span class="sr-only">复制这一节的链接</span><span ref="bubble" class="message" :class="beside ? 'beside' : 'above'" role="status">{{ message }}</span></a></component>
</template>

<style scoped>
/* 和站外链接的箭头一样，只有内边距没有文字，所以总跟着最后一个字，不会自己掉到下一行。 */
.heading .copy { position: relative; opacity: 0; background: none; transition: opacity .1s; }
.copy::after {
  content: '';
  padding-right: 1.5rem;
  background: var(--mute);
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23000' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6.8 9.2a2.7 2.7 0 0 0 3.8 0l2.3-2.3a2.7 2.7 0 0 0-3.8-3.8l-.9.9M9.2 6.8a2.7 2.7 0 0 0-3.8 0L3.1 9.1a2.7 2.7 0 0 0 3.8 3.8l.9-.9'/%3E%3C/svg%3E") no-repeat right center / 1rem;
}
.copy.done::after { background: var(--accent); mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23000' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3 8.5l3.5 3.5L13 4.5'/%3E%3C/svg%3E"); }
/* 图标小，手指能点到的范围放大一圈 */
.copy::before { content: ''; position: absolute; inset: -.5rem -.625rem -.5rem -.125rem; }
.heading:hover .copy, .copy:focus-visible, .heading .copy.done { opacity: 1; }
@media (hover: none) { .heading .copy { opacity: .7; } }

.message {
  position: absolute;
  padding: .25rem .625rem;
  border-radius: .5rem;
  background: var(--ink);
  color: var(--on-ink);
  font-size: .8125rem;
  font-weight: 400;
  line-height: 1.4;
  white-space: nowrap;
}
.message:empty { display: none; }
.beside { left: calc(100% + .375rem); top: 50%; transform: translateY(-50%); }
.above { right: 0; bottom: calc(100% + .25rem); }
</style>

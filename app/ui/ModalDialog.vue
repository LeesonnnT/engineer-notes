<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'

/** 弹窗的外框：点外面、按 Esc 都能关。放在偏上的位置，手机弹出键盘时也不会被挡住。 */
defineProps<{ label: string }>()
const emit = defineEmits<{ close: [] }>()

const dialog = ref<HTMLDialogElement>()
const shown = ref(false)

onMounted(() => {
  dialog.value!.showModal()
  // 先画出起始的样子，再过渡到打开的样子。
  requestAnimationFrame(() => { shown.value = true })
})

async function close() {
  shown.value = false
  await nextTick()
  await Promise.allSettled((dialog.value?.getAnimations() ?? []).map(a => a.finished))
  dialog.value?.close()
}
defineExpose({ close })
</script>

<template>
  <dialog ref="dialog" class="modal" :class="{ shown }" :aria-label="label" @cancel.prevent="close" @close="emit('close')" @pointerdown.self="close">
    <div class="p-6"><slot /></div>
  </dialog>
</template>

<style scoped>
.modal {
  width: min(26rem, 100vw - 2rem);
  margin: 16dvh auto auto;
  border: 1px solid var(--line);
  border-radius: 1.125rem;
  background: var(--panel);
  color: var(--ink);
  box-shadow: 0 1.25rem 3.5rem rgb(10 14 31 / .18);
  opacity: 0;
  transform: translateY(-.375rem) scale(.985);
  transition: opacity .14s ease-out, transform .2s var(--ease-snappy);
}
:global(.dark) .modal {
  border-color: color-mix(in srgb, var(--track) 65%, var(--line));
  box-shadow: 0 1.5rem 4rem rgb(0 0 0 / .6);
}
.modal::backdrop { background: rgb(10 14 31 / .5); opacity: 0; transition: opacity .14s; }
.shown, .shown::backdrop { opacity: 1; }
.shown { transform: none; }
</style>

<script setup lang="ts">
import { ref } from 'vue'
import type { LockPort } from '../../core/ports.ts'
import ModalDialog from '../../ui/ModalDialog.vue'

const props = defineProps<{ lock: LockPort }>()
const emit = defineEmits<{ opened: [], close: [] }>()

const modal = ref<InstanceType<typeof ModalDialog>>()
const input = ref<HTMLInputElement>()
/** 打开时是哪种就一直是哪种，解锁成功后弹窗正在收起，不要再换内容。 */
const wasOpen = props.lock.isOpen
const key = ref('')
const visible = ref(false)
const pending = ref(false)
const message = ref('')
const shaking = ref(false)

const MESSAGES = {
  empty: '先把密钥填进来。',
  wrong: '密钥不对，检查有没有漏掉或多出字符。',
  failed: '没有连上网站，检查网络后再试一次。',
}

function triggerShake() {
  shaking.value = false
  requestAnimationFrame(() => { shaking.value = true })
}

async function submit() {
  if (pending.value) return
  pending.value = true
  const result = key.value.trim() ? await props.lock.unlock(key.value) : 'empty'
  pending.value = false
  if (result === 'open') {
    emit('opened')
    void modal.value?.close()
    return
  }
  message.value = MESSAGES[result]
  if (result === 'wrong' || result === 'empty') triggerShake()
  input.value?.focus()
  if (result === 'wrong') input.value?.select()
}
</script>

<template>
  <ModalDialog ref="modal" :label="wasOpen ? '已经解锁' : '解锁全部笔记'" @close="$emit('close')">
    <template v-if="wasOpen">
      <h2 class="text-[1.375rem] font-semibold">已经解锁</h2>
      <p class="mt-2 text-mute">全部笔记都能看、能搜。这个浏览器记住了密钥，换浏览器或清掉浏览数据后要再输一次。</p>
      <div class="mt-6 flex flex-wrap gap-2">
        <button type="button" class="h-11 rounded-full bg-ink px-6 text-on-ink" autofocus @click="modal?.close()">好的</button>
        <button type="button" class="h-11 rounded-full px-5 transition-colors hover:bg-hover" @click="lock.forget()">重新锁上</button>
      </div>
    </template>

    <form v-else novalidate @submit.prevent="submit">
      <h2 class="text-[1.375rem] font-semibold">解锁全部笔记</h2>
      <p class="mt-2 text-mute">有一部分笔记只有作者能看。输入一次密钥，这个浏览器会记住。</p>
      <!-- 有了用户名，浏览器和密码管理器才知道把密钥存在哪一条下面 -->
      <input type="text" name="username" autocomplete="username" value="工程师手记" class="hidden" readonly tabindex="-1">
      <div class="mt-5 flex h-12 items-center rounded-xl bg-well pr-1 pl-4 focus-within:outline-2 focus-within:outline-[var(--focus)]" :class="{ shake: shaking }" @animationend="shaking = false">
        <input
          ref="input"
          v-model="key"
          :type="visible ? 'text' : 'password'"
          name="password"
          autocomplete="current-password"
          autocapitalize="characters"
          spellcheck="false"
          autofocus
          aria-label="密钥"
          aria-describedby="unlock-message"
          placeholder="密钥"
          class="min-w-0 flex-1 bg-transparent font-mono text-base outline-none placeholder:font-sans placeholder:text-mute"
          @input="message = ''"
        >
        <button type="button" class="h-10 shrink-0 rounded-[.625rem] px-3 text-[.9375rem] text-mute transition-colors hover:text-ink" :aria-pressed="visible" @click="visible = !visible">{{ visible ? '隐藏' : '显示' }}</button>
      </div>
      <!-- 一直占着一行，提示出现时按钮不会往下跳 -->
      <p id="unlock-message" class="mt-2 min-h-[1.5rem] text-[.9375rem] text-rose-600 dark:text-rose-400" aria-live="polite">{{ message }}</p>
      <button type="submit" class="mt-2 h-11 w-full rounded-full bg-ink text-center text-on-ink transition-opacity" :class="{ 'opacity-60': pending }" :aria-disabled="pending">{{ pending ? '正在解锁' : '解锁' }}</button>
    </form>
  </ModalDialog>
</template>

<style scoped>
.shake { animation: shake .34s ease-in-out; }
@keyframes shake {
  20% { transform: translateX(-5px); }
  40% { transform: translateX(5px); }
  60% { transform: translateX(-3px); }
  80% { transform: translateX(3px); }
}
</style>

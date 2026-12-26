<script setup lang="ts">
import { ref } from 'vue'
import type { Point } from '../../../ui/picture/geometry.ts'
import PictureViewer from '../../../ui/picture/PictureViewer.vue'
import { useNoteContext } from '../context.ts'
import { useImageUrl } from './useImageUrl.ts'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ src?: string, alt?: string }>()
const context = useNoteContext()

const frame = ref<HTMLElement>()
const picture = ref<HTMLImageElement>()
const { url, failed, load } = useImageUrl(() => context.findImage(props.src ?? ''), frame)
/** 点在屏幕的哪里；有值就是正在看大图。 */
const at = ref<Point>()

function press(event: MouseEvent) {
  if (failed.value) return void load()
  const image = picture.value
  // 还没加载出来的图没有大图可看；图片本身是链接时照常打开链接。
  if (!image?.naturalWidth || image.closest('a')) return
  const box = image.getBoundingClientRect()
  // 用键盘打开时没有点击位置，从图片中间放大。
  at.value = event.detail ? { x: event.clientX, y: event.clientY } : { x: box.left + box.width / 2, y: box.top + box.height / 2 }
}
</script>

<template>
  <button ref="frame" type="button" class="picture" :class="{ waiting: !url }" :aria-label="failed ? '重新加载图片' : alt ? `放大图片：${alt}` : '放大图片'" @click="press">
    <img v-if="url" ref="picture" v-bind="$attrs" :src="url" :alt="alt ?? ''" :class="{ invisible: at }" loading="lazy">
    <template v-else-if="failed">图片没有加载出来，点这里再试一次</template>
  </button>
  <Teleport v-if="at && picture" to="body">
    <PictureViewer :picture="picture" :at="at" @close="at = undefined" />
  </Teleport>
</template>

<style scoped>
.picture { display: block; width: fit-content; max-width: 100%; margin-top: 1.25rem; border-radius: 1rem; cursor: zoom-in; }
.picture img { margin-top: 0; }
.waiting { display: grid; place-items: center; width: 100%; min-height: 12rem; background: var(--well); color: var(--mute); font-size: .9375rem; cursor: default; }
</style>

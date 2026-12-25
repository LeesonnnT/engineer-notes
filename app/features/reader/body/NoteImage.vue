<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Point } from '../../../ui/picture/geometry.ts'
import PictureViewer from '../../../ui/picture/PictureViewer.vue'
import { useNoteContext } from '../context.ts'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ src?: string, alt?: string }>()
const context = useNoteContext()
const url = computed(() => context.imageUrl(props.src ?? ''))

const picture = ref<HTMLImageElement>()
/** 点在屏幕的哪里；有值就是正在看大图。 */
const at = ref<Point>()

function enlarge(event: MouseEvent) {
  const image = picture.value
  // 还没加载出来的图没有大图可看；图片本身是链接时照常打开链接。
  if (!image?.naturalWidth || image.closest('a')) return
  const box = image.getBoundingClientRect()
  // 用键盘打开时没有点击位置，从图片中间放大。
  at.value = event.detail ? { x: event.clientX, y: event.clientY } : { x: box.left + box.width / 2, y: box.top + box.height / 2 }
}
</script>

<template>
  <button type="button" class="picture" :aria-label="alt ? `放大图片：${alt}` : '放大图片'" @click="enlarge">
    <img ref="picture" v-bind="$attrs" :src="url" :alt="alt ?? ''" :class="{ invisible: at }" loading="lazy">
  </button>
  <Teleport v-if="at && picture" to="body">
    <PictureViewer :picture="picture" :at="at" @close="at = undefined" />
  </Teleport>
</template>

<style scoped>
.picture { display: block; width: fit-content; max-width: 100%; margin-top: 1.25rem; border-radius: 1rem; cursor: zoom-in; }
.picture img { margin-top: 0; }
</style>

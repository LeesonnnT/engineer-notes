import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { Ref } from 'vue'
import type { ImageSource } from '../../../core/ports.ts'

/** 离屏幕还有这么远就开始准备，翻到时已经显示出来了。 */
const AHEAD = '1000px'

/**
 * 图片可以显示的地址。公开的图马上就有，由浏览器自己决定什么时候下载；
 * 需要解锁的图快翻到时才取回来还原，离开页面后释放。
 */
export function useImageUrl(source: () => ImageSource, place: Ref<Element | undefined>) {
  const opened = ref('')
  const failed = ref(false)
  const url = computed(() => {
    const from = source()
    return typeof from === 'string' ? from : opened.value
  })

  let watching: IntersectionObserver | undefined
  let gone = false

  async function load() {
    const from = source()
    if (typeof from === 'string') return
    failed.value = false
    try {
      const address = await from.open()
      if (gone) URL.revokeObjectURL(address)
      else opened.value = address
    }
    catch {
      failed.value = true
    }
  }

  onMounted(() => {
    if (url.value || !place.value) return
    watching = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return
      watching?.disconnect()
      void load()
    }, { rootMargin: AHEAD })
    watching.observe(place.value)
  })
  onBeforeUnmount(() => {
    gone = true
    watching?.disconnect()
    if (opened.value) URL.revokeObjectURL(opened.value)
  })

  return { url, failed, load }
}

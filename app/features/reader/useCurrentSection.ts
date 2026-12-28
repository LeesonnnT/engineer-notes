import { onBeforeUnmount, onMounted, ref, toValue, watch } from 'vue'
import type { MaybeRefOrGetter, Ref } from 'vue'
import type { Section } from '../../core/ports.ts'
import { onScrolled, readingLine, scrollerOf } from './scrolling.ts'

/** 正在读哪个小节，以及跳到某个小节。还没读到第一个小节时是空的。 */
export function useCurrentSection(sections: MaybeRefOrGetter<Section[]>, column: Ref<HTMLElement | undefined>) {
  const current = ref('')
  let frame = 0
  let settled = 0

  function update() {
    frame = 0
    const list = toValue(sections)
    if (!list.length || !column.value) {
      current.value = ''
      return
    }
    const scroller = scrollerOf(column.value)
    // 靠近文末的小节滚不到顶上，点了哪个就以哪个为准；滚到底就算读到了最后一个。
    if (performance.now() < settled) return
    const atEnd = scroller.scrollTop > 0 && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2
    const line = readingLine(column.value) + 24
    const passed = atEnd ? list : list.filter(s => (document.getElementById(s.id)?.getBoundingClientRect().top ?? Infinity) <= line)
    current.value = passed.at(-1)?.id ?? ''
  }

  function go(id: string) {
    const heading = document.getElementById(id)
    if (!heading) return
    settled = performance.now() + 200
    current.value = id
    heading.scrollIntoView()
    // 用键盘的人接着从这里往下走。
    heading.tabIndex = -1
    heading.focus({ preventScroll: true })
  }

  let stop: (() => void) | undefined
  onMounted(() => {
    update()
    stop = onScrolled(column.value!, () => { frame ||= requestAnimationFrame(update) })
  })
  watch(() => toValue(sections), () => update())
  onBeforeUnmount(() => {
    stop?.()
    cancelAnimationFrame(frame)
  })
  return { current, go }
}

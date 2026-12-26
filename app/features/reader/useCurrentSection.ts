import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { Ref } from 'vue'
import type { Section } from '../../core/ports.ts'
import { onScrolled, readingLine, scrollerOf } from './scrolling.ts'

/** 正在读哪个小节，以及跳到某个小节。还没读到第一个小节时是空的。 */
export function useCurrentSection(sections: Section[], column: Ref<HTMLElement | undefined>) {
  const current = ref('')
  let frame = 0
  let settled = 0

  function update() {
    frame = 0
    const scroller = scrollerOf(column.value!)
    // 靠近文末的小节滚不到顶上，点了哪个就以哪个为准；滚到底就算读到了最后一个。
    if (performance.now() < settled) return
    const atEnd = scroller.scrollTop > 0 && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2
    const line = readingLine(column.value!) + 24
    const passed = atEnd ? sections : sections.filter(s => (document.getElementById(s.id)?.getBoundingClientRect().top ?? Infinity) <= line)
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
    if (!sections.length) return
    update()
    stop = onScrolled(column.value!, () => { frame ||= requestAnimationFrame(update) })
  })
  onBeforeUnmount(() => {
    stop?.()
    cancelAnimationFrame(frame)
  })
  return { current, go }
}

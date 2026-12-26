import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { Ref } from 'vue'
import { onScrolled, scrollerOf } from './scrolling.ts'

/** 往下读就收起来，往回滑一点就放出来。回到最上面时总是放出来的。 */
export function useTucked(column: Ref<HTMLElement | undefined>): Ref<boolean> {
  const tucked = ref(false)
  /** 上次在哪，以及这次是从哪开始往一个方向滑的。 */
  let last = 0
  let turn = 0

  function update() {
    const { scrollTop: top } = scrollerOf(column.value!)
    const moved = top - last
    if (moved * (last - turn) < 0) turn = last
    last = top
    if (top < 24) tucked.value = false
    // 一下子挪了很远是点小节跳过去的，不是手指滑的，别挡住标题。
    else if (top > turn + 4 || Math.abs(moved) > innerHeight / 2) tucked.value = true
    else if (top < turn - 16) tucked.value = false
  }

  let stop: (() => void) | undefined
  onMounted(() => { stop = onScrolled(column.value!, update) })
  onBeforeUnmount(() => stop?.())
  return tucked
}

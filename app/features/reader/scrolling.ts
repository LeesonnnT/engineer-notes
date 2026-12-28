import type { Place } from '../../core/ports.ts'

/** 宽屏滚动的是正文这一栏，窄屏滚动的是整个窗口。 */
export function scrollerOf(column: HTMLElement): Element {
  return getComputedStyle(column).overflowY === 'auto' ? column : document.scrollingElement!
}

/** 返回的函数用来停止监听。 */
export function onScrolled(column: HTMLElement, run: () => void): () => void {
  const targets = [column, window]
  for (const target of targets) target.addEventListener('scroll', run, { passive: true })
  return () => { for (const target of targets) target.removeEventListener('scroll', run) }
}

/** 正在读的那一行离窗口顶部多远：刚好在顶栏或返回按钮的下面，和点小节后标题停的位置一样。 */
export function readingLine(column: HTMLElement): number {
  const top = scrollerOf(column) === column ? column.getBoundingClientRect().top : 0
  return top + 4 * parseFloat(getComputedStyle(document.documentElement).fontSize)
}

const bodyOf = (column: HTMLElement) => column.querySelector('.note-body')
const blocksOf = (column: HTMLElement) => [...bodyOf(column)?.children ?? []] as HTMLElement[]

/** 正文读了多少（0 到 1 连续值，给实时进度条用）。看到正文最后一行就是 1。 */
export function progressRatioIn(column: HTMLElement): number {
  const body = bodyOf(column)
  if (!body) return 0
  const scroller = scrollerOf(column)
  const bottom = scroller === column ? column.getBoundingClientRect().bottom : scroller.clientHeight
  const end = scroller.scrollTop + body.getBoundingClientRect().bottom - bottom
  return end > 0 ? Math.min(1, Math.max(0, scroller.scrollTop / end)) : 1
}

/** 正文读了百分之几。看到正文最后一行就是 100，后面的相关笔记不算。 */
export function progressIn(column: HTMLElement): number {
  return Math.round(100 * progressRatioIn(column))
}

/** 现在读到哪了。还在开头就返回 null。 */
export function placeIn(column: HTMLElement): { place: Place, progress: number } | null {
  const scroller = scrollerOf(column)
  const line = readingLine(column)
  const blocks = blocksOf(column)
  const at = blocks.findIndex(b => b.getBoundingClientRect().bottom > line)
  if (scroller.scrollTop < 8 || at === -1) return null
  const { top, height } = blocks[at]!.getBoundingClientRect()
  return {
    place: { block: at, within: height ? Math.max(0, (line - top) / height) : 0 },
    progress: progressIn(column),
  }
}

/** 滚到上次读到的地方，返回那一段。笔记改短了就停在最后一段。 */
export function scrollToPlace(column: HTMLElement, { block, within }: Place): HTMLElement | undefined {
  const target = blocksOf(column)[block] ?? blocksOf(column).at(-1)
  if (!target) return
  const { top, height } = target.getBoundingClientRect()
  scrollerOf(column).scrollTop += top + within * height - readingLine(column)
  return target
}

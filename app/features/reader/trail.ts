import { inject, provide, shallowRef } from 'vue'
import type { InjectionKey, ShallowRef } from 'vue'
import type { ReadingLogPort } from '../../core/ports.ts'
import type { NoteCard } from '../../core/types.ts'
import { flash } from './flash.ts'
import { onScrolled, placeIn, scrollToPlace, scrollerOf } from './scrolling.ts'

/**
 * 从一篇笔记里点链接跳走，再一步回到原来读到的地方。
 * 都记在浏览器的历史记录里，刷新、前进、后退都对得上。
 */
export interface Trail {
  /** 一路点链接看过来的笔记，最近的在前。从目录或搜索打开的是空的。 */
  from: Readonly<ShallowRef<string[]>>
  /** 往回退几篇，每一篇都回到当时读到的地方。 */
  back: (count: number) => void
  /** 接下来打开这篇时，直接到上次读到的地方。 */
  resume: (slug: string) => void
  /** 笔记显示出来后调用，column 是宽屏时滚动的那一栏。笔记撤下时要调用返回的函数。 */
  arrive: (slug: string, column: HTMLElement) => () => void
}

/** 来路上的一篇，count 是要退几篇才到。 */
export interface Step {
  title: string
  count: number
}

export const stepsOf = (trail: Trail, notes: Record<string, NoteCard>): Step[] =>
  trail.from.value.flatMap((slug, i) => notes[slug] ? [{ title: notes[slug].title, count: i + 1 }] : [])

interface Passed {
  slug: string
  /** 离开前在那篇里点过几次页内链接。 */
  inside: number
}

interface Entry {
  /** 一路点过来的笔记，最后一个是上一篇。 */
  trail?: Passed[]
  /** 到这篇之后点过几次页内链接，返回时要一起退掉。 */
  inside?: number
  /** 读到哪了。 */
  top?: number
  /** 从第几个链接离开的。 */
  link?: number
}

const key: InjectionKey<Trail> = Symbol('trail')
export const provideTrail = (trail: Trail) => provide(key, trail)
export const useTrail = () => inject(key)!

const clean = (path: string) => path.replace(/\/$/, '')
const entry = (): Entry => history.state?.reading ?? {}

export function createTrail(readings: ReadingLogPort): Trail {
  const from = shallowRef<string[]>([])
  let resuming: string | null = null
  let leaving: { to: string, trail: Passed[] } | null = null
  let shown: symbol | null = null

  function arrive(slug: string, column: HTMLElement) {
    const path = clean(location.pathname)
    const me = shown = Symbol(slug)
    // 新笔记还没显示出来时，网址已经换了，这时不能把旧笔记的位置记到新网址上。
    const write = (patch: Entry) => {
      if (clean(location.pathname) === path) history.replaceState({ ...history.state, reading: { ...entry(), ...patch } }, '')
    }
    const scroller = () => scrollerOf(column)
    // 面板里的链接打开时才有，不能算进去，不然回来时会数错。
    const links = () => [...column.querySelectorAll<HTMLAnchorElement>('a:not([popover] a)')]

    if (leaving?.to === path) write({ trail: leaving.trail })
    leaving = null
    const { trail = [], top, link } = entry()
    from.value = trail.map(p => p.slug).reverse()

    readings.open(slug)
    const place = resuming === slug ? readings.list().find(v => v.slug === slug)?.place : null
    resuming = null

    let release = () => {}
    if (top !== undefined) {
      release = hold(column, () => { scroller().scrollTop = top })
    }
    else if (place) {
      release = hold(column, () => { scrollToPlace(column, place) })
      // 一段可能很大，比如整张表格，颜色要淡一些。
      flash(scrollToPlace(column, place), 12)
    }
    if (link !== undefined) {
      write({ link: undefined })
      point(links()[link])
    }

    function onClick(event: MouseEvent) {
      const target = (event.target as Element).closest('a')
      // 在本页打开的站内链接由路由接手，默认动作会被拦下；用新标签页打开的不会。
      if (!target || !event.defaultPrevented || clean(target.pathname) === path) return
      write({ top: scroller().scrollTop, link: links().indexOf(target) })
      leaving = { to: clean(target.pathname), trail: [...trail, { slug, inside }] }
    }
    let timer = 0
    function save() {
      timer = 0
      write({ top: scroller().scrollTop })
      const now = placeIn(column)
      if (now) readings.reach(slug, now.place, now.progress)
    }
    const stop = onScrolled(column, () => {
      clearTimeout(timer)
      timer = window.setTimeout(save, 300)
    })
    // 点页内链接会多出一条历史记录，把来路也带上，不然就不知道要退几步。
    let inside = entry().inside ?? 0
    function onHashChange() {
      if (entry().trail || !trail.length) inside = entry().inside ?? 0
      else write({ trail, inside: ++inside })
    }

    column.addEventListener('click', onClick)
    window.addEventListener('hashchange', onHashChange)
    return () => {
      release()
      stop()
      clearTimeout(timer)
      if (timer) save()
      column.removeEventListener('click', onClick)
      window.removeEventListener('hashchange', onHashChange)
      if (shown === me) from.value = []
    }
  }

  function back(count: number) {
    const { trail = [], inside = 0 } = entry()
    // 中间那几篇里点过的页内链接，也各占一条历史记录。
    const between = count > 1 ? trail.slice(1 - count) : []
    history.go(-count - between.reduce((sum, p) => sum + p.inside, inside))
  }
  return { from, arrive, resume: (slug) => { resuming = slug }, back }
}

const HANDS = ['wheel', 'touchstart', 'pointerdown', 'keydown']

/** 流程图要等一会儿才画好，页面会变高。读者自己动手之前，一直停在原来的位置。 */
function hold(column: HTMLElement, restore: () => void) {
  restore()
  const observer = new ResizeObserver(restore)
  for (const child of column.children) observer.observe(child)
  const timer = setTimeout(release, 3000)
  for (const name of HANDS) window.addEventListener(name, release, { passive: true })
  function release() {
    observer.disconnect()
    clearTimeout(timer)
    for (const name of HANDS) window.removeEventListener(name, release)
  }
  return release
}

/** 刚才点的链接亮一下再淡掉，一眼就能接着读。键盘的焦点也放回这里。 */
function point(link?: HTMLElement) {
  if (!link) return
  link.focus({ preventScroll: true })
  flash(link, 32)
}

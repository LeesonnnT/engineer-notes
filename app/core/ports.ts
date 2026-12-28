import type { KnowledgeIndex, NoteCard } from './types.ts'

/** 读取知识索引。 */
export interface CatalogPort {
  load(): Promise<KnowledgeIndex>
}

/** 正文里的一个小节，id 是标题在页面上的位置。 */
export interface Section {
  id: string
  title: string
  /** 是不是大节下面的小节。 */
  isSub: boolean
}

/** 一篇笔记的正文。body 的格式由具体实现决定，页面只负责转交给对应的渲染组件。 */
export interface NoteContent {
  body: unknown
  sections: Section[]
  /** 开头的一小段文字，没有简介时用来预览。 */
  opening: string
  /** 某种内容类型特有的字段，如项目复盘的背景、取舍、结果。 */
  fields: Record<string, string>
}

export interface NoteContentPort {
  load(note: NoteCard): Promise<NoteContent>
}

/** 图片从哪来：公开的图直接有地址；需要解锁的图要取回来还原，用到时才 open，拿到的临时地址用完要释放。 */
export type ImageSource = string | { open(): Promise<string> }

export interface ImagePort {
  /** path 是相对内容根目录的路径，如 frontend/css/box.png。 */
  find(path: string, isPrivate: boolean): ImageSource
}

/** wrong 是密钥不对，failed 是没连上网站。 */
export type UnlockResult = 'open' | 'wrong' | 'failed'

export interface LockPort {
  /** 解锁后，知识索引、正文、搜索和图片都换成包含全部笔记的那一份。 */
  readonly isOpen: boolean
  unlock(key: string): Promise<UnlockResult>
  /** 让这个浏览器忘掉密钥。 */
  forget(): void
}

/** 读到了正文从上往下第几段、这一段读过了多少（0 到 1）。窗口宽窄变了也对得上。 */
export interface Place {
  block: number
  within: number
}

export interface Visit {
  slug: string
  /** 最后一次看的时间，毫秒。 */
  at: number
  place: Place | null
  /** 读了百分之几。 */
  progress: number
  /** 读完过。之后再打开来查东西，也不会又算成没读完。 */
  finished?: true
}

/** 看过哪些笔记、各读到哪。 */
export interface ReadingLogPort {
  /** 最近看过的在前。 */
  list(): Visit[]
  /** 打开了一篇，上次读到的地方还留着。 */
  open(slug: string): void
  reach(slug: string, place: Place, progress: number): void
}

/** 看到时没空细看，先记下来的一篇。 */
export interface Later {
  slug: string
  /** 是在哪篇里看到的。 */
  from: string | null
  /** 要看的那一节，带 #，没有就是空的。 */
  hash: string
  /** 什么时候加进来的，毫秒。 */
  added: number
  /** 最后一次改动的时间，毫秒。 */
  at: number
  /** 看完划掉了。 */
  done: boolean
}

export interface LaterPort {
  /** 还没看的，后加的在前。 */
  list(): Later[]
  add(slug: string, from: string | null, hash?: string): void
  /** 看完了，划掉。 */
  finish(slug: string): void
  /** 不想看了，去掉，不算看完。 */
  remove(slug: string): void
  /** 划错了，放回原来的位置。 */
  restore(slug: string): void
}

/** 读的时候记下的、还不懂的知识。自动算出来的待补知识点了「懂了」，也记在这里。 */
export interface Want {
  name: string
  /** 是在哪篇里看到的。null 表示不是自己记的，是算出来的。 */
  from: string | null
  /** 在哪一节看到的，带 #，没有就是空的。 */
  hash: string
  /** 什么时候记下的，毫秒。 */
  added: number
  /** 最后一次改动的时间，毫秒。 */
  at: number
  /** want 还不懂，known 懂了，gone 记错了去掉的。 */
  state: 'want' | 'known' | 'gone'
}

/** 名字不管大小写和空格，「B+树」和「B+ 树」是同一条。 */
export interface WantPort {
  /** 去掉的不算。 */
  list(): Want[]
  add(name: string, from: string, hash?: string): void
  remove(name: string): void
  /** 懂了，不用写笔记。 */
  finish(name: string): void
  restore(name: string): void
}

/** off 是没开始；starting 是刚开始，还没连上；offline 是没连上，记录先留在本机；denied 是令牌失效了。 */
export type SyncState = 'off' | 'starting' | 'ok' | 'offline' | 'denied'

export interface SyncPort {
  /** 开通了没有。开通了也要解锁后才开始同步。 */
  readonly isOffered: boolean
  readonly state: SyncState
}

/** 画图用的颜色和字体，和网站当前的外观一致。颜色写成十六进制。 */
export interface DiagramLook {
  ink: string
  mute: string
  line: string
  panel: string
  well: string
  font: string
  dark: boolean
}

export interface DiagramPort {
  /** 把用文字写的流程图、时序图画成 SVG。写法有错就抛出异常。 */
  draw(source: string, look: DiagramLook): Promise<string>
}

export interface SearchDocument {
  slug: string
  title: string
  text: string
}

export interface SearchPort {
  /** 提前把索引准备好，第一次搜索就不用等。 */
  prepare(): void
  /** 返回匹配的笔记网址名，最相关的在前。 */
  search(query: string): Promise<string[]>
}

/** 阅读页桌面端布局形态：full 完整三栏，rail 图标窄轨（60px），focus 专注单栏（左中两栏都收起）。 */
export type LayoutMode = 'full' | 'rail' | 'focus'

export interface ReaderPrefs {
  mode: LayoutMode
  /** 宽屏下是否在正文右侧常驻显示本篇大纲，默认开启。 */
  outline: boolean
}

/** 记住用户的阅读界面偏好，存在本机浏览器里，不参与多端同步。 */
export interface PrefsPort {
  read(): ReaderPrefs
  save(patch: Partial<ReaderPrefs>): void
}

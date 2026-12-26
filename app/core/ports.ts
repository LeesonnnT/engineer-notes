import type { KnowledgeIndex, NoteCard } from './types.ts'

/** 读取知识索引。 */
export interface CatalogPort {
  load(): Promise<KnowledgeIndex>
}

/** 一篇笔记的正文。body 的格式由具体实现决定，页面只负责转交给对应的渲染组件。 */
export interface NoteContent {
  body: unknown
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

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
  /** 返回匹配的笔记网址名，最相关的在前。 */
  search(query: string): Promise<string[]>
}

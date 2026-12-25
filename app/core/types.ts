/** 领域在首页立体图里的摆放方式。 */
export type Place = 'layer' | 'pillar' | 'space'

export interface Topic {
  id: string
  name: string
}

export interface DomainConfig {
  /** 同时是 content/ 下的文件夹名。 */
  id: string
  name: string
  place: Place
  /** 只对 layer 有用，越小越靠下。 */
  order?: number
  /** 十六进制颜色，如 #2A3CF0。不写就用文字的颜色，深浅色下都看得清。 */
  color?: string
  topics: Topic[]
}

/** 目录的位置，如 { domain: 'frontend', topic: 'javascript' }。 */
export interface TopicRef {
  domain: string
  topic: string
}

export interface SeriesRef {
  name: string
  order: number
}

/** 从 Markdown 文件读出来、还没整理的一篇笔记。 */
export interface RawNote {
  /** 相对内容根目录的路径，不带扩展名，如 foundations/computer-organization/binary。 */
  path: string
  isPrivate: boolean
  title: string
  summary?: string | null
  kind?: string | null
  slug?: string | null
  date?: string | null
  order?: number | null
  tags?: string[] | null
  also?: string[] | null
  related?: string[] | null
  series?: SeriesRef | null
}

/** 整理好的笔记信息，不含正文。所有页面都只认识它。 */
export interface NoteCard {
  slug: string
  title: string
  summary: string
  kind: string
  date: string
  order: number | null
  tags: string[]
  home: TopicRef
  also: TopicRef[]
  related: string[]
  series: SeriesRef | null
  isPrivate: boolean
  path: string
}

export interface TopicNode extends Topic {
  /** 这个目录里的笔记网址名，已经排好顺序，包含从别处关联过来的。 */
  notes: string[]
}

export interface DomainNode extends Omit<DomainConfig, 'topics'> {
  topics: TopicNode[]
}

/** 知识索引：内容和页面之间唯一的桥。可以直接存成 JSON。 */
export interface KnowledgeIndex {
  domains: DomainNode[]
  notes: Record<string, NoteCard>
}

export interface Issue {
  path: string
  message: string
}

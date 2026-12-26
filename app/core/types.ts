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

/** 开头写的一条「先要懂」。 */
export interface Need {
  name: string
  /** 为什么需要它，读者靠这句判断要不要点过去。 */
  why: string
  /** 对应的笔记网址名，null 表示还没有这篇笔记。 */
  note: string | null
  /** 还没写的这篇该放在哪个目录，没写明就是 null。 */
  place: TopicRef | null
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
  group?: string[] | null
  tags?: string[] | null
  also?: string[] | null
  related?: string[] | null
  series?: SeriesRef | null
  source?: string | null
  aka?: string[] | null
  /** 每条写成「名字：为什么需要它」。 */
  needs?: string[] | null
  /** 正文里的全部链接，照原样。 */
  links?: string[] | null
}

/** 整理好的笔记信息，不含正文。所有页面都只认识它。 */
export interface NoteCard {
  slug: string
  title: string
  summary: string
  kind: string
  date: string
  order: number | null
  /** 在目录里的分组，从外到内，如 ['MySQL', '索引']。只影响列表怎么显示，不影响网址。 */
  group: string[]
  tags: string[]
  home: TopicRef
  also: TopicRef[]
  related: string[]
  series: SeriesRef | null
  /** 这篇笔记对应的原文地址，没有就是空的。别的笔记里指向它的链接，都会改成打开这篇。 */
  source: string
  /** 短名。别的笔记写「先要懂」时用它来指这篇。 */
  aka: string[]
  needs: Need[]
  /** 正文里链接到的笔记。 */
  mentions: string[]
  isPrivate: boolean
  path: string
}

/** 目录里的一层：领域、目录或分组。有同名的笔记时，note 就是那篇。没有下级的就是一篇笔记。 */
export interface Folder {
  name: string
  note?: NoteCard
  children: Folder[]
}

/** 列表里的一行：有 note 是笔记，没有就只是分组名。depth 从 0 开始，表示缩进几级。 */
export interface OutlineItem {
  /** 在整个列表里不重复，收起和展开靠它认。 */
  key: string
  name: string
  depth: number
  note?: NoteCard
  /** 下级一共有几篇笔记，0 表示没有下级。 */
  count: number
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

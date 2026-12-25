import type { DomainNode, KnowledgeIndex, NoteCard, OutlineItem, TopicRef } from './types.ts'

/** 首页立体图从下到上的各层，同一层里可以有多个领域。 */
export function stackLayers(domains: DomainNode[]): DomainNode[][] {
  const layers = new Map<number, DomainNode[]>()
  for (const domain of domains) {
    if (domain.place !== 'layer') continue
    const order = domain.order ?? 0
    layers.set(order, [...(layers.get(order) ?? []), domain])
  }
  return [...layers.entries()].sort(([a], [b]) => a - b).map(([, layer]) => layer)
}

export function domainNotes(index: KnowledgeIndex, domain: DomainNode): NoteCard[] {
  const slugs = new Set(domain.topics.flatMap(t => t.notes))
  return [...slugs].map(slug => index.notes[slug]!)
}

interface Branch {
  name: string
  note?: NoteCard
  children: Branch[]
}

/**
 * 把一个目录里的笔记按分组排成大纲，分组出现在它第一篇笔记的位置。
 * 分组和同级的某篇笔记同名时合成一行，点它就打开那篇，下级缩进在它下面。
 */
export function topicOutline(index: KnowledgeIndex, ref: TopicRef): OutlineItem[] {
  const topic = index.domains.find(d => d.id === ref.domain)?.topics.find(t => t.id === ref.topic)
  const root: Branch = { name: '', children: [] }
  for (const slug of topic?.notes ?? []) {
    const note = index.notes[slug]!
    // 从别处关联过来的笔记，分组属于它自己的目录，在这里不适用。
    const isHome = note.home.domain === ref.domain && note.home.topic === ref.topic
    let parent = root
    for (const name of isHome ? note.group : []) parent = childOf(parent, name)
    const same = parent.children.find(c => c.name === note.title && !c.note)
    if (same) same.note = note
    else parent.children.push({ name: note.title, note, children: [] })
  }
  const flatten = (branch: Branch, depth: number, prefix: string): OutlineItem[] =>
    branch.children.flatMap((child) => {
      const key = child.children.length || !child.note ? `${prefix}/${child.name}` : child.note.slug
      const inner = flatten(child, depth + 1, key)
      return [{ key, name: child.name, depth, note: child.note, count: inner.filter(i => i.note).length }, ...inner]
    })
  return flatten(root, 0, `${ref.domain}/${ref.topic}`)
}

/** 只留下看得见的行：上级都展开了才显示。 */
export function visibleItems(items: OutlineItem[], opened: ReadonlySet<string>): OutlineItem[] {
  let hiddenBelow = Infinity
  return items.filter((item) => {
    if (item.depth > hiddenBelow) return false
    hiddenBelow = item.count && !opened.has(item.key) ? item.depth : Infinity
    return true
  })
}

/** 要展开哪些分组才能看到这篇笔记；它自己带下级时也算上。 */
export function groupsAround(items: OutlineItem[], slug: string): string[] {
  const at = items.findIndex(i => i.note?.slug === slug)
  if (at === -1) return []
  const self = items[at]!
  const keys = self.count ? [self.key] : []
  let depth = self.depth
  for (let i = at - 1; i >= 0 && depth > 0; i--) {
    if (items[i]!.depth >= depth) continue
    depth = items[i]!.depth
    keys.push(items[i]!.key)
  }
  return keys
}

function childOf(parent: Branch, name: string): Branch {
  const found = parent.children.find(c => c.name === name)
  if (found) return found
  const created: Branch = { name, children: [] }
  parent.children.push(created)
  return created
}

export function relatedNotes(index: KnowledgeIndex, note: NoteCard): NoteCard[] {
  return note.related.map(slug => index.notes[slug]!)
}

export function seriesNotes(index: KnowledgeIndex, note: NoteCard): NoteCard[] {
  if (!note.series) return []
  const { name } = note.series
  return Object.values(index.notes)
    .filter(n => n.series?.name === name)
    .sort((a, b) => a.series!.order - b.series!.order)
}

/** 目录的中文名，如 ['计算机基础', '计算机组成原理']。 */
export function topicNames(index: KnowledgeIndex, ref: TopicRef): [string, string] {
  const domain = index.domains.find(d => d.id === ref.domain)
  const topic = domain?.topics.find(t => t.id === ref.topic)
  return [domain?.name ?? ref.domain, topic?.name ?? ref.topic]
}

/** 把笔记里的相对路径链接（如 ../networks/http.md）换成目标笔记，找不到返回 null。 */
export function resolveNoteLink(index: KnowledgeIndex, from: NoteCard, href: string): NoteCard | null {
  const [target = ''] = href.split(/[?#]/)
  if (!target || /^[a-z]+:|^\/\//i.test(target)) return null
  const path = resolvePath(from.path, target).replace(/\.md$/, '')
  return Object.values(index.notes).find(n => n.path === path) ?? null
}

/** 以 from 所在的文件夹为起点解析相对路径。 */
export function resolvePath(from: string, target: string): string {
  if (target.startsWith('/')) return target.slice(1)
  const parts = from.split('/').slice(0, -1)
  for (const part of target.split('/')) {
    if (part === '..') parts.pop()
    else if (part && part !== '.') parts.push(part)
  }
  return parts.join('/')
}

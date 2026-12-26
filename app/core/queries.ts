import { nameKey } from './needs.ts'
import type { Want } from './ports.ts'
import type { DomainNode, Folder, KnowledgeIndex, NoteCard, OutlineItem, TopicRef } from './types.ts'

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

/**
 * 把一个目录里的笔记按分组放好，分组出现在它第一篇笔记的位置。
 * 分组和同级的某篇笔记同名时合成一个，既是那篇笔记，也有下级。
 */
function topicFolder(index: KnowledgeIndex, ref: TopicRef): Folder {
  const topic = index.domains.find(d => d.id === ref.domain)?.topics.find(t => t.id === ref.topic)
  const root: Folder = { name: topic?.name ?? ref.topic, children: [] }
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
  return root
}

/** 从领域到这篇所在的分组，一层一层排好。 */
export function pathTo(index: KnowledgeIndex, { home, group }: NoteCard): Folder[] {
  const domain = index.domains.find(d => d.id === home.domain)
  const topics = (domain?.topics ?? []).map(t => ({ id: t.id, folder: topicFolder(index, { domain: home.domain, topic: t.id }) }))
  let at = topics.find(t => t.id === home.topic)?.folder
  const path = [{ name: domain?.name ?? home.domain, children: topics.map(t => t.folder).filter(f => f.children.length) }, ...(at ? [at] : [])]
  for (const name of group) {
    at = at?.children.find(c => c.name === name)
    if (at) path.push(at)
  }
  return path
}

/** 这一层里一共有几篇，同名的那篇也算。 */
export const notesIn = (folder: Folder): number => folder.children.reduce((sum, child) => sum + notesIn(child), folder.note ? 1 : 0)

/** 把一个目录排成一行一行的大纲，下级缩进在上级下面。 */
export function topicOutline(index: KnowledgeIndex, ref: TopicRef): OutlineItem[] {
  const flatten = (branch: Folder, depth: number, prefix: string): OutlineItem[] =>
    branch.children.flatMap((child) => {
      const key = child.children.length || !child.note ? `${prefix}/${child.name}` : child.note.slug
      const inner = flatten(child, depth + 1, key)
      return [{ key, name: child.name, depth, note: child.note, count: inner.filter(i => i.note).length }, ...inner]
    })
  return flatten(topicFolder(index, ref), 0, `${ref.domain}/${ref.topic}`)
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

function childOf(parent: Folder, name: string): Folder {
  const found = parent.children.find(c => c.name === name)
  if (found) return found
  const created: Folder = { name, children: [] }
  parent.children.push(created)
  return created
}

/** 相关但不是前置，也不靠这篇的笔记，那两种另外列。 */
export function relatedNotes(index: KnowledgeIndex, note: NoteCard): NoteCard[] {
  const listed = nearby(index, note)
  return note.related.filter(slug => !listed.has(slug)).map(slug => index.notes[slug]!)
}

export interface NoteReason {
  note: NoteCard
  why: string
}

/** 哪些笔记要先懂这篇。只在那些笔记里写一次，这边自动列出来。 */
export function basisOf(index: KnowledgeIndex, slug: string): NoteReason[] {
  return Object.values(index.notes).flatMap(note => note.needs.filter(n => n.note === slug).map(({ why }) => ({ note, why })))
}

/** 正文里链接到这篇、又没在别处列出来的笔记。 */
export function mentionsOf(index: KnowledgeIndex, note: NoteCard): NoteCard[] {
  const listed = new Set([...nearby(index, note), ...note.related, ...seriesNotes(index, note).map(n => n.slug)])
  return Object.values(index.notes).filter(n => n.mentions.includes(note.slug) && !listed.has(n.slug))
}

function nearby(index: KnowledgeIndex, note: NoteCard): Set<string | null> {
  return new Set([...note.needs.map(n => n.note), ...basisOf(index, note.slug).map(b => b.note.slug)])
}

/** 叫这个名字的笔记，按标题和短名找。 */
export const noteNamed = (index: KnowledgeIndex, name: string): NoteCard | undefined =>
  Object.values(index.notes).find(n => [n.title, ...n.aka].some(other => nameKey(other) === nameKey(name)))

/** 还没有笔记的知识：写进了「先要懂」的，或者读的时候自己记下的。 */
export interface Gap {
  name: string
  place: TopicRef | null
  neededBy: NoteReason[]
  /** 直接或间接靠它的笔记一共有几篇。 */
  reach: number
  /** 自己是在哪里记下的，没记过就是 null。那篇后来没了，note 也是 null。 */
  seen: { note: NoteCard | null, hash: string, added: number } | null
  /** 懂了，不用再补。 */
  known: boolean
}

/** 靠它的内容越多，越排在前面；都是自己记的，后记的在前。写好了同名的笔记就不再列出来。 */
export function knowledgeGaps(index: KnowledgeIndex, wants: Want[] = []): Gap[] {
  const gaps = new Map<string, Gap>()
  for (const note of Object.values(index.notes)) {
    for (const need of note.needs.filter(n => !n.note)) {
      const gap = gaps.get(nameKey(need.name)) ?? emptyGap(need.name)
      gap.place ??= need.place
      gap.neededBy.push({ note, why: need.why })
      gaps.set(nameKey(need.name), gap)
    }
  }
  for (const gap of gaps.values()) gap.reach = laterNotes(index, gap.neededBy.map(n => n.note.slug)).size
  for (const { name, from, hash, added, state } of wants) {
    const gap = gaps.get(nameKey(name)) ?? (from && !noteNamed(index, name) ? emptyGap(name) : null)
    if (!gap || state === 'gone') continue
    gap.known = state === 'known'
    if (from) gap.seen = { note: index.notes[from] ?? null, hash, added }
    gaps.set(nameKey(name), gap)
  }
  return [...gaps.values()].sort((a, b) => b.reach - a.reach || (b.seen?.added ?? 0) - (a.seen?.added ?? 0) || a.name.localeCompare(b.name, 'zh'))
}
const emptyGap = (name: string): Gap => ({ name, place: null, neededBy: [], reach: 0, seen: null, known: false })

/** 从这几篇开始，一路往后数到所有靠它们的笔记，包括它们自己。 */
export function laterNotes(index: KnowledgeIndex, slugs: string[]): Set<string> {
  const found = new Set(slugs)
  for (const slug of found) for (const { note } of basisOf(index, slug)) found.add(note.slug)
  return found
}

/** 目录里排在前后的两篇，和左边列表的顺序一样。 */
export function neighbours(index: KnowledgeIndex, note: NoteCard): { previous: NoteCard | null, next: NoteCard | null } {
  const notes = topicOutline(index, note.home).flatMap(item => item.note ?? [])
  const at = notes.indexOf(note)
  return { previous: notes[at - 1] ?? null, next: notes[at + 1] ?? null }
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

/** note 是要打开的笔记，null 表示就在这一篇里。hash 是要去的小节，带 #，可以是空的。 */
export interface NoteTarget {
  note: NoteCard | null
  hash: string
}

/**
 * 笔记里的链接在这个网站里通向哪。认三种写法：指向笔记文件的相对路径（如 ../networks/http.md）、
 * 在本站复制的地址，和某篇笔记 source 里写的原文地址。都对不上就返回 null，照原样打开。
 */
export function resolveNoteLink(index: KnowledgeIndex, from: NoteCard, href: string): NoteTarget | null {
  const hash = /#.+$/.exec(href)?.[0] ?? ''
  const key = linkKey(from.path, href)
  const note = key && Object.values(index.notes).find(n => n.path === key || pageKey(n.slug) === key || (n.source && articleKey(n.source) === key))
  if (!note) return null
  if (note !== from) return { note, hash }
  // 指向自己的链接：有小节就在这一篇里跳，没有就是想去看原文。
  return hash ? { note: null, hash } : null
}

/** 在本站复制来的笔记地址，自己电脑上打开的和线上的都算。线上换了地址就加一个，旧的留着，以前贴的链接才不会断。 */
const OWN_PAGE = /^https?:\/\/(?:(?:127\.0\.0\.1|localhost)(?::\d+)?|leesonnnt\.github\.io\/engineer-notes)\/notes\/([a-z0-9-]+)\/?$/i

export const pageKey = (slug: string) => `/notes/${slug}`

/** 链接指向哪：笔记文件的路径、本站的网址，或者整理过的原文地址。都不是就返回 null。 */
export function linkKey(from: string, href: string): string | null {
  const [target = ''] = href.split(/[?#]/)
  const own = OWN_PAGE.exec(target)?.[1]
  if (own) return pageKey(own)
  if (/^https?:/i.test(target)) return articleKey(target)
  if (!target || /^[a-z]+:|^\/\//i.test(target)) return null
  return resolvePath(from, target).replace(/\.md$/, '')
}

/** 同一篇文章的地址有好几种写法：带不带 www、语言代码、结尾的斜杠和参数。去掉这些再比较。 */
export function articleKey(address: string): string {
  return address
    .replace(/[?#].*$/, '')
    .replace(/^https?:\/\/(www\.)?/i, '')
    .replace(/^([^/]+)\/(zh|en)(?=\/|$)/i, '$1')
    .replace(/\/+$/, '')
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

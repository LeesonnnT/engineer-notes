import type { DomainNode, KnowledgeIndex, NoteCard, TopicRef } from './types.ts'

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

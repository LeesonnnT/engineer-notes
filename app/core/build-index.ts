import type {
  DomainConfig, DomainNode, Issue, KnowledgeIndex, NoteCard, RawNote, TopicRef,
} from './types.ts'
import { linkNeeds, parseNeeds } from './needs.ts'
import { articleKey, linkKey, pageKey } from './queries.ts'

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
/** /notes/ 下面已经有页面用了的名字。 */
const TAKEN = ['recent', 'gaps']

/** 把领域清单和所有笔记整理成知识索引，同时列出需要修的问题。 */
export function buildIndex(domains: DomainConfig[], rawNotes: RawNote[]): { index: KnowledgeIndex, issues: Issue[] } {
  const issues: Issue[] = [...checkDomains(domains)]
  const topics = new Set(domains.flatMap(d => d.topics.map(t => `${d.id}/${t.id}`)))
  const notes = new Map<string, NoteCard>()
  const sources = new Map<string, NoteCard>()

  for (const raw of rawNotes) {
    const report = (message: string) => issues.push({ path: raw.path, message })
    const card = toCard(raw, topics, report)
    if (!card) continue
    const taken = notes.get(card.slug)
    if (taken) report(`网址名 ${card.slug} 和 ${taken.path} 重复，请给其中一篇写上不同的 slug`)
    else notes.set(card.slug, card)
    if (!card.source) continue
    const same = sources.get(articleKey(card.source))
    if (same) report(`原文地址和 ${same.path} 重复，只留一篇写 source，链接才知道该打开哪篇`)
    else sources.set(articleKey(card.source), card)
  }

  linkRelated(notes, issues)
  linkNeeds(notes, issues)
  linkMentions(notes, sources, rawNotes)

  return {
    index: { domains: domains.map(d => toDomainNode(d, [...notes.values()])), notes: Object.fromEntries(notes) },
    issues,
  }
}

function checkDomains(domains: DomainConfig[]): Issue[] {
  const issues: Issue[] = []
  const seen = new Set<string>()
  for (const domain of domains) {
    const report = (message: string) => issues.push({ path: 'knowledge.config.ts', message })
    if (seen.has(domain.id)) report(`领域 ${domain.id} 重复`)
    seen.add(domain.id)
    if (domain.place === 'layer' && domain.order === undefined) report(`领域 ${domain.id} 是一层板，需要写 order`)
    if (new Set(domain.topics.map(t => t.id)).size !== domain.topics.length) report(`领域 ${domain.id} 里有重复的目录`)
  }
  return issues
}

function toCard(raw: RawNote, topics: Set<string>, report: (message: string) => void): NoteCard | null {
  const parts = raw.path.split('/')
  if (parts.length !== 3) {
    report('笔记要放在「领域/目录/文件」这样的三级路径里')
    return null
  }
  const [domain, topic, file] = parts as [string, string, string]
  if (!topics.has(`${domain}/${topic}`)) {
    report(`knowledge.config.ts 里没有目录 ${domain}/${topic}`)
    return null
  }
  const slug = raw.slug || file
  if (!SLUG.test(slug)) {
    report(`网址名 ${slug} 只能用小写英文、数字和连字符，请改文件名或写上 slug`)
    return null
  }

  if (TAKEN.includes(slug)) {
    report(`网址名 ${slug} 已经是网站自己的页面，请换个文件名或写上 slug`)
    return null
  }

  const also: TopicRef[] = []
  for (const ref of raw.also ?? []) {
    const [d, t] = ref.split('/')
    if (!d || !t || !topics.has(ref)) report(`also 里的 ${ref} 不存在`)
    else if (ref === `${domain}/${topic}`) report(`also 里不用写笔记自己所在的目录 ${ref}`)
    else also.push({ domain: d, topic: t })
  }

  return {
    slug,
    title: raw.title,
    summary: raw.summary ?? '',
    kind: raw.kind ?? 'article',
    date: raw.date ?? '',
    order: raw.order ?? null,
    group: raw.group ?? [],
    tags: raw.tags ?? [],
    home: { domain, topic },
    also,
    related: raw.related ?? [],
    series: raw.series ?? null,
    source: raw.source ?? '',
    aka: raw.aka ?? [],
    needs: parseNeeds(raw.needs ?? [], topics, report),
    mentions: [],
    isPrivate: raw.isPrivate,
    path: raw.path,
  }
}

/** 关联是双向的：A 写了 B，B 的页面也会出现 A。 */
function linkRelated(notes: Map<string, NoteCard>, issues: Issue[]) {
  const links = new Map<string, Set<string>>([...notes.keys()].map(slug => [slug, new Set<string>()]))
  for (const note of notes.values()) {
    for (const slug of note.related) {
      const target = notes.get(slug)
      if (!target) issues.push({ path: note.path, message: `related 里的 ${slug} 不存在` })
      else if (target.isPrivate && !note.isPrivate) {
        issues.push({ path: note.path, message: `公开笔记不能关联需要解锁的笔记 ${slug}，别人打开会断开` })
      }
      else if (target !== note) {
        links.get(note.slug)!.add(slug)
        links.get(slug)!.add(note.slug)
      }
    }
  }
  for (const note of notes.values()) note.related = [...links.get(note.slug)!]
}

function linkMentions(notes: Map<string, NoteCard>, sources: Map<string, NoteCard>, rawNotes: RawNote[]) {
  const byPath = new Map([...notes.values()].flatMap(note => [[note.path, note], [pageKey(note.slug), note]] as const))
  for (const { path, links } of rawNotes) {
    const note = byPath.get(path)
    if (!note || !links) continue
    const found = links.map(href => linkKey(path, href) ?? '').map(key => byPath.get(key) ?? sources.get(key))
    note.mentions = [...new Set(found.filter(n => n && n !== note).map(n => n!.slug))]
  }
}

function toDomainNode(domain: DomainConfig, notes: NoteCard[]): DomainNode {
  const belongs = (note: NoteCard, topic: string) =>
    [note.home, ...note.also].some(ref => ref.domain === domain.id && ref.topic === topic)
  return {
    ...domain,
    topics: domain.topics.map(topic => ({
      ...topic,
      notes: notes.filter(n => belongs(n, topic.id)).sort(byReadingOrder).map(n => n.slug),
    })),
  }
}

/** 写了 order 的排前面，其余按日期从早到晚，最后按标题。 */
function byReadingOrder(a: NoteCard, b: NoteCard): number {
  return (a.order ?? Infinity) - (b.order ?? Infinity) || a.date.localeCompare(b.date) || a.title.localeCompare(b.title, 'zh')
}

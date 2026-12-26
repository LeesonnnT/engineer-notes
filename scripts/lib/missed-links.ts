import { nameKey } from '../../app/core/needs.ts'
import { knowledgeGaps, laterNotes } from '../../app/core/queries.ts'
import type { KnowledgeIndex, NoteCard } from '../../app/core/types.ts'

/** 有几篇笔记的正文提到了这个知识，却没有和它连上。 */
export interface MissedLink {
  name: string
  notes: NoteCard[]
}

interface Concept {
  names: string[]
  /** 已经连上的笔记，直接的、间接的都算。 */
  linked: Set<string>
  isFresh: boolean
}

/**
 * 找出可能漏掉的关系。只看短名和还没写的知识：标题太长，正文里不会原样出现。
 * fresh 是这次新写的，或者改过短名、「先要懂」的笔记。两头都是旧的就不提，免得每次都列一遍。
 */
export function missedLinks(index: KnowledgeIndex, texts: Map<string, string>, fresh: Set<string>): MissedLink[] {
  const notes = Object.values(index.notes)
  const concepts: Concept[] = [
    ...notes.filter(n => n.aka.length).map(note => ({ names: note.aka, linked: linkedTo(index, note), isFresh: fresh.has(note.slug) })),
    ...knowledgeGaps(index).map(({ name, neededBy }) => {
      const users = neededBy.map(n => n.note.slug)
      return { names: [name], linked: laterNotes(index, users), isFresh: users.some(slug => fresh.has(slug)) }
    }),
  ]
  return concepts.flatMap(({ names, linked, isFresh }) => {
    const patterns = names.map(toPattern)
    const found = notes.filter(n => (isFresh || fresh.has(n.slug)) && !linked.has(n.slug) && patterns.some(p => p.test(texts.get(n.slug) ?? '')))
    return found.length ? [{ name: names[0]!, notes: found }] : []
  })
}

/** 去掉代码块和链接地址，只留读者看得到的文字。 */
export function visibleText(markdown: string): string {
  return markdown.replace(/^( *)```[\s\S]*?^\1```/gm, '').replace(/\]\([^)]*\)/g, ']')
}

function linkedTo(index: KnowledgeIndex, note: NoteCard): Set<string> {
  const earlier = new Set([note.slug])
  for (const slug of earlier) for (const need of index.notes[slug]!.needs) if (need.note) earlier.add(need.note)
  const mentionedBy = Object.values(index.notes).filter(n => n.mentions.includes(note.slug)).map(n => n.slug)
  return new Set([...earlier, ...laterNotes(index, [note.slug]), ...note.related, ...note.mentions, ...mentionedBy])
}

/** 不管大小写和中英文之间的空格；英文要整个词对上，EXPLAIN 不会认成 explained。 */
function toPattern(name: string): RegExp {
  const letters = [...nameKey(name)].map(c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const start = /^[a-z0-9]/i.test(name) ? '(?<![a-z0-9])' : ''
  const end = /[a-z0-9]$/i.test(name) ? '(?![a-z0-9])' : ''
  return new RegExp(start + letters.join('\\s*') + end, 'i')
}

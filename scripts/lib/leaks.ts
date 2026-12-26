import type { Issue, NoteCard } from '../../app/core/types.ts'

/** 一行去掉格式后至少这么长，才算能认出来的原话。 */
const LINE = 20
/** 更短的标题（如「导读」「索引」）本来就会在别处出现，不拿来判断。 */
const TITLE = 8

export interface NoteSource {
  path: string
  title: string
  isPrivate: boolean
  text: string
}

/** 找出公开笔记里和需要解锁的笔记一字不差的段落，多半是复制时带过去的。代码和表格不算。 */
export function copiedLines(sources: NoteSource[]): Issue[] {
  const owners = new Map<string, NoteSource>()
  for (const note of sources.filter(s => s.isPrivate)) {
    for (const line of proseLines(note.text)) owners.set(line, note)
  }
  return sources.filter(s => !s.isPrivate).flatMap((note) => {
    const line = proseLines(note.text).find(l => owners.has(l))
    return line ? [{ path: note.path, message: `有一段和需要解锁的笔记「${owners.get(line)!.title}」一样：${line.slice(0, 30)}…` }] : []
  })
}

/** 找出一份公开文件里提到的需要解锁的笔记：看网址、路径和足够独特的标题。 */
export function leakedNotes(text: string, privateNotes: NoteCard[], publicTitles: Set<string>): NoteCard[] {
  return privateNotes.filter((note) => {
    const address = new RegExp(`(${escape(note.path)}|/notes/${note.slug})(?![a-z0-9-])`)
    const distinct = note.title.length >= TITLE && !publicTitles.has(note.title)
    return address.test(text) || (distinct && text.includes(note.title))
  })
}

/** 公开笔记自己写着的标题和分组名。需要解锁的笔记恰好同名时，出现这些字不算泄露。 */
export function publicNames(notes: NoteCard[]): Set<string> {
  return new Set(notes.filter(n => !n.isPrivate).flatMap(n => [n.title, ...n.group]))
}

function proseLines(text: string): string[] {
  return text
    .replace(/^( *)```[\s\S]*?^\1```/gm, '')
    .split('\n')
    .filter(line => !line.trimStart().startsWith('|'))
    .map(line => line.replace(/[*_`#>\s-]/g, ''))
    .filter(line => line.length >= LINE)
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

import type { Issue, Need, NoteCard } from './types.ts'

type Report = (message: string) => void

/** 比较名字时不管大小写和空格：「B+树」和「B+ 树」是同一个。 */
export const nameKey = (name: string) => name.toLowerCase().replace(/\s+/g, '')

/** 从选中的文字里取出要记的词，去掉两头的标点。跨了行、太长、没有文字的不是一个词，返回 null。 */
export function termFrom(selected: string): string | null {
  const term = selected.trim().replace(/^[\s，。、；：？！,;:?!“”‘’"'「」『』《》【】]+|[\s，。、；：？！,;:?!“”‘’"'「」『』《》【】]+$/g, '')
  return /\p{L}/u.test(term) && !/[\n\t]/.test(term) && [...term].length <= 40 ? term.replace(/\s+/g, ' ') : null
}

/** 把「名字：为什么需要它」拆开。名字前面可以加上「领域/目录/」，说明还没写的这篇该放在哪。 */
export function parseNeeds(lines: string[], topics: Set<string>, report: Report): Need[] {
  return lines.flatMap((line): Need[] => {
    const at = line.indexOf('：')
    const written = line.slice(0, Math.max(at, 0)).trim()
    const why = line.slice(at + 1).trim()
    if (!written || !why) {
      report(`needs 里的「${line}」要写成「名字：为什么需要它」，中间用中文冒号`)
      return []
    }
    const [, domain = '', topic = '', rest = ''] = /^([a-z-]+)\/([a-z-]+)\/(.+)$/.exec(written) ?? []
    if (!rest) return [{ name: written, why, note: null, place: null }]
    if (!topics.has(`${domain}/${topic}`)) report(`needs 里的目录 ${domain}/${topic} 不存在`)
    return [{ name: rest.trim(), why, note: null, place: { domain, topic } }]
  })
}

/** 给每条「先要懂」找到对应的笔记，按网址名、短名、标题的顺序认。找不到的就是还没写的知识。 */
export function linkNeeds(notes: Map<string, NoteCard>, issues: Issue[]) {
  const named = nameBook(notes, issues)
  for (const note of notes.values()) {
    const report: Report = message => issues.push({ path: note.path, message })
    const seen = new Set<string>()
    for (const need of note.needs) {
      const bySlug = notes.get(need.name)
      const [found, ...others] = bySlug ? [bySlug] : named.get(nameKey(need.name)) ?? []
      if (!found) {
        if (/^[a-z0-9]+(-[a-z0-9]+)+$/.test(need.name)) report(`needs 里的 ${need.name} 不存在。还没写的知识，直接写它的名字`)
      }
      else if (others.length) report(`有 ${others.length + 1} 篇都叫「${need.name}」，needs 里改写成其中一篇的网址名`)
      else if (found === note) report('needs 里不用写这篇自己')
      else if (bySlug?.isPrivate && !note.isPrivate) report(`公开笔记里不能出现需要解锁的笔记的网址名 ${need.name}，改写成它的短名`)
      else {
        need.note = found.slug
        if (bySlug) need.name = found.aka[0] ?? found.title
      }
      const key = need.note ?? nameKey(need.name)
      if (seen.has(key)) report(`needs 里的「${need.name}」写了两次`)
      seen.add(key)
    }
  }
  reportLoops(notes, issues)
}

/** 每个名字对应哪几篇。短名不能重复；标题可以，用到时再说清楚是哪篇。 */
function nameBook(notes: Map<string, NoteCard>, issues: Issue[]): Map<string, NoteCard[]> {
  const book = new Map<string, NoteCard[]>()
  const add = (name: string, note: NoteCard) => {
    const same = book.get(nameKey(name)) ?? []
    if (!same.includes(note)) book.set(nameKey(name), [...same, note])
  }
  for (const note of notes.values()) add(note.title, note)
  for (const note of notes.values()) {
    for (const name of note.aka) {
      const taken = book.get(nameKey(name))?.find(n => n !== note)
      if (taken) issues.push({ path: note.path, message: `短名「${name}」已经被 ${taken.path} 用了，换一个` })
      add(name, note)
    }
  }
  return book
}

/** A 要先懂 B、B 又要先懂 A，读者就不知道从哪开始了。 */
function reportLoops(notes: Map<string, NoteCard>, issues: Issue[]) {
  const done = new Set<string>()
  const visit = (slug: string, trail: string[]) => {
    const at = trail.indexOf(slug)
    if (at !== -1) {
      const names = [...trail.slice(at), slug].map(s => notes.get(s)!.aka[0] ?? notes.get(s)!.title)
      issues.push({ path: notes.get(slug)!.path, message: `「先要懂」绕了一圈：${names.join(' → ')}。去掉其中不是必需的一条` })
      return
    }
    if (done.has(slug)) return
    for (const need of notes.get(slug)!.needs) if (need.note) visit(need.note, [...trail, slug])
    done.add(slug)
  }
  for (const slug of notes.keys()) visit(slug, [])
}

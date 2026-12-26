import { freshNotes } from './lib/fresh-notes.ts'
import { copiedLines } from './lib/leaks.ts'
import { missedLinks, visibleText } from './lib/missed-links.ts'
import { readNotes } from './lib/read-notes.ts'

const { index, sources, ...read } = readNotes('local')
const issues = [...read.issues, ...copiedLines(sources)]
if (issues.length) {
  console.error(`发现 ${issues.length} 个问题：\n`)
  for (const { path, message } of issues) console.error(`  ${path}\n    ${message}\n`)
  process.exit(1)
}
const notes = Object.values(index.notes)
console.log(`检查通过：公开 ${notes.filter(n => !n.isPrivate).length} 篇，需要解锁 ${notes.filter(n => n.isPrivate).length} 篇。`)

const SHOWN = 6
const fresh = freshNotes()
const slugOf = new Map(notes.map(n => [`${n.isPrivate ? 'content-private' : 'content'}/${n.path}.md`, n.slug]))
const texts = new Map(sources.map(s => [slugOf.get(s.path)!, visibleText(s.text)]))
const missed = missedLinks(index, texts, new Set([...fresh].map(path => slugOf.get(path)!).filter(Boolean)))
if (missed.length) {
  console.log('\n下面这些提到了某个知识，但没有连上。要不要连由你决定，不影响发布：\n')
  for (const { name, notes: found } of missed) {
    const titles = found.slice(0, SHOWN).map(n => `    ${n.title}`)
    console.log(`  ${name}\n${titles.join('\n')}${found.length > SHOWN ? `\n    还有 ${found.length - SHOWN} 篇` : ''}\n`)
  }
}

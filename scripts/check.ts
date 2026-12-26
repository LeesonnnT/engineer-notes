import { copiedLines } from './lib/leaks.ts'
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

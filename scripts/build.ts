import { spawnSync } from 'node:child_process'
import { existsSync, globSync, lstatSync, readFileSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import type { NoteCard } from '../app/core/types.ts'
import { copiedLines, leakedNotes, publicNames } from './lib/leaks.ts'
import { readNotes } from './lib/read-notes.ts'
import { ROOT, outputDir } from './lib/scope.ts'
import type { Scope } from './lib/scope.ts'

const scope: Scope = process.argv[2] === 'local' ? 'local' : 'public'
const target = join(ROOT, scope === 'local' ? 'site' : 'site-public')
const built = join(outputDir(scope), 'public')

const { index, issues } = readNotes(scope)
if (issues.length) fail(issues.map(i => `${i.path}：${i.message}`))

const nuxt = join(ROOT, 'node_modules/nuxt/bin/nuxt.mjs')
const run = spawnSync(process.execPath, [nuxt, 'generate'], {
  cwd: ROOT, stdio: 'inherit', env: { ...process.env, NOTES_SCOPE: scope },
})
// Nuxt 会顺手建一个指向构建结果的 dist 链接，结果搬走后它就失效了，还会让备份中断。
const link = join(ROOT, 'dist')
if (lstatSync(link, { throwIfNoEntry: false })?.isSymbolicLink()) rmSync(link)
if (run.status !== 0) fail(['构建没有完成，原来的网站没有动。'])

// 框架附带的压缩内容库，页面不用它，泄露检查也读不进去，所以不放进结果。
rmSync(join(built, '__nuxt_content'), { recursive: true, force: true })

const problems = checkOutput(Object.values(index.notes))
if (problems.length) fail(problems)

// 新网站确认没问题才换上去，中途失败也不影响正在用的那份。
const old = `${target}.old`
rmSync(old, { recursive: true, force: true })
if (existsSync(target)) renameSync(target, old)
renameSync(built, target)
rmSync(old, { recursive: true, force: true })
console.log(`\n${scope === 'local' ? '本地版' : '公开版'}已更新：${target}（${Object.keys(index.notes).length} 篇）`)

function checkOutput(notes: NoteCard[]): string[] {
  const missing = ['index.html', '404.html', 'data/catalog.json', 'data/search.json', ...notes.map(n => `notes/${n.slug}/index.html`)]
    .filter(file => !existsSync(join(built, file)))
    .map(file => `构建结果里缺少 ${file}`)
  return scope === 'public' ? [...missing, ...findLeaks()] : missing
}

/** 公开版最后一道检查：不能出现私密笔记的标题、网址、图片，或从里面复制来的段落。 */
function findLeaks(): string[] {
  const all = readNotes('local')
  const notes = Object.values(all.index.notes)
  const secrets = notes.filter(n => n.isPrivate)
  const publicTitles = publicNames(notes)
  const leaks = copiedLines(all.sources).map(i => `${i.path}：${i.message}`)
  if (existsSync(join(built, 'media/private'))) leaks.push('公开版里出现了私密图片')
  for (const file of globSync('**/*.{html,json,js,txt,xml,sql}', { cwd: built })) {
    const text = readFileSync(join(built, file), 'utf8')
    for (const note of leakedNotes(text, secrets, publicTitles)) leaks.push(`公开版的 ${file} 里出现了私密笔记「${note.title}」`)
  }
  return leaks
}

function fail(messages: string[]): never {
  console.error(`\n${messages.join('\n')}`)
  process.exit(1)
}

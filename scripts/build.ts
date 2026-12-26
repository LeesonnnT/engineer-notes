import { spawn } from 'node:child_process'
import { existsSync, globSync, lstatSync, readFileSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { parseKey } from '../app/core/sealed-box.ts'
import type { NoteCard } from '../app/core/types.ts'
import { copiedLines, leakedNotes, publicNames } from './lib/leaks.ts'
import { readNotes } from './lib/read-notes.ts'
import { PRIVATE_DIR, ROOT, outputDir } from './lib/scope.ts'
import type { Scope } from './lib/scope.ts'
import { sealNotes } from './lib/seal-notes.ts'

const scope = process.argv[2] === 'local' ? 'local' : 'public'
const target = join(ROOT, scope === 'local' ? 'site' : 'site-public')
const built = join(outputDir(scope), 'public')

/** 设了密钥，公开版里才会放上加密的笔记。 */
const key = scope === 'public' ? process.env.NOTES_KEY : undefined
if (key && !parseKey(key)) fail(['NOTES_KEY 的格式不对，要用 pnpm keys 生成的那种。'])
/** 设了令牌，解锁后的几台设备就能同步阅读记录。令牌和笔记一起加密。 */
const token = key ? process.env.SYNC_TOKEN?.trim() : undefined
const repo = process.env.SYNC_REPO
if (token && !repo) fail(['设了 SYNC_TOKEN，还要用 SYNC_REPO 说明存到哪个仓库。'])
if (key && !existsSync(PRIVATE_DIR)) fail(['设了 NOTES_KEY，但是没有找到 content-private/ 文件夹。'])

const { index, issues } = readNotes(scope)
if (issues.length) fail(issues.map(i => `${i.path}：${i.message}`))
if (key) {
  const locked = readNotes('sealed').issues
  if (locked.length) fail(secret(locked.map(i => `${i.path}：${i.message}`)))
}

// 一个一个来：同时构建很吃内存，电脑上开着别的程序时会失败。
const pages = await generate(scope)
const data = pages && key ? await generate('sealed') : pages
// Nuxt 会顺手建一个指向构建结果的 dist 链接，结果搬走后它就失效了，还会让备份中断。
const link = join(ROOT, 'dist')
if (lstatSync(link, { throwIfNoEntry: false })?.isSymbolicLink()) rmSync(link)
if (!data) fail(['构建没有完成，原来的网站没有动。'])

// 框架附带的压缩内容库，页面不用它，泄露检查也读不进去，所以不放进结果。
rmSync(join(built, '__nuxt_content'), { recursive: true, force: true })

const sealed = key
  ? await sealNotes(key, join(outputDir('sealed'), 'public'), join(built, 'locked'), token && repo ? { repo, token } : null).catch((error: Error) => fail(secret([`加密没有完成：${error.message}`])))
  : null

const problems = checkOutput(Object.values(index.notes))
if (problems.length) fail(problems)

// 新网站确认没问题才换上去，中途失败也不影响正在用的那份。
const old = `${target}.old`
rmSync(old, { recursive: true, force: true })
if (existsSync(target)) renameSync(target, old)
renameSync(built, target)
rmSync(old, { recursive: true, force: true })
console.log(`\n${scope === 'local' ? '本地版' : '公开版'}已更新：${target}（${Object.keys(index.notes).length} 篇）`)
if (sealed) console.log(`另外加密了 ${sealed.notes} 篇需要解锁的笔记和 ${sealed.images} 张图片。`)
else if (scope === 'public') console.log('没有设置 NOTES_KEY，这次只有公开笔记。')
if (sealed && !token) console.log('没有设置 SYNC_TOKEN，阅读记录只存在各自的浏览器里。')

/** 返回有没有成功。sealed 版的输出里有笔记的网址名，平时不显示，失败时才拿出来看。 */
function generate(scope: Scope): Promise<boolean> {
  const quiet = scope === 'sealed'
  const env: NodeJS.ProcessEnv = { ...process.env, NOTES_SCOPE: scope, NOTES_LOCKED: key ? '1' : '', NOTES_SYNC: token ? '1' : '' }
  delete env.NOTES_KEY
  delete env.SYNC_TOKEN
  const nuxt = join(ROOT, 'node_modules/nuxt/bin/nuxt.mjs')
  const run = spawn(process.execPath, [nuxt, 'generate'], {
    cwd: ROOT,
    stdio: ['ignore', quiet ? 'pipe' : 'inherit', quiet ? 'pipe' : 'inherit'],
    env,
  })
  const output: Buffer[] = []
  run.stdout?.on('data', chunk => output.push(chunk))
  run.stderr?.on('data', chunk => output.push(chunk))
  return new Promise((resolve) => {
    run.on('close', (code) => {
      if (code !== 0 && quiet) console.error(secret([Buffer.concat(output).toString()]).join('\n'))
      resolve(code === 0)
    })
  })
}

function checkOutput(notes: NoteCard[]): string[] {
  const missing = ['index.html', '404.html', 'data/catalog.json', 'data/search.json', ...notes.map(n => `notes/${n.slug}/index.html`)]
    .filter(file => !existsSync(join(built, file)))
    .map(file => `构建结果里缺少 ${file}`)
  return scope === 'public' ? [...missing, ...secret(findLeaks())] : missing
}

/** 公开版最后一道检查：没加密的文件里，不能出现需要解锁的笔记的标题、网址、图片，或从里面复制来的段落。 */
function findLeaks(): string[] {
  const all = readNotes('local')
  const notes = Object.values(all.index.notes)
  const secrets = notes.filter(n => n.isPrivate)
  const publicTitles = publicNames(notes)
  const leaks = copiedLines(all.sources).map(i => `${i.path}：${i.message}`)
  if (existsSync(join(built, 'media/private'))) leaks.push('公开版里出现了没加密的图片')
  for (const file of globSync('**/*.{html,json,js,txt,xml,sql}', { cwd: built })) {
    const text = readFileSync(join(built, file), 'utf8')
    if (token && text.includes(token)) leaks.push(`公开版的 ${file} 里出现了没加密的同步令牌`)
    for (const note of leakedNotes(text, secrets, publicTitles)) leaks.push(`公开版的 ${file} 里出现了需要解锁的笔记「${note.title}」`)
  }
  return leaks
}

/** GitHub 上的运行记录谁都能看，提到需要解锁的笔记时只说有几处。 */
function secret(messages: string[]): string[] {
  if (!process.env.CI || !messages.length) return messages
  return [`有 ${messages.length} 处问题涉及需要解锁的笔记。这里的记录是公开的，不列出来，请在自己电脑上运行 pnpm build:public 查看。`]
}

function fail(messages: string[]): never {
  console.error(`\n${messages.join('\n')}`)
  process.exit(1)
}

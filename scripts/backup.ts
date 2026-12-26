import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, renameSync, rmSync, statSync } from 'node:fs'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { readNotes } from './lib/read-notes.ts'
import { ROOT } from './lib/scope.ts'

const SKIP = ['node_modules', '.nuxt', '.nuxt-local', '.nuxt-sealed', '.data', '.output', 'dist', 'site.old', 'site-public', 'site-public.old', '.env']

if (existsSync(join(ROOT, '.env'))) process.loadEnvFile(join(ROOT, '.env'))
const destination = process.argv[2] ?? process.env.BACKUP_DIR
if (!destination) {
  stop('要备份到哪里？例如：pnpm backup E:\\backup\n想每次都用同一个位置，就在 .env 里写 BACKUP_DIR=E:\\backup')
}
const folder = resolve(destination)
if (!relative(ROOT, folder).startsWith('..') && resolve(folder, '/') === resolve(ROOT, '/')) {
  stop('备份要放在项目外面，最好是移动硬盘或网盘文件夹。')
}

console.log('先更新本地网站，保证备份里的是最新的……')
const build = spawnSync(process.execPath, [join(ROOT, 'scripts/build.ts'), 'local'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] })
if (build.status !== 0) stop('网站没有生成成功，这次没有备份。')

const windows = process.platform === 'win32'
const tar = windows ? join(process.env.SystemRoot ?? 'C:\\Windows', 'System32/tar.exe') : 'tar'
const project = basename(ROOT)
const file = join(folder, `${project}-${timestamp()}${windows ? '.zip' : '.tar.gz'}`)
const partial = join(folder, `.${project}-unfinished${windows ? '.zip' : '.tar.gz'}`)

mkdirSync(folder, { recursive: true })
rmSync(partial, { force: true })
const packed = spawnSync(tar, [
  '-a', '-c', '-f', partial, ...SKIP.map(name => `--exclude=${project}/${name}`), '-C', dirname(ROOT), project,
], { stdio: ['ignore', 'inherit', 'inherit'] })
if (packed.status !== 0) discard('打包没有完成，没有生成备份文件。')

// 打完包再读一遍，确认每篇笔记和网站都在里面。
const listed = spawnSync(tar, ['-tf', partial], { encoding: 'utf8', maxBuffer: 1 << 28 })
const inside = new Set(listed.stdout.split(/\r?\n/))
const notes = Object.values(readNotes('local').index.notes)
const missing = [
  'site/index.html', 'scripts/serve.mjs', 'start.cmd',
  ...notes.map(n => `${n.isPrivate ? 'content-private' : 'content'}/${n.path}.md`),
].filter(name => !inside.has(`${project}/${name}`))
if (missing.length) discard(`备份不完整，缺少：\n${missing.join('\n')}`)

renameSync(partial, file)
console.log(`备份好了：${file}\n${notes.length} 篇笔记，${(statSync(file).size / 1024 / 1024).toFixed(1)} MB。里面有需要解锁的笔记，而且没有加密，不要公开分享。`)

function timestamp(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
}

/** 没做完的压缩包不留下，免得被当成能用的备份。 */
function discard(message: string): never {
  rmSync(partial, { force: true })
  stop(message)
}

function stop(message: string): never {
  console.error(message)
  process.exit(1)
}

import { execFileSync, spawn } from 'node:child_process'
import { createInterface } from 'node:readline/promises'
import { setUpKeys } from './lib/key-steps.ts'
import { ROOT } from './lib/scope.ts'

const origin = execFileSync('git', ['config', '--get', 'remote.origin.url'], { cwd: ROOT, encoding: 'utf8' }).trim()
const repo = /github\.com[:/](.+?)(\.git)?$/.exec(origin)?.[1]
if (!repo) {
  console.error('没有找到 GitHub 仓库地址，先用 git remote add origin 设置好。')
  process.exit(1)
}

const COPY: Record<string, [string, string[]]> = { win32: ['clip', []], darwin: ['pbcopy', []] }
const OPEN: Record<string, [string, string[]]> = { win32: ['cmd', ['/c', 'start', '']], darwin: ['open', []] }

const lines = createInterface({ input: process.stdin, output: process.stdout })
await setUpKeys(repo, {
  say: text => console.log(text),
  ask: text => lines.question(text),
  copy(text) {
    const [command, args] = COPY[process.platform] ?? ['xclip', ['-selection', 'clipboard']]
    execFileSync(command, args, { input: text, stdio: ['pipe', 'ignore', 'inherit'] })
  },
  open(url) {
    const [command, args] = OPEN[process.platform] ?? ['xdg-open', []]
    spawn(command, [...args, url], { stdio: 'ignore', detached: true })
      .on('error', () => console.log(`  浏览器没有打开，请自己打开 ${url}`))
      .unref()
  },
})
lines.close()

// 本地打开网站。只用 Node 自带的功能，不装任何依赖也能运行，备份里的旧网站靠它打开。
import { spawn, spawnSync } from 'node:child_process'
import { createReadStream, existsSync, readdirSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const args = process.argv.slice(2)
const SITE = join(ROOT, args.includes('--public') ? 'site-public' : 'site')
const FIRST_PORT = 4310

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2',
  '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8',
}

export function createSiteServer(site) {
  return createServer((request, response) => {
    // 只回应本机地址，别的网站不能借浏览器来读需要解锁的笔记。
    const host = (request.headers.host ?? '').replace(/:\d+$/, '')
    if (host !== '127.0.0.1' && host !== 'localhost') return response.writeHead(403).end()

    const file = findFile(site, request.url ?? '/')
    const found = file ?? join(site, '404.html')
    response.writeHead(file ? 200 : 404, {
      'Content-Type': TYPES[extname(found).toLowerCase()] ?? 'application/octet-stream',
      'Cache-Control': found.includes(`${sep}_nuxt${sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    })
    if (request.method === 'HEAD') return response.end()
    createReadStream(found).on('error', () => response.destroy()).pipe(response)
  })
}

function findFile(site, url) {
  let path
  try {
    path = decodeURIComponent(url.split(/[?#]/)[0])
  }
  catch {
    return null
  }
  const full = normalize(join(site, path))
  if (full !== normalize(site) && !full.startsWith(normalize(site + sep))) return null
  return [full, join(full, 'index.html')].find(f => existsSync(f) && statSync(f).isFile()) ?? null
}

/** 文件夹自己的时间也算，删掉笔记同样能发现。 */
function newestChange(dir) {
  if (!existsSync(dir)) return 0
  const entries = readdirSync(dir, { withFileTypes: true }).filter(e => e.name !== '.git')
  return Math.max(statSync(dir).mtimeMs, ...entries.map((entry) => {
    const full = join(dir, entry.name)
    return entry.isDirectory() ? newestChange(full) : statSync(full).mtimeMs
  }))
}

function refresh() {
  const page = join(SITE, 'index.html')
  const builtAt = existsSync(page) ? statSync(page).mtimeMs : 0
  const changed = Math.max(...['content', 'content-private', 'knowledge.config.ts'].map((name) => {
    const full = join(ROOT, name)
    return !existsSync(full) ? 0 : statSync(full).isDirectory() ? newestChange(full) : statSync(full).mtimeMs
  }))
  if (builtAt >= changed) return
  if (existsSync(join(ROOT, 'node_modules'))) {
    console.log(builtAt ? '笔记有改动，正在更新网站……' : '第一次打开，正在生成网站……')
    if (spawnSync('pnpm build', { cwd: ROOT, shell: true, stdio: 'inherit' }).status === 0) return
  }
  if (!builtAt) {
    console.error('还没有生成网站。先在这个文件夹里运行 pnpm install，再运行 pnpm build。')
    process.exit(1)
  }
  console.log('这次没有更新成功，先打开上一次生成的网站。')
}

function listen(server, port) {
  server.once('error', (error) => {
    if (error.code === 'EADDRINUSE' && port < FIRST_PORT + 20) listen(server, port + 1)
    else throw error
  })
  server.listen(port, '127.0.0.1')
}

/** 只在真正打开后说一次：前面的端口被占用时会换下一个，不能把没用上的也说出来。 */
function announce(server) {
  server.once('listening', () => {
    const url = `http://127.0.0.1:${server.address().port}/`
    console.log(`\n工程师手记：${url}\n关掉这个窗口就会停止。`)
    if (!args.includes('--no-open')) open(url)
  })
}

function open(url) {
  const [command, params] = { win32: ['cmd', ['/c', 'start', '', url]], darwin: ['open', [url]] }[process.platform] ?? ['xdg-open', [url]]
  spawn(command, params, { stdio: 'ignore', detached: true }).on('error', () => {}).unref()
}

if (process.argv[1] && fileURLToPath(import.meta.url) === normalize(process.argv[1])) {
  if (!args.includes('--public')) refresh()
  const server = createSiteServer(SITE)
  announce(server)
  listen(server, FIRST_PORT)
}

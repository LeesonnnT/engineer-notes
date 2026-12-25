import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { request } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
// @ts-expect-error 这个脚本刻意用纯 JS 写，没有类型
import { createSiteServer } from '../../scripts/serve.mjs'

const base = mkdtempSync(join(tmpdir(), 'notes-'))
const server = createSiteServer(join(base, 'site'))

function get(path: string, host = '127.0.0.1'): Promise<{ status: number, body: string }> {
  return new Promise((resolve, reject) => {
    request({ port: (server.address() as AddressInfo).port, host: '127.0.0.1', path, headers: { host } }, (response) => {
      let body = ''
      response.on('data', chunk => (body += chunk)).on('end', () => resolve({ status: response.statusCode!, body }))
    }).on('error', reject).end()
  })
}

beforeAll(async () => {
  mkdirSync(join(base, 'site/notes/binary'), { recursive: true })
  writeFileSync(join(base, 'secret.txt'), 'secret')
  writeFileSync(join(base, 'site/index.html'), 'home')
  writeFileSync(join(base, 'site/404.html'), 'missing')
  writeFileSync(join(base, 'site/notes/binary/index.html'), 'binary')
  await new Promise<void>(done => server.listen(0, '127.0.0.1', done))
})
afterAll(() => {
  server.close()
  rmSync(base, { recursive: true, force: true })
})

describe('本地服务', () => {
  it('打开首页和文章，带不带斜杠、带不带参数都可以', async () => {
    expect((await get('/')).body).toBe('home')
    for (const path of ['/notes/binary', '/notes/binary/', '/notes/binary?a=1']) expect((await get(path)).body).toBe('binary')
  })
  it('找不到时返回 404 页面', async () => {
    expect(await get('/notes/gone')).toEqual({ status: 404, body: 'missing' })
    expect((await get('/%E0%A4%A')).status).toBe(404)
  })
  it('读不到网站文件夹以外的文件', async () => {
    for (const path of ['/../secret.txt', '/..%2fsecret.txt', '/..%5csecret.txt']) expect((await get(path)).body).not.toBe('secret')
  })
  it('不回应别的域名', async () => {
    expect((await get('/', 'evil.example')).status).toBe(403)
  })
})

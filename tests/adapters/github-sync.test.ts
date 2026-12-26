import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createReadingStore } from '../../app/adapters/browser-storage/readings.ts'
import { createGithubReadings } from '../../app/adapters/github-sync/index.ts'
import { createSync } from '../../app/adapters/github-sync/sync.ts'

/** 假的 GitHub：只有一个文件，每写一次换一个版本号。 */
function github() {
  const hub = {
    file: null as { content: string, sha: string } | null,
    writes: 0,
    down: false,
    status: 0,
    async fetch(_: unknown, { method, body, headers }: RequestInit = {}) {
      if (hub.down) throw new TypeError('Failed to fetch')
      expect((headers as Record<string, string>).Authorization).toBe('Bearer t')
      if (hub.status) return new Response('{}', { status: hub.status })
      if (method !== 'PUT') return hub.file ? Response.json(hub.file) : new Response('{}', { status: 404 })
      const { content, sha } = JSON.parse(String(body)) as { content: string, sha?: string }
      if (sha !== hub.file?.sha) return new Response('{}', { status: 409 })
      hub.file = { content: content.replace(/.{60}/g, '$&\n'), sha: `v${++hub.writes}` }
      return Response.json({})
    },
  }
  return hub
}
function device(hub: ReturnType<typeof github>) {
  const memoryOf = () => {
    let saved: string | null = null
    return { read: () => saved, write: (v: string) => { saved = v }, clear: () => { saved = null } }
  }
  const store = createReadingStore({ visits: memoryOf(), later: memoryOf(), wants: memoryOf() })
  const sync = createSync(store)
  const start = async () => {
    sync.start(createGithubReadings({ repo: 'me/reading', token: 't' }, hub.fetch as typeof fetch))
    await sync.run()
  }
  return { ...store, sync, start, waiting: () => store.later.list().map(i => i.slug) }
}

describe('在几台设备之间同步', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  it('手机上加的，电脑上能看到；电脑上划掉，手机上也没了', async () => {
    const hub = github()
    const [phone, laptop] = [device(hub), device(hub)]
    phone.later.add('b-plus-tree', 'explain', '#五慢查询')
    await phone.start()
    await laptop.start()
    expect(laptop.later.list()[0]).toMatchObject({ slug: 'b-plus-tree', hash: '#五慢查询' })

    vi.advanceTimersByTime(10)
    laptop.later.finish('b-plus-tree')
    await vi.advanceTimersByTimeAsync(1600)
    await phone.sync.run()
    expect(phone.waiting()).toEqual([])
  })

  it('记下的待补知识也同步；以前存的文件里没有这一项，也能接着用', async () => {
    const hub = github()
    hub.file = { content: btoa('{"visits":[],"later":[]}'), sha: 'old' }
    const [phone, laptop] = [device(hub), device(hub)]
    phone.wants.add('页分裂', 'explain')
    await phone.start()
    await laptop.start()
    expect(laptop.wants.list()).toMatchObject([{ name: '页分裂', from: 'explain', state: 'want' }])
  })

  it('没有改动就不写，往下读的进度隔半分钟才写一次', async () => {
    const hub = github()
    const phone = device(hub)
    await phone.start()
    phone.later.add('a', null)
    await vi.advanceTimersByTimeAsync(1600)
    expect(hub.writes).toBe(1)
    await phone.sync.run()
    expect(hub.writes).toBe(1)
    for (let i = 0; i < 25; i++) {
      phone.readings.reach('a', { block: i, within: 0 }, i)
      await vi.advanceTimersByTimeAsync(1000)
    }
    expect(hub.writes).toBe(1)
    await vi.advanceTimersByTimeAsync(6000)
    expect(hub.writes).toBe(2)
  })

  it('两台同时改，两边的都留下', async () => {
    const hub = github()
    const [phone, laptop] = [device(hub), device(hub)]
    await Promise.all([phone.start(), laptop.start()])
    phone.later.add('a', null)
    laptop.later.add('b', null)
    await Promise.all([phone.sync.run(), laptop.sync.run()])
    await phone.sync.run()
    expect(phone.waiting().sort()).toEqual(['a', 'b'])
  })

  it('没连上时记录还在，连上后补存；令牌失效会说明', async () => {
    const hub = github()
    const phone = device(hub)
    hub.down = true
    phone.later.add('a', null)
    await phone.start()
    expect([phone.sync.state, phone.waiting()]).toEqual(['offline', ['a']])
    hub.down = false
    await phone.sync.run()
    expect([phone.sync.state, hub.writes]).toEqual(['ok', 1])
    hub.status = 401
    await phone.sync.run()
    expect([phone.sync.state, phone.waiting()]).toEqual(['denied', ['a']])
  })

  it('解锁后、连上之前说正在同步，不说只存在本机', async () => {
    const phone = device(github())
    expect(phone.sync.state).toBe('off')
    const started = phone.start()
    expect(phone.sync.state).toBe('starting')
    await started
    expect(phone.sync.state).toBe('ok')
    phone.sync.stop()
    expect(phone.sync.state).toBe('off')
  })

  it('停下后清掉本机的，不会再取回来，也不影响存好的', async () => {
    const hub = github()
    const phone = device(hub)
    phone.later.add('a', null)
    await phone.start()
    phone.sync.stop()
    phone.clear()
    await phone.sync.run()
    expect([phone.waiting(), hub.writes]).toEqual([[], 1])
    await phone.start()
    expect(phone.waiting()).toEqual(['a'])
  })
})

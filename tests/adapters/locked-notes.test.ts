import { describe, expect, it, vi } from 'vitest'
import { createLockedNotes } from '../../app/adapters/locked-notes/index.ts'
import type { KeyStore } from '../../app/adapters/locked-notes/index.ts'
import { createLibrary } from '../../app/adapters/static-data/index.ts'
import type { FetchJson } from '../../app/adapters/static-data/index.ts'
import { CATALOG, createKey, createSealedBox, packJson } from '../../app/core/sealed-box.ts'
import type { NoteCard } from '../../app/core/types.ts'

const KEY = createKey()
const open = { slug: 'open', isPrivate: false } as NoteCard
const secret = { slug: 'secret', isPrivate: true } as NoteCard

const publicFiles: Record<string, unknown> = {
  [CATALOG]: { domains: [], notes: { open } },
  '/data/search.json': [{ slug: 'open', title: '公开笔记', text: '' }],
  '/data/notes/open.json': { body: '公开正文', fields: {} },
}
const lockedFiles: Record<string, unknown> = {
  [CATALOG]: { domains: [], notes: { open, secret } },
  '/data/search.json': [{ slug: 'open', title: '公开笔记', text: '' }, { slug: 'secret', title: '面试笔记', text: '' }],
  '/data/notes/secret.json': { body: '解锁后的正文', fields: {} },
}

async function setup(saved: string | null = null) {
  const box = await createSealedBox(KEY)
  const files = new Map<string, Uint8Array<ArrayBuffer>>()
  for (const [path, value] of Object.entries(lockedFiles)) files.set(await box.nameOf(path), await box.seal(path, await packJson(value)))
  files.set(await box.nameOf('/media/private/a/图 1.png'), await box.seal('/media/private/a/图 1.png', new Uint8Array([1, 2, 3])))

  const fetchSealed = vi.fn(async (name: string) => {
    const file = files.get(name)
    if (!file) throw new Error('404')
    return file
  })
  const keys = { saved, read: () => keys.saved, write: (k: string) => { keys.saved = k }, clear: () => { keys.saved = null } } satisfies KeyStore & { saved: string | null }
  const library = createLibrary((async (path: string) => {
    if (!(path in publicFiles)) throw new Error('404')
    return publicFiles[path]
  }) as FetchJson, path => `/site${path}`)
  return { locked: createLockedNotes(library, fetchSealed, keys), fetchSealed, keys }
}
const slugs = async (locked: Awaited<ReturnType<typeof setup>>['locked']) => Object.keys((await locked.library.catalog.load()).notes)

describe('需要解锁的笔记', () => {
  it('没解锁时只有公开笔记，也不去取加密的文件', async () => {
    const { locked, fetchSealed } = await setup()
    await locked.restore()
    expect(locked.isOpen).toBe(false)
    expect(await slugs(locked)).toEqual(['open'])
    expect(await locked.library.search.search('面试')).toEqual([])
    await expect(locked.library.content.load(secret)).rejects.toThrow()
    expect(fetchSealed).not.toHaveBeenCalled()
  })

  it('解锁后目录、搜索、正文、图片都有了，公开笔记照常打开', async () => {
    const { locked, keys } = await setup()
    expect(await locked.unlock(KEY.toLowerCase())).toBe('open')
    expect(locked.isOpen).toBe(true)
    expect(keys.saved).toBeTruthy()
    expect(await slugs(locked)).toEqual(['open', 'secret'])
    expect(await locked.library.search.search('面试')).toEqual(['secret'])
    expect((await locked.library.content.load(secret)).body).toBe('解锁后的正文')
    expect((await locked.library.content.load(open)).body).toBe('公开正文')
    expect(locked.library.images.find('a/b.png', false)).toBe('/site/media/a/b.png')
  })

  it('图片用到时才还原，带着正确的类型，地址里有转义也找得到', async () => {
    const { locked, fetchSealed } = await setup(KEY)
    await locked.restore()
    const source = locked.library.images.find('a/%E5%9B%BE%201.png', true)
    const before = fetchSealed.mock.calls.length
    const make = vi.spyOn(URL, 'createObjectURL')
    if (typeof source === 'string') throw new Error('应该用到时才取')
    expect(fetchSealed.mock.calls.length).toBe(before)
    URL.revokeObjectURL(await source.open())
    const blob = make.mock.calls[0]![0] as Blob
    expect([blob.type, blob.size]).toEqual(['image/png', 3])
  })

  it('密钥不对和没连上网站分得清，都不会记住', async () => {
    const { locked, fetchSealed, keys } = await setup()
    expect(await locked.unlock(createKey())).toBe('wrong')
    expect(await locked.unlock('随便写的')).toBe('wrong')
    fetchSealed.mockRejectedValueOnce(new Error('断网'))
    expect(await locked.unlock(KEY)).toBe('failed')
    expect([locked.isOpen, keys.saved]).toEqual([false, null])
  })

  it('记住的密钥会自动解锁，解锁完成前先等着，不会先给出公开的那份', async () => {
    const { locked } = await setup(KEY)
    void locked.restore()
    expect(await slugs(locked)).toEqual(['open', 'secret'])
  })

  it('换过密钥就忘掉旧的，只是没连上就留着', async () => {
    const old = await setup(createKey())
    expect(await old.locked.restore()).toBe('wrong')
    expect(old.keys.saved).toBeNull()

    const offline = await setup(KEY)
    offline.fetchSealed.mockRejectedValueOnce(new Error('断网'))
    expect(await offline.locked.restore()).toBe('failed')
    expect(offline.keys.saved).toBe(KEY)
    expect(await slugs(offline.locked)).toEqual(['open'])
  })

  it('重新锁上就回到只有公开笔记', async () => {
    const { locked, keys } = await setup(KEY)
    await locked.restore()
    locked.forget()
    expect([locked.isOpen, keys.saved]).toEqual([false, null])
    expect(await slugs(locked)).toEqual(['open'])
  })
})

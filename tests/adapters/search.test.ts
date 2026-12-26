import { describe, expect, it, vi } from 'vitest'
import { createCatalog, createSearch } from '../../app/adapters/static-data/index.ts'
import type { FetchJson } from '../../app/adapters/static-data/index.ts'
import type { SearchDocument, SearchPort } from '../../app/core/ports.ts'

const documents: SearchDocument[] = [
  { slug: 'binary', title: '二进制以及计算机运算', text: '只有开和关两种状态 Uint8Array' },
  { slug: 'float', title: '0.1 + 0.2 为什么不等于 0.3', text: '小数在二进制里除不尽' },
  { slug: 'stash', title: '临时收起没写完的改动', text: 'git stash 分支' },
]
const serve = (data: unknown) => vi.fn(async () => data) as unknown as FetchJson & ReturnType<typeof vi.fn>

/** 换搜索引擎时，新的实现也要通过这一组。 */
function searchContract(create: (docs: SearchDocument[]) => SearchPort) {
  it('标题命中排在正文命中前面', async () => {
    expect(await create(documents).search('二进制')).toEqual(['binary', 'float'])
  })
  it('英文不分大小写，输入一半也能找到', async () => {
    expect(await create(documents).search('STA')).toEqual(['stash'])
    expect(await create(documents).search('uint8')).toEqual(['binary'])
  })
  it('多个词要同时出现', async () => {
    expect(await create(documents).search('二进制 小数')).toEqual(['float'])
  })
  it('只输入一个汉字也能找到', async () => {
    expect(await create(documents).search('改')).toEqual(['stash'])
    expect(await create(documents).search('动')).toEqual(['stash'])
  })
  it('空白和没有结果时返回空', async () => {
    expect(await create(documents).search('  ')).toEqual([])
    expect(await create(documents).search('量子')).toEqual([])
  })
}

describe('搜索', () => {
  searchContract(docs => createSearch(serve(docs)))

  it('索引只下载一次，失败后可以重试', async () => {
    const fetchJson = serve(documents)
    fetchJson.mockRejectedValueOnce(new Error('断网'))
    const search = createSearch(fetchJson)
    await expect(search.search('git')).rejects.toThrow('断网')
    await search.search('git')
    await search.search('二进制')
    expect(fetchJson).toHaveBeenCalledTimes(2)
  })

  it('提前准备过，搜索时不再下载；准备失败不报错，搜索时重来', async () => {
    const fetchJson = serve(documents)
    const search = createSearch(fetchJson)
    search.prepare()
    search.prepare()
    expect(await search.search('git')).toEqual(['stash'])
    expect(fetchJson).toHaveBeenCalledTimes(1)

    const broken = serve(documents)
    broken.mockRejectedValueOnce(new Error('断网'))
    const later = createSearch(broken)
    later.prepare()
    await new Promise(done => setTimeout(done))
    expect(await later.search('git')).toEqual(['stash'])
  })
})

describe('知识索引', () => {
  it('只读一次，关掉缓存时每次都读', async () => {
    const cached = serve({}), fresh = serve({})
    const a = createCatalog(cached), b = createCatalog(fresh, { cache: false })
    await a.load(); await a.load(); await b.load(); await b.load()
    expect(cached).toHaveBeenCalledTimes(1)
    expect(fresh).toHaveBeenCalledTimes(2)
  })
})

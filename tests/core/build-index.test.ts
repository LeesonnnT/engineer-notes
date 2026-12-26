import { describe, expect, it } from 'vitest'
import { domains as realDomains } from '../../knowledge.config.ts'
import { buildIndex } from '../../app/core/build-index.ts'
import type { DomainConfig, RawNote } from '../../app/core/types.ts'

const domains: DomainConfig[] = [
  { id: 'base', name: '基础', place: 'layer', order: 1, color: '#000000', topics: [{ id: 'cpu', name: '组成' }] },
  { id: 'web', name: '前端', place: 'layer', order: 2, color: '#000000', topics: [{ id: 'js', name: 'JS' }] },
]
const note = (path: string, extra: Partial<RawNote> = {}): RawNote => ({ path, isPrivate: false, title: path, ...extra })
const messages = (notes: RawNote[]) => buildIndex(domains, notes).issues.map(i => i.message)

describe('buildIndex', () => {
  it('真实的领域清单没有问题', () => {
    expect(buildIndex(realDomains, []).issues).toEqual([])
  })

  it('一篇只存一处，但会出现在关联的目录里', () => {
    const { index, issues } = buildIndex(domains, [note('base/cpu/float', { also: ['web/js'] })])
    expect(issues).toEqual([])
    expect(Object.keys(index.notes)).toEqual(['float'])
    expect(index.domains.map(d => d.topics[0]!.notes)).toEqual([['float'], ['float']])
  })

  it('网址名来自文件名，搬到别的目录不变；写了 slug 就用 slug', () => {
    const slugs = (path: string, slug?: string) => Object.keys(buildIndex(domains, [note(path, { slug })]).index.notes)
    expect(slugs('base/cpu/binary')).toEqual(slugs('web/js/binary'))
    expect(slugs('base/cpu/renamed', 'binary')).toEqual(['binary'])
  })

  it('关联是双向的', () => {
    const { index } = buildIndex(domains, [note('base/cpu/a', { related: ['b'] }), note('web/js/b')])
    expect(index.notes.b!.related).toEqual(['a'])
  })

  it('按 order、日期排列', () => {
    const { index } = buildIndex(domains, [
      note('base/cpu/late', { date: '2026-02-01' }), note('base/cpu/early', { date: '2026-01-01' }), note('base/cpu/first', { order: 1 }),
    ])
    expect(index.domains[0]!.topics[0]!.notes).toEqual(['first', 'early', 'late'])
  })

  it('报出放错位置、目录不存在、网址重复和失效关联', () => {
    expect(messages([note('base/a')])[0]).toContain('三级路径')
    expect(messages([note('base/gpu/a')])[0]).toContain('没有目录 base/gpu')
    expect(messages([note('base/cpu/a'), note('web/js/a')])[0]).toContain('重复')
    expect(messages([note('base/cpu/二进制')])[0]).toContain('网址名')
    expect(messages([note('base/cpu/a', { related: ['gone'] })])[0]).toContain('gone 不存在')
    expect(messages([note('base/cpu/a', { also: ['web/css'] })])[0]).toContain('web/css 不存在')
    expect(messages([note('base/cpu/a', { source: 'https://x.com/zh/p/' }), note('web/js/b', { source: 'https://x.com/p' })])[0]).toContain('原文地址和 base/cpu/a 重复')
  })

  it('「先要懂」按网址名、短名、标题找到笔记，找不到的算还没写', () => {
    const { index, issues } = buildIndex(domains, [
      note('web/js/explain', { needs: ['b+树：叶子里放什么', 'cache：少读几次', '优化器说明：查法是它选的', 'base/cpu/按页读写：树有多矮'] }),
      note('base/cpu/tree', { title: '为什么选它', aka: ['B+ 树'] }), note('base/cpu/cache', { title: '缓存' }), note('base/cpu/opt', { title: '优化器说明' }),
    ])
    expect(issues).toEqual([])
    expect(index.notes.explain!.needs).toEqual([
      { name: 'b+树', why: '叶子里放什么', note: 'tree', place: null },
      { name: '缓存', why: '少读几次', note: 'cache', place: null },
      { name: '优化器说明', why: '查法是它选的', note: 'opt', place: null },
      { name: '按页读写', why: '树有多矮', note: null, place: { domain: 'base', topic: 'cpu' } },
    ])
  })

  it('报出「先要懂」里的问题', () => {
    const needs = (lines: string[], ...others: RawNote[]) => messages([note('base/cpu/a', { needs: lines }), ...others])[0]
    expect(needs(['只有名字'])).toContain('名字：为什么需要它')
    expect(needs(['web/css/盒模型：x'])).toContain('目录 web/css 不存在')
    expect(needs(['b-tree：x'])).toContain('b-tree 不存在')
    expect(needs(['a：x'])).toContain('这篇自己')
    expect(needs(['b：x', '树：y'], note('web/js/b', { title: '树' }))).toContain('写了两次')
    expect(needs(['树：x'], note('web/js/b', { title: '树' }), note('web/js/c', { title: '树' }))).toContain('有 2 篇都叫「树」')
    expect(messages([note('base/cpu/a', { aka: ['树'] }), note('web/js/b', { aka: ['树'] })])[0]).toContain('已经被 base/cpu/a 用了')
  })

  it('「先要懂」绕圈时说清楚是哪几篇，只报一次', () => {
    const found = messages([note('base/cpu/a', { title: '甲', needs: ['b：x'] }), note('web/js/b', { title: '乙', needs: ['甲：y'] }), note('web/js/c', { needs: ['a：z'] })])
    expect(found).toEqual(['「先要懂」绕了一圈：甲 → 乙 → 甲。去掉其中不是必需的一条'])
  })

  it('公开笔记写需要解锁的知识时用短名，不能写它的网址名', () => {
    const secret = note('web/js/secret', { isPrivate: true, aka: ['暗号'] })
    expect(messages([note('base/cpu/a', { needs: ['secret：x'] }), secret])[0]).toContain('改写成它的短名')
    expect(buildIndex(domains, [note('base/cpu/a', { needs: ['暗号：x'] }), secret]).index.notes.a!.needs[0]!.note).toBe('secret')
    expect(buildIndex(domains, [note('base/cpu/a', { needs: ['暗号：x'] })]).index.notes.a!.needs[0]!.note).toBeNull()
  })

  it('公开笔记不能关联需要解锁的笔记，反过来可以', () => {
    const secret = note('web/js/secret', { isPrivate: true })
    expect(messages([note('base/cpu/a', { related: ['secret'] }), secret])[0]).toContain('需要解锁')
    expect(messages([note('base/cpu/a'), { ...secret, related: ['a'] }])).toEqual([])
  })
})

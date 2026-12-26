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
  })

  it('公开笔记不能关联需要解锁的笔记，反过来可以', () => {
    const secret = note('web/js/secret', { isPrivate: true })
    expect(messages([note('base/cpu/a', { related: ['secret'] }), secret])[0]).toContain('需要解锁')
    expect(messages([note('base/cpu/a'), { ...secret, related: ['a'] }])).toEqual([])
  })
})

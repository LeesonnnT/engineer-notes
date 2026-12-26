import { describe, expect, it } from 'vitest'
import { domains } from '../../knowledge.config.ts'
import { buildIndex } from '../../app/core/build-index.ts'
import { articleKey, basisOf, groupsAround, knowledgeGaps, mentionsOf, neighbours, notesIn, pathTo, relatedNotes, resolveNoteLink, seriesNotes, stackLayers, topicNames, topicOutline, visibleItems } from '../../app/core/queries.ts'
import type { Want } from '../../app/core/ports.ts'
import { termFrom } from '../../app/core/needs.ts'
import { tokenize } from '../../app/core/tokenize.ts'
import { checkFrontmatter } from '../../app/core/note-schema.ts'

const { index } = buildIndex(domains, [
  { path: 'foundations/computer-organization/binary', isPrivate: false, title: '二进制', series: { name: '数', order: 1 } },
  { path: 'foundations/computer-organization/float', isPrivate: false, title: '浮点数', series: { name: '数', order: 2 } },
  { path: 'frontend/javascript/number', isPrivate: false, title: 'Number' },
])

describe('查询', () => {
  it('同一个 order 的领域并排在同一层，贯穿和独立的不算层', () => {
    const layers = stackLayers(index.domains).map(l => l.map(d => d.id))
    expect(layers).toEqual([['foundations'], ['algorithms'], ['design'], ['frontend', 'backend'], ['ai'], ['projects', 'career']])
  })

  it('系列按顺序排', () => {
    expect(seriesNotes(index, index.notes.float!).map(n => n.slug)).toEqual(['binary', 'float'])
    expect(seriesNotes(index, index.notes.number!)).toEqual([])
  })

  it('目录按分组缩进，分组和同级笔记同名时合成一行', () => {
    const at = (file: string, order: number, group: string[] = [], extra = {}) =>
      ({ path: `backend/databases/${file}`, isPrivate: false, title: file, order, group, ...extra })
    const { index: grouped, issues } = buildIndex(domains, [
      at('basics', 1), at('lock', 2, ['MySQL', '进阶']), at('index', 3, ['MySQL', '进阶']), at('mysql', 4, [], { title: 'MySQL' }),
      { ...at('elsewhere', 5, ['别处的分组']), path: 'frontend/javascript/elsewhere', also: ['backend/databases'] },
    ])
    expect(issues).toEqual([])
    const items = topicOutline(grouped, { domain: 'backend', topic: 'databases' })
    expect(items.map(i => [i.depth, i.name, i.note?.slug])).toEqual([
      [0, 'basics', 'basics'], [0, 'MySQL', 'mysql'], [1, '进阶', undefined], [2, 'lock', 'lock'], [2, 'index', 'index'], [0, 'elsewhere', 'elsewhere'],
    ])

    const shown = (opened: string[]) => visibleItems(items, new Set(opened)).map(i => i.name)
    const [mysql, advanced] = groupsAround(items, 'index').reverse()
    expect(items.map(i => i.count)).toEqual([0, 2, 2, 0, 0, 0])
    expect(shown([])).toEqual(['basics', 'MySQL', 'elsewhere'])
    expect(shown([advanced!])).toEqual(['basics', 'MySQL', 'elsewhere'])
    expect(shown([mysql!])).toEqual(['basics', 'MySQL', '进阶', 'elsewhere'])
    expect(shown([mysql!, advanced!])).toHaveLength(6)
    expect(groupsAround(items, 'mysql')).toEqual([mysql])
    expect(groupsAround(items, 'basics')).toEqual([])

    const path = pathTo(grouped, grouped.notes.lock!)
    expect(path.map(f => [f.name, f.note?.slug, notesIn(f)])).toEqual([['后端', undefined, 5], ['数据库', undefined, 5], ['MySQL', 'mysql', 3], ['进阶', undefined, 2]])
    expect(path[0]!.children).toEqual([path[1]])
    expect(pathTo(grouped, grouped.notes.mysql!).map(f => f.name)).toEqual(['后端', '数据库'])
  })

  it('相对路径链接能找到目标，外部链接和页内链接不处理', () => {
    const from = index.notes.binary!
    expect(resolveNoteLink(index, from, './float.md')).toEqual({ note: index.notes.float, hash: '' })
    expect(resolveNoteLink(index, from, '../../frontend/javascript/number.md#nan')).toEqual({ note: index.notes.number, hash: '#nan' })
    expect(resolveNoteLink(index, from, 'https://example.com/float.md')).toBeNull()
    for (const site of ['http://127.0.0.1:4310', 'http://localhost:3000', 'https://leesonnnt.github.io/engineer-notes']) {
      expect(resolveNoteLink(index, from, `${site}/notes/float/#a`)).toEqual({ note: index.notes.float, hash: '#a' })
      expect(resolveNoteLink(index, from, `${site}/notes/missing`)).toBeNull()
    }
    expect(resolveNoteLink(index, from, 'https://example.com/notes/float')).toBeNull()
    expect(resolveNoteLink(index, from, '#top')).toBeNull()
  })

  it('指向原文的链接打开自己的笔记，网址写法不同也认得', () => {
    const { index: linked } = buildIndex(domains, [
      { path: 'foundations/computer-organization/heap', isPrivate: false, title: '堆', source: 'https://example.com/zh/algo/heap/' },
      { path: 'foundations/computer-organization/sort', isPrivate: false, title: '排序' },
    ])
    const { heap, sort } = linked.notes
    for (const href of ['https://example.com/zh/algo/heap/', 'https://www.example.com/algo/heap', 'http://example.com/algo/heap/?from=sort']) {
      expect(resolveNoteLink(linked, sort!, href)).toEqual({ note: heap, hash: '' })
    }
    expect(resolveNoteLink(linked, sort!, 'https://example.com/algo/heap/#用法')).toEqual({ note: heap, hash: '#用法' })
    expect(resolveNoteLink(linked, sort!, 'https://example.com/algo/heap-sort/')).toBeNull()
    expect(resolveNoteLink(linked, sort!, 'https://other.com/algo/heap/')).toBeNull()
    // 在这一篇里指向自己的原文：有小节就页内跳，没有就去看原文。
    expect(resolveNoteLink(linked, heap!, 'https://example.com/algo/heap/#用法')).toEqual({ note: null, hash: '#用法' })
    expect(resolveNoteLink(linked, heap!, 'https://example.com/algo/heap/')).toBeNull()
    expect(articleKey('https://example.com/zhongwen/a')).toBe('example.com/zhongwen/a')
  })

  it('给出目录的中文名', () => {
    expect(topicNames(index, { domain: 'frontend', topic: 'javascript' })).toEqual(['前端', 'JS'])
  })
})

describe('知识之间的关系', () => {
  const at = (file: string, extra = {}) => ({ path: `backend/databases/${file}`, isPrivate: false, title: file, ...extra })
  const { index: linked, issues } = buildIndex(domains, [
    at('tree', { needs: ['foundations/operating-systems/按页读写：树有多矮'] }),
    at('lookup', { needs: ['tree：叶子里放什么'], links: ['./tree.md', './lookup.md#x'] }),
    at('explain', { needs: ['lookup：看懂回表', '统计信息：估得准不准'], related: ['lookup', 'rules'] }),
    at('rules', { links: ['./tree.md#a', 'https://x.com/p?from=1', '../../gone/x/y.md'] }),
    at('copied', { source: 'https://www.x.com/zh/p/' }),
  ])
  const slugs = (notes: { slug: string }[]) => notes.map(n => n.slug)

  it('写一次「先要懂」，另一头自动知道自己是谁的基础', () => {
    expect(issues).toEqual([])
    expect(basisOf(linked, 'tree').map(b => [b.note.slug, b.why])).toEqual([['lookup', '叶子里放什么']])
  })

  it('正文里的链接也算提到，原文地址一样；已经列出来的不重复', () => {
    expect(slugs(mentionsOf(linked, linked.notes.tree!))).toEqual(['rules'])
    expect(slugs(mentionsOf(linked, linked.notes.copied!))).toEqual(['rules'])
    expect(linked.notes.lookup!.mentions).toEqual(['tree'])
    expect(slugs(relatedNotes(linked, linked.notes.explain!))).toEqual(['rules'])
  })

  it('上一篇和下一篇跟着目录的顺序，两头是空的', () => {
    const { index: ordered } = buildIndex(domains, [at('c', { order: 3 }), at('a', { order: 1, group: ['组'] }), at('b', { order: 2 }), at('d', { order: 4, group: ['组'] })])
    const near = (slug: string) => { const { previous, next } = neighbours(ordered, ordered.notes[slug]!); return [previous?.slug, next?.slug] }
    expect(['a', 'd', 'b', 'c'].map(near)).toEqual([[undefined, 'd'], ['a', 'b'], ['d', 'c'], ['b', undefined]])
  })

  it('缺口按后面有多少篇靠它来排，间接的也算', () => {
    expect(knowledgeGaps(linked).map(g => [g.name, g.reach, g.place?.topic])).toEqual([['按页读写', 3, 'operating-systems'], ['统计信息', 1, undefined]])
  })

  it('自己记下的和算出来的合在一起，写好了同名的笔记就没了', () => {
    const want = (name: string, from: string | null, state: Want['state'] = 'want', added = 1): Want => ({ name, from, hash: '#x', added, at: 1, state })
    const gaps = knowledgeGaps(linked, [want('页分裂', 'tree'), want('回表', 'missing', 'want', 2), want('记错的', 'tree', 'gone'), want('统计 信息', null, 'known'), want('以前算出来的', null), want(linked.notes.tree!.title, 'lookup')])
    expect(gaps.map(g => [g.name, g.known, g.seen && (g.seen.note?.slug ?? null)])).toEqual([['按页读写', false, null], ['统计信息', true, null], ['回表', false, null], ['页分裂', false, 'tree']])
    expect(gaps[2]!.seen).toMatchObject({ note: null, hash: '#x' })
  })

  it('选中的文字去掉两头的标点，跨行的和太长的不算一个词', () => {
    expect(['「B+ 树」，', ' redo  log ', 'C#', '函数()', '。'].map(termFrom)).toEqual(['B+ 树', 'redo log', 'C#', '函数()', null])
    expect(['第一行\n第二行', '长'.repeat(41), '100'].map(termFrom)).toEqual([null, null, null])
  })
})

describe('分词', () => {
  it('中文按相邻两字切，英文按单词切', () => {
    expect(tokenize('二进制 Binary')).toEqual(['二进', '进制', '制', 'binary'])
    expect(tokenize('用 Node.js 写')).toEqual(['用', 'node.js', '写'])
    expect(tokenize('0.1 + 0.2')).toEqual(['0.1', '+', '0.2'])
  })
})

describe('开头字段', () => {
  it('普通文章只要标题，项目复盘要写全三项', () => {
    expect(checkFrontmatter({ title: '标题' })).toEqual([])
    expect(checkFrontmatter({ title: '标题', kind: 'project', background: '因为', tradeoff: '取舍' })[0]).toContain('result')
  })
  it('写错字段名、日期格式、类型都会报出来', () => {
    expect(checkFrontmatter({ title: '标题', tag: ['a'] })).toEqual(['不认识的字段 tag，检查是不是写错了'])
    expect(checkFrontmatter({})).toEqual(['缺少 title'])
    expect(checkFrontmatter({ title: '标题', tags: 'git' })).toEqual(['tags 的格式不对'])
    expect(checkFrontmatter({ title: '标题', date: '2026/12/25' })[0]).toContain('日期')
    expect(checkFrontmatter({ title: '标题', kind: 'poem' })[0]).toContain('poem')
  })
})

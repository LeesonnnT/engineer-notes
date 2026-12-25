import { describe, expect, it } from 'vitest'
import { domains } from '../../knowledge.config.ts'
import { buildIndex } from '../../app/core/build-index.ts'
import { groupsAround, resolveNoteLink, seriesNotes, stackLayers, topicNames, topicOutline, visibleItems } from '../../app/core/queries.ts'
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
  })

  it('相对路径链接能找到目标，外部链接和页内链接不处理', () => {
    const from = index.notes.binary!
    expect(resolveNoteLink(index, from, './float.md')?.slug).toBe('float')
    expect(resolveNoteLink(index, from, '../../frontend/javascript/number.md#nan')?.slug).toBe('number')
    expect(resolveNoteLink(index, from, 'https://example.com/float.md')).toBeNull()
    expect(resolveNoteLink(index, from, '#top')).toBeNull()
  })

  it('给出目录的中文名', () => {
    expect(topicNames(index, { domain: 'frontend', topic: 'javascript' })).toEqual(['前端', 'JS'])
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

import { describe, expect, it } from 'vitest'
import { compareCells, groupAndSortRows, sortRowOrder, sortRowsMulti } from '../../app/core/table-sort.ts'

describe('table-sort', () => {
  it('按 P0/P1/P2 优先级自然排序', () => {
    const cells = ['P2 特定', 'P0 核心', 'P1 进阶', 'P1 框架']
    const asc = sortRowOrder(cells, 'asc').map(i => cells[i])
    expect(asc[0]).toBe('P0 核心')
    expect(asc[3]).toBe('P2 特定')
  })

  it('按中文频率语义（极高 → 极低）排序', () => {
    const cells = ['中', '极低', '高', '极高', '中高']
    expect(sortRowOrder(cells, 'asc').map(i => cells[i])).toEqual(['极高', '高', '中高', '中', '极低'])
    expect(sortRowOrder(cells, 'desc').map(i => cells[i])).toEqual(['极低', '中', '中高', '高', '极高'])
  })

  it('按实战查看顺序（多表先扫 → 第 1~4 眼 → 按需）排序', () => {
    const cells = ['第 4 眼', '按需', '第 1 眼', '多表先扫', '第 2 眼', '第 3 眼']
    expect(sortRowOrder(cells, 'asc').map(i => cells[i])).toEqual(['多表先扫', '第 1 眼', '第 2 眼', '第 3 眼', '第 4 眼', '按需'])
  })

  it('数值与百分比按数字大小而不是字典序排序', () => {
    const nums = ['10', '2', '100', '20']
    expect(sortRowOrder(nums, 'asc').map(i => nums[i])).toEqual(['2', '10', '20', '100'])
    expect(compareCells('9%', '10%')).toBeLessThan(0)
  })

  it('相等元素保持原顺序（稳定排序），空单元格无论升降序均沉底', () => {
    const cells = ['P0 核心', '', 'P1 进阶', 'P0 核心']
    expect(sortRowOrder(cells, 'asc')).toEqual([0, 3, 2, 1])
    expect(sortRowOrder(cells, 'desc')).toEqual([2, 0, 3, 1])
  })

  it('支持多列组合排序（先按重要程度，同级内再按查看顺序）', () => {
    const rows = [
      ['key_len', 'P0 核心', '第 3 眼'],
      ['type', 'P0 核心', '第 1 眼'],
      ['partitions', 'P2 特定', '按需'],
      ['rows', 'P0 核心', '第 2 眼'],
      ['ref', 'P1 进阶', '第 4 眼'],
    ]
    const order = sortRowsMulti(rows, [
      { col: 1, dir: 'asc' },
      { col: 2, dir: 'asc' },
    ])
    expect(order.map(i => rows[i]![0])).toEqual(['type', 'rows', 'key_len', 'ref', 'partitions'])
  })

  it('支持按列分组并在组内执行多列排序', () => {
    const rows = [
      ['key_len', 'P0 核心', '高', '第 3 眼'],
      ['type', 'P0 核心', '极高', '第 1 眼'],
      ['partitions', 'P2 特定', '极低', '按需'],
      ['Extra', 'P0 核心', '极高', '第 2 眼'],
      ['ref', 'P1 进阶', '中', '第 4 眼'],
      ['possible_keys', 'P1 进阶', '中高', '第 4 眼'],
    ]
    const groups = groupAndSortRows(rows, 1, 'asc', [
      { col: 3, dir: 'asc' },
      { col: 2, dir: 'asc' },
    ])
    expect(groups.map(g => g.label)).toEqual(['P0 核心', 'P1 进阶', 'P2 特定'])
    expect(groups[0]!.indices.map(i => rows[i]![0])).toEqual(['type', 'Extra', 'key_len'])
    expect(groups[1]!.indices.map(i => rows[i]![0])).toEqual(['possible_keys', 'ref'])
    expect(groups[2]!.indices.map(i => rows[i]![0])).toEqual(['partitions'])
  })
})

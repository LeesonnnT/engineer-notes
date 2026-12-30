export type SortDirection = 'asc' | 'desc'

export interface SortRule {
  col: number
  dir: SortDirection
}

export interface GroupedRows {
  key: string
  label: string
  indices: number[]
}

/** 常见中文等级/频率词的自然语义顺序（越靠前越优先/越高）。 */
const FREQUENCY_RANK: Record<string, number> = {
  极高: 0,
  很高: 1,
  高: 2,
  中高: 3,
  中: 4,
  中低: 5,
  低: 6,
  很低: 7,
  极低: 8,
}

const zhCollator = new Intl.Collator('zh-Hans-CN', { numeric: true, sensitivity: 'base' })

/** 识别「重要程度 / 查看顺序 / 频率」这类带自然阶梯的单元格文本，返回可比较的序数。 */
function semanticRank(text: string): { group: string, rank: number } | null {
  const s = text.trim()
  if (!s) return null

  if (s in FREQUENCY_RANK) return { group: 'freq', rank: FREQUENCY_RANK[s]! }

  // 查看顺序：多表先扫 < 第 1 眼 < 第 2 眼 < ... < 按需
  if (/^(多表先扫|多表时先扫|前置)/.test(s)) return { group: 'step', rank: 0 }
  const stepMatch = s.match(/^第\s*(\d+)\s*[眼步]/)
  if (stepMatch) return { group: 'step', rank: Number(stepMatch[1]) }
  if (/^(按需|按需查看|可选)/.test(s)) return { group: 'step', rank: 999 }

  // 优先级：P0 < P1 < P2 ...
  const priorityMatch = s.match(/^P(\d+)\b/i)
  if (priorityMatch) return { group: 'priority', rank: Number(priorityMatch[1]) }

  return null
}

/** 识别纯数值或百分比（如 10、-3.5、95%），避免出现字符串排序下 "10" < "2"。 */
function numericValue(text: string): number | null {
  const s = text.trim().replaceAll(',', '')
  if (!/^[+-]?\d+(?:\.\d+)?%?$/.test(s)) return null
  return Number.parseFloat(s)
}

/** 比较同一列中的两个单元格文本，升序返回负数表示 a 在前。 */
export function compareCells(a: string, b: string): number {
  const sa = a.trim()
  const sb = b.trim()
  if (sa === sb) return 0
  if (!sa) return 1
  if (!sb) return -1

  const ra = semanticRank(sa)
  const rb = semanticRank(sb)
  if (ra && rb && ra.group === rb.group) {
    if (ra.rank !== rb.rank) return ra.rank - rb.rank
    return zhCollator.compare(sa, sb)
  }

  const na = numericValue(sa)
  const nb = numericValue(sb)
  if (na !== null && nb !== null && na !== nb) return na - nb

  return zhCollator.compare(sa, sb)
}

/** 比较单列（空单元格无论升降序始终沉底）。 */
function compareWithDirection(a: string, b: string, dir: SortDirection): number {
  const sa = a.trim()
  const sb = b.trim()
  if (!sa && !sb) return 0
  if (!sa) return 1
  if (!sb) return -1
  const diff = compareCells(sa, sb)
  return dir === 'asc' ? diff : -diff
}

/** 根据某列的单元格文本做稳定排序，返回排序后的原始行下标顺序（空单元格始终沉底）。 */
export function sortRowOrder(cells: readonly string[], direction: SortDirection): number[] {
  return cells
    .map((text, index) => ({ text, index }))
    .sort((a, b) => compareWithDirection(a.text, b.text, direction) || a.index - b.index)
    .map(item => item.index)
}

/** 多列组合稳定排序：依次按 rules 中各列排序，全部相等时保留原始顺序。 */
export function sortRowsMulti(rows: readonly (readonly string[])[], rules: readonly SortRule[], indices?: readonly number[]): number[] {
  const order = indices ? [...indices] : rows.map((_, i) => i)
  if (!rules.length) return order
  return order.sort((ia, ib) => {
    for (const rule of rules) {
      const diff = compareWithDirection(rows[ia]?.[rule.col] ?? '', rows[ib]?.[rule.col] ?? '', rule.dir)
      if (diff !== 0) return diff
    }
    return ia - ib
  })
}

/**
 * 按指定列分组，并对「分组本身」按 groupDir 自然排序，同时在每个分组内部按 sortRules 做多列排序。
 * 空值统一归入末尾的「（空）」分组。
 */
export function groupAndSortRows(
  rows: readonly (readonly string[])[],
  groupCol: number,
  groupDir: SortDirection,
  sortRules: readonly SortRule[],
): GroupedRows[] {
  const buckets = new Map<string, number[]>()
  rows.forEach((row, index) => {
    const key = (row[groupCol] ?? '').trim()
    const list = buckets.get(key)
    if (list) list.push(index)
    else buckets.set(key, [index])
  })

  const innerRules = sortRules.filter(r => r.col !== groupCol)
  const keys = [...buckets.keys()].sort((a, b) => compareWithDirection(a, b, groupDir))

  return keys.map(key => ({
    key,
    label: key || '（空）',
    indices: sortRowsMulti(rows, innerRules, buckets.get(key)!),
  }))
}

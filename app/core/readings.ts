import type { Later, Visit } from './ports.ts'

/** 要在几台设备之间同步的全部记录。 */
export interface Readings {
  visits: Visit[]
  later: Later[]
}

/** 最多记住这么多篇看过的，和这么多篇划掉的。没看的「稍后再看」不限。 */
const KEEP = 50

/**
 * 把两台设备的记录合成一份。同一篇以后改的为准，所以谁先谁后、合并几次，结果都一样。
 * 划掉的「稍后再看」也留着，不然另一台设备会把它当成没看的又加回来。
 */
export function mergeReadings(a: Readings, b: Readings): Readings {
  const visits = newest(a.visits, b.visits, (late, early) =>
    // 刚打开还没往下读，另一台设备上读到的地方仍然有效。
    late.place ? late : { ...late, place: early.place, progress: early.progress })
  const later = newest(a.later, b.later)
  return {
    visits: visits.slice(0, KEEP),
    later: [...later.filter(i => !i.done), ...later.filter(i => i.done).slice(0, KEEP)],
  }
}

/** 每篇只留一条，最近改的在前。 */
function newest<T extends { slug: string, at: number }>(a: T[], b: T[], combine: (late: T, early: T) => T = late => late): T[] {
  const found = new Map<string, T>()
  for (const item of [...a, ...b]) {
    const other = found.get(item.slug)
    found.set(item.slug, !other ? item : item.at > other.at ? combine(item, other) : combine(other, item))
  }
  return [...found.values()].sort((x, y) => y.at - x.at || x.slug.localeCompare(y.slug))
}

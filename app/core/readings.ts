import { nameKey } from './needs.ts'
import type { Later, Visit, Want } from './ports.ts'

/** 要在几台设备之间同步的全部记录。 */
export interface Readings {
  visits: Visit[]
  later: Later[]
  wants: Want[]
}

/** 最多记住这么多篇看过的，和这么多条划掉、去掉的。还没看、还没懂的，和点过「懂了」的不限。 */
const KEEP = 50

/** 读到底就算读完了，最后剩一点点也算。 */
export const isFinished = ({ progress, finished }: Visit) => finished || progress >= 97

/**
 * 把两台设备的记录合成一份。同一篇以后改的为准，所以谁先谁后、合并几次，结果都一样。
 * 划掉的也留着，不然另一台设备会把它当成没看的又加回来。
 */
export function mergeReadings(a: Readings, b: Readings): Readings {
  const visits = newest(v => v.slug, a.visits, b.visits, (late, early) => ({
    ...late,
    // 刚打开还没往下读，另一台设备上读到的地方仍然有效。
    ...(!late.place && { place: early.place, progress: early.progress }),
    ...(early.finished && { finished: true as const }),
  }))
  const later = newest(i => i.slug, a.later, b.later)
  const wants = newest(w => nameKey(w.name), a.wants, b.wants)
  return {
    visits: visits.slice(0, KEEP),
    later: [...later.filter(i => !i.done), ...later.filter(i => i.done).slice(0, KEEP)],
    wants: [...wants.filter(w => w.state !== 'gone'), ...wants.filter(w => w.state === 'gone').slice(0, KEEP)],
  }
}

/** 同一个只留一条，最近改的在前。 */
function newest<T extends { at: number }>(keyOf: (item: T) => string, a: T[], b: T[], combine: (late: T, early: T) => T = late => late): T[] {
  const found = new Map<string, T>()
  for (const item of [...a, ...b]) {
    const other = found.get(keyOf(item))
    found.set(keyOf(item), !other ? item : item.at > other.at ? combine(item, other) : combine(other, item))
  }
  return [...found.values()].sort((x, y) => y.at - x.at || keyOf(x).localeCompare(keyOf(y)))
}

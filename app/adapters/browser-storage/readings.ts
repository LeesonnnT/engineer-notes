import { shallowRef } from 'vue'
import type { Later, LaterPort, ReadingLogPort, Visit } from '../../core/ports.ts'
import { mergeReadings } from '../../core/readings.ts'
import type { Readings } from '../../core/readings.ts'
import type { Memory } from './index.ts'

/** 改了什么：progress 只是往下读了一点，later 是动了「稍后再看」。 */
export type Change = 'progress' | 'later'

export interface ReadingStore {
  readings: ReadingLogPort
  later: LaterPort
  /** 把别处的记录合进来，返回合好的全部记录。 */
  absorb(other: Readings): Readings
  /** 在这台设备上改动后调用。 */
  onChange(listener: (change: Change) => void): void
  clear(): void
}

/** 每次都重新读，同时开着几个标签页也不会互相覆盖。界面里用到的列表会跟着变。 */
export function createReadingStore(memory: { visits: Memory, later: Memory }, now = Date.now): ReadingStore {
  const version = shallowRef(0)
  let changed: (change: Change) => void = () => {}

  function read<T extends { slug: string, at: number }>(from: Memory): T[] {
    void version.value
    try {
      const saved: unknown = JSON.parse(from.read() ?? '[]')
      return Array.isArray(saved) ? saved.filter(v => typeof v?.slug === 'string' && typeof v.at === 'number') : []
    }
    catch { return [] }
  }
  const visits = () => read<Visit>(memory.visits)
  const marks = () => read<Later>(memory.later)

  function save(all: Readings) {
    memory.visits.write(JSON.stringify(all.visits))
    memory.later.write(JSON.stringify(all.later))
    version.value++
  }
  function absorb(other: Readings) {
    const all = mergeReadings({ visits: visits(), later: marks() }, other)
    save(all)
    return all
  }

  function visit(slug: string, change: Partial<Visit>) {
    const before = visits().find(v => v.slug === slug) ?? { slug, place: null, progress: 0 }
    absorb({ visits: [{ ...before, ...change, at: now() }], later: [] })
    changed('progress')
  }
  function mark(item: Later) {
    absorb({ visits: [], later: [item] })
    changed('later')
  }
  function check(slug: string, done: boolean) {
    const item = marks().find(i => i.slug === slug)
    if (item) mark({ ...item, done, at: now() })
  }

  return {
    readings: {
      list: visits,
      open: slug => visit(slug, {}),
      reach: (slug, place, progress) => visit(slug, { place, progress }),
    },
    later: {
      list: () => marks().filter(i => !i.done).sort((a, b) => b.added - a.added),
      add: (slug, from, hash = '') => mark({ slug, from, hash, added: now(), at: now(), done: false }),
      finish: slug => check(slug, true),
      restore: slug => check(slug, false),
    },
    absorb,
    onChange(listener) { changed = listener },
    clear() {
      memory.visits.clear()
      memory.later.clear()
      version.value++
    },
  }
}

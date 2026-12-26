import { shallowRef } from 'vue'
import { nameKey } from '../../core/needs.ts'
import type { Later, LaterPort, ReadingLogPort, Visit, Want, WantPort } from '../../core/ports.ts'
import { isFinished, mergeReadings } from '../../core/readings.ts'
import type { Readings } from '../../core/readings.ts'
import type { Memory } from './index.ts'

/** 改了什么：progress 只是往下读了一点，mark 是自己动手记了、划掉了什么。 */
export type Change = 'progress' | 'mark'

export interface ReadingStore {
  readings: ReadingLogPort
  later: LaterPort
  wants: WantPort
  /** 把别处的记录合进来，返回合好的全部记录。 */
  absorb(other: Readings): Readings
  /** 在这台设备上改动后调用。 */
  onChange(listener: (change: Change) => void): void
  clear(): void
}

/** 每次都重新读，同时开着几个标签页也不会互相覆盖。界面里用到的列表会跟着变。 */
export function createReadingStore(memory: Record<keyof Readings, Memory>, now = Date.now): ReadingStore {
  const version = shallowRef(0)
  let changed: (change: Change) => void = () => {}

  function read<T extends { at: number }>(from: Memory, id: keyof T): T[] {
    void version.value
    try {
      const saved: unknown = JSON.parse(from.read() ?? '[]')
      return Array.isArray(saved) ? saved.filter(v => typeof v?.[id] === 'string' && typeof v.at === 'number') : []
    }
    catch { return [] }
  }
  const visits = () => read<Visit>(memory.visits, 'slug')
  const laters = () => read<Later>(memory.later, 'slug')
  const wants = () => read<Want>(memory.wants, 'name')

  function save(all: Readings) {
    memory.visits.write(JSON.stringify(all.visits))
    memory.later.write(JSON.stringify(all.later))
    memory.wants.write(JSON.stringify(all.wants))
    version.value++
  }
  function absorb(other: Partial<Readings>) {
    const all = mergeReadings({ visits: visits(), later: laters(), wants: wants() }, { visits: [], later: [], wants: [], ...other })
    save(all)
    return all
  }

  function visit(slug: string, change: Partial<Visit>) {
    const before = visits().find(v => v.slug === slug) ?? { slug, place: null, progress: 0 }
    const next: Visit = { ...before, ...change, at: now() }
    absorb({ visits: [isFinished(next) ? { ...next, finished: true } : next] })
    changed('progress')
  }
  function mark(changes: Partial<Readings>) {
    absorb(changes)
    changed('mark')
  }
  function check(slug: string, done: boolean, visits: Visit[] = []) {
    const item = laters().find(i => i.slug === slug)
    if (item) mark({ visits, later: [{ ...item, done, at: now() }] })
  }
  function want(name: string, change: Partial<Want>) {
    const before = wants().find(w => nameKey(w.name) === nameKey(name)) ?? { name, from: null, hash: '', added: now() }
    mark({ wants: [{ ...before, state: 'want', ...change, at: now() }] })
  }

  return {
    readings: {
      list: visits,
      open: slug => visit(slug, {}),
      reach: (slug, place, progress) => visit(slug, { place, progress }),
    },
    later: {
      list: () => laters().filter(i => !i.done).sort((a, b) => b.added - a.added),
      add: (slug, from, hash = '') => mark({ later: [{ slug, from, hash, added: now(), at: now(), done: false }] }),
      finish: slug => check(slug, true, visits().filter(v => v.slug === slug).map(v => ({ ...v, finished: true }))),
      remove: slug => check(slug, true),
      restore: slug => check(slug, false),
    },
    wants: {
      list: () => wants().filter(w => w.state !== 'gone'),
      add: (name, from, hash = '') => want(name, { name, from, hash, added: now() }),
      remove: name => want(name, { state: 'gone' }),
      finish: name => want(name, { state: 'known' }),
      restore: name => want(name, {}),
    },
    absorb,
    onChange(listener) { changed = listener },
    clear() {
      memory.visits.clear()
      memory.later.clear()
      memory.wants.clear()
      version.value++
    },
  }
}

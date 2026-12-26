import { describe, expect, it } from 'vitest'
import type { Later, Visit } from '../../app/core/ports.ts'
import { mergeReadings } from '../../app/core/readings.ts'

const place = { block: 3, within: 0.5 }
const visit = (slug: string, at: number, more: Partial<Visit> = {}): Visit => ({ slug, at, place, progress: at, ...more })
const later = (slug: string, at: number, done = false): Later => ({ slug, at, added: 1, from: null, hash: '', done })

describe('合并两台设备的记录', () => {
  it('同一篇以后改的为准，谁先谁后结果一样，合几次也一样', () => {
    const phone = { visits: [visit('a', 5), visit('b', 1)], later: [later('x', 1), later('y', 4)] }
    const laptop = { visits: [visit('a', 3), visit('c', 2)], later: [later('x', 3, true)] }
    const all = mergeReadings(phone, laptop)
    expect(all.visits.map(v => [v.slug, v.at])).toEqual([['a', 5], ['c', 2], ['b', 1]])
    // 电脑上划掉了，手机上旧的那条不会把它加回来。
    expect(all.later.filter(i => !i.done).map(i => i.slug)).toEqual(['y'])
    expect(mergeReadings(laptop, phone)).toEqual(all)
    expect(mergeReadings(all, phone)).toEqual(all)
  })

  it('刚打开还没往下读，不会冲掉另一台设备读到的地方', () => {
    const [merged] = mergeReadings({ visits: [visit('a', 9, { place: null, progress: 0 })], later: [] }, { visits: [visit('a', 5)], later: [] }).visits
    expect(merged).toEqual({ slug: 'a', at: 9, place, progress: 5 })
  })

  it('划掉的只留最近 50 篇，没看的全留着', () => {
    const many = Array.from({ length: 120 }, (_, i) => later(`n${i}`, i, i % 2 === 0))
    const { later: kept } = mergeReadings({ visits: [], later: many }, { visits: [], later: [] })
    expect([kept.filter(i => !i.done).length, kept.filter(i => i.done).length]).toEqual([60, 50])
  })
})

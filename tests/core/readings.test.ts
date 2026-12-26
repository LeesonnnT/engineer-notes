import { describe, expect, it } from 'vitest'
import type { Later, Visit, Want } from '../../app/core/ports.ts'
import { isFinished, mergeReadings } from '../../app/core/readings.ts'

const place = { block: 3, within: 0.5 }
const visit = (slug: string, at: number, more: Partial<Visit> = {}): Visit => ({ slug, at, place, progress: at, ...more })
const later = (slug: string, at: number, done = false): Later => ({ slug, at, added: 1, from: null, hash: '', done })

const want = (name: string, at: number, state: Want['state'] = 'want'): Want => ({ name, at, added: 1, from: 'a', hash: '', state })
const none = { visits: [], later: [], wants: [] }

describe('合并两台设备的记录', () => {
  it('同一篇以后改的为准，谁先谁后结果一样，合几次也一样', () => {
    const phone = { visits: [visit('a', 5), visit('b', 1)], later: [later('x', 1), later('y', 4)], wants: [want('B+树', 1)] }
    const laptop = { visits: [visit('a', 3), visit('c', 2)], later: [later('x', 3, true)], wants: [want('b+ 树', 2, 'known')] }
    const all = mergeReadings(phone, laptop)
    expect(all.visits.map(v => [v.slug, v.at])).toEqual([['a', 5], ['c', 2], ['b', 1]])
    // 电脑上划掉了，手机上旧的那条不会把它加回来。
    expect(all.later.filter(i => !i.done).map(i => i.slug)).toEqual(['y'])
    // 名字只差大小写和空格的，是同一条。
    expect(all.wants).toEqual([want('b+ 树', 2, 'known')])
    expect(mergeReadings(laptop, phone)).toEqual(all)
    expect(mergeReadings(all, phone)).toEqual(all)
  })

  it('刚打开还没往下读，不会冲掉另一台设备读到的地方', () => {
    const [merged] = mergeReadings({ ...none, visits: [visit('a', 9, { place: null, progress: 0 })] }, { ...none, visits: [visit('a', 5)] }).visits
    expect(merged).toEqual({ slug: 'a', at: 9, place, progress: 5 })
  })

  it('一台设备上读完过，另一台再打开来查东西，还是读完了', () => {
    const [merged] = mergeReadings({ ...none, visits: [visit('a', 9, { progress: 20 })] }, { ...none, visits: [visit('a', 5, { finished: true })] }).visits
    expect(merged).toMatchObject({ progress: 20 })
    expect(isFinished(merged!)).toBe(true)
  })

  it('去掉的待补只留最近 50 条，没懂的和懂了的全留着', () => {
    const many = Array.from({ length: 180 }, (_, i) => want(`n${i}`, i, (['want', 'known', 'gone'] as const)[i % 3]))
    const { wants } = mergeReadings({ ...none, wants: many }, none)
    expect((['want', 'known', 'gone'] as const).map(s => wants.filter(w => w.state === s).length)).toEqual([60, 60, 50])
  })

  it('划掉的只留最近 50 篇，没看的全留着', () => {
    const many = Array.from({ length: 120 }, (_, i) => later(`n${i}`, i, i % 2 === 0))
    const { later: kept } = mergeReadings({ ...none, later: many }, none)
    expect([kept.filter(i => !i.done).length, kept.filter(i => i.done).length]).toEqual([60, 50])
  })
})

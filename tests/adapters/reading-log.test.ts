import { describe, expect, it } from 'vitest'
import { createReadingStore } from '../../app/adapters/browser-storage/readings.ts'

const memoryOf = (saved: string | null = null) => {
  const memory = { saved, read: () => memory.saved, write: (v: string) => { memory.saved = v }, clear: () => { memory.saved = null } }
  return memory
}
function setup(saved: string | null = null) {
  const memory = { visits: memoryOf(saved), later: memoryOf(saved) }
  let time = 0
  const store = createReadingStore(memory, () => ++time)
  return { memory, store, log: store.readings, later: store.later }
}
const place = { block: 3, within: 0.5 }

describe('看过的记录', () => {
  it('最近看的排前面，同一篇只留一条', () => {
    const { log } = setup()
    for (const slug of ['a', 'b', 'a']) log.open(slug)
    expect(log.list().map(v => v.slug)).toEqual(['a', 'b'])
  })

  it('再次打开时，上次读到的地方还在', () => {
    const { log } = setup()
    log.reach('a', place, 40)
    log.open('b')
    log.open('a')
    expect(log.list()[0]).toMatchObject({ slug: 'a', place, progress: 40 })
  })

  it('只留最近 50 篇', () => {
    const { log } = setup()
    for (let i = 0; i < 60; i++) log.open(`n${i}`)
    expect(log.list()).toHaveLength(50)
    expect(log.list()[0]!.slug).toBe('n59')
  })

  it('存的内容坏了就当作没有，之后还能继续记', () => {
    for (const broken of ['{', '{"a":1}', '[1,null,{"slug":2}]']) {
      const { log, later } = setup(broken)
      expect([...log.list(), ...later.list()]).toEqual([])
      log.open('a')
      expect(log.list()).toHaveLength(1)
    }
  })

  it('清掉后什么都不剩', () => {
    const { store, memory } = setup()
    store.readings.open('a')
    store.later.add('b', null)
    store.clear()
    expect([memory.visits.saved, memory.later.saved]).toEqual([null, null])
  })
})

describe('稍后再看', () => {
  it('后加的在前，看完的不再列出来，放回去还在原来的位置', () => {
    const { later } = setup()
    for (const slug of ['a', 'b', 'c']) later.add(slug, 'from')
    later.finish('b')
    expect(later.list().map(i => i.slug)).toEqual(['c', 'a'])
    later.restore('b')
    expect(later.list().map(i => i.slug)).toEqual(['c', 'b', 'a'])
  })

  it('改动时分得清是进度还是稍后再看，合进别处的记录不算改动', () => {
    const { store, later, log } = setup()
    const changes: string[] = []
    store.onChange(change => changes.push(change))
    log.open('a')
    later.add('b', 'a', '#x')
    store.absorb({ visits: [{ slug: 'c', at: 9, place, progress: 1 }], later: [] })
    expect(changes).toEqual(['progress', 'later'])
    expect(later.list()[0]).toMatchObject({ from: 'a', hash: '#x' })
  })
})

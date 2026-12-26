import { describe, expect, it } from 'vitest'
import { isFinished } from '../../app/core/readings.ts'
import { createReadingStore } from '../../app/adapters/browser-storage/readings.ts'

const memoryOf = (saved: string | null = null) => {
  const memory = { saved, read: () => memory.saved, write: (v: string) => { memory.saved = v }, clear: () => { memory.saved = null } }
  return memory
}
function setup(saved: string | null = null) {
  const memory = { visits: memoryOf(saved), later: memoryOf(saved), wants: memoryOf(saved) }
  let time = 0
  const store = createReadingStore(memory, () => ++time)
  return { memory, store, log: store.readings, later: store.later, wants: store.wants }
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

  it('读完过的，再打开来查东西也还是读完了', () => {
    const { log } = setup()
    log.reach('a', place, 99)
    log.open('a')
    log.reach('a', place, 20)
    expect(isFinished(log.list()[0]!)).toBe(true)
  })

  it('只留最近 50 篇', () => {
    const { log } = setup()
    for (let i = 0; i < 60; i++) log.open(`n${i}`)
    expect(log.list()).toHaveLength(50)
    expect(log.list()[0]!.slug).toBe('n59')
  })

  it('存的内容坏了就当作没有，之后还能继续记', () => {
    for (const broken of ['{', '{"a":1}', '[1,null,{"slug":2}]']) {
      const { log, later, wants } = setup(broken)
      expect([...log.list(), ...later.list(), ...wants.list()]).toEqual([])
      log.open('a')
      expect(log.list()).toHaveLength(1)
    }
  })

  it('清掉后什么都不剩', () => {
    const { store, memory } = setup()
    store.readings.open('a')
    store.later.add('b', null)
    store.wants.add('c', 'a')
    store.clear()
    expect([memory.visits.saved, memory.later.saved, memory.wants.saved]).toEqual([null, null, null])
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

  it('点了看完了就算读完，只是去掉的不算', () => {
    const { later, log } = setup()
    for (const slug of ['a', 'b']) {
      log.reach(slug, place, 60)
      later.add(slug, null)
    }
    later.finish('a')
    later.remove('b')
    expect(later.list()).toEqual([])
    expect(log.list().filter(isFinished).map(v => v.slug)).toEqual(['a'])
  })

  it('改动时分得清是进度还是自己记的，合进别处的记录不算改动', () => {
    const { store, later, log } = setup()
    const changes: string[] = []
    store.onChange(change => changes.push(change))
    log.open('a')
    later.add('b', 'a', '#x')
    store.absorb({ visits: [{ slug: 'c', at: 9, place, progress: 1 }], later: [], wants: [] })
    expect(changes).toEqual(['progress', 'mark'])
    expect(later.list()[0]).toMatchObject({ from: 'a', hash: '#x' })
  })
})

describe('记下的待补知识', () => {
  it('同一个词只有一条，去掉的不再列出来，懂了还能放回去', () => {
    const { wants } = setup()
    wants.add('页分裂', 'a', '#x')
    wants.add('Redo Log', 'a')
    wants.add('redo log', 'b')
    expect(wants.list().map(w => [w.name, w.from])).toEqual([['redo log', 'b'], ['页分裂', 'a']])
    wants.remove('redo log')
    wants.finish('页分裂')
    expect(wants.list()).toMatchObject([{ name: '页分裂', from: 'a', hash: '#x', state: 'known' }])
    wants.restore('页分裂')
    expect(wants.list()).toMatchObject([{ state: 'want', added: 1 }])
  })

  it('算出来的缺口也能点懂了，不会当成自己记的', () => {
    const { wants } = setup()
    wants.finish('统计信息')
    expect(wants.list()).toMatchObject([{ name: '统计信息', from: null, state: 'known' }])
  })
})

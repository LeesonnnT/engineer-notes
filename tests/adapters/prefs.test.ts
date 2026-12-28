import { describe, expect, it } from 'vitest'
import type { Memory } from '../../app/adapters/browser-storage/index.ts'
import { createPrefsStore } from '../../app/adapters/browser-storage/prefs.ts'

function fakeMemory(): Memory {
  let saved: string | null = null
  return {
    read: () => saved,
    write: (value) => { saved = value },
    clear: () => { saved = null },
  }
}

describe('阅读布局偏好存储', () => {
  it('默认返回完整三栏与开启大纲', () => {
    const store = createPrefsStore(fakeMemory())
    expect(store.read()).toEqual({ mode: 'full', outline: true })
  })

  it('保存并合并布局模式与大纲显示偏好', () => {
    const store = createPrefsStore(fakeMemory())
    store.save({ mode: 'focus' })
    expect(store.read()).toEqual({ mode: 'focus', outline: true })

    store.save({ outline: false })
    expect(store.read()).toEqual({ mode: 'focus', outline: false })

    store.save({ mode: 'rail' })
    expect(store.read()).toEqual({ mode: 'rail', outline: false })

    store.save({ mode: 'full', outline: true })
    expect(store.read()).toEqual({ mode: 'full', outline: true })
  })

  it('兼容旧版 topic 模式并迁移到 rail 窄轨，缺省大纲保持开启', () => {
    const mem = fakeMemory()
    mem.write(JSON.stringify({ mode: 'topic', listWidth: 320 }))
    const store = createPrefsStore(mem)
    expect(store.read()).toEqual({ mode: 'rail', outline: true })
  })

  it('存储内容损坏时安全回退默认值', () => {
    const mem = fakeMemory()
    mem.write('{bad json')
    const store = createPrefsStore(mem)
    expect(store.read()).toEqual({ mode: 'full', outline: true })
  })
})

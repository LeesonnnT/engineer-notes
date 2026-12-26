import { describe, expect, it } from 'vitest'
import { openingOf, sectionsOf } from '../../app/adapters/nuxt-content/sections.ts'

describe('从正文里取出小节', () => {
  it('只取最大的两级，标题里的代码和加粗也算文字', () => {
    expect(sectionsOf([
      ['p', {}, '开头'],
      ['h2', { id: 'a' }, '慢查询'],
      ['h3', { id: 'b' }, '配置（', ['code', {}, 'my.ini'], '）'],
      ['h4', { id: 'c' }, '太细了'],
      ['blockquote', {}, ['h2', { id: 'd' }, '引用里的不算']],
    ])).toEqual([{ id: 'a', title: '慢查询', isSub: false }, { id: 'b', title: '配置（my.ini）', isSub: true }])
  })

  it('有的笔记从三级标题开始写，也按两级显示', () => {
    expect(sectionsOf([['h3', { id: 'a' }, '一'], ['h4', { id: 'b' }, '二']]).map(s => s.isSub)).toEqual([false, true])
  })

  it('空标题跳过，没有标题就是空的', () => {
    expect(sectionsOf([['h2', { id: 'a' }], '文字'])).toEqual([])
  })
})

describe('取开头一段做预览', () => {
  it('跳过标题、图片和引出下文的话', () => {
    expect(openingOf([
      ['h2', { id: 'a' }, '一句话总结'],
      ['p', {}, ['img', { src: 'a.png' }]],
      ['p', {}, '读完这篇，可以解决下面这些题目：'],
      ['blockquote', {}, ['p', {}, '二叉搜索树', ['strong', {}, '左小右大'], '，所以查得快。']],
    ])).toBe('二叉搜索树左小右大，所以查得快。')
  })

  it('太长就截断，全是引出下文的话也比没有好', () => {
    expect(openingOf([['p', {}, '长'.repeat(200)]])).toBe(`${'长'.repeat(120)}…`)
    expect(openingOf([['p', {}, '可以解决下面这些题目：']])).toBe('可以解决下面这些题目：')
    expect(openingOf([['pre', {}, 'code']])).toBe('')
  })
})

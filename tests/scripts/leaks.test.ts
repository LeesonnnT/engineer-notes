import { describe, expect, it } from 'vitest'
import { copiedLines, leakedNotes, publicNames } from '../../scripts/lib/leaks.ts'
import type { NoteCard } from '../../app/core/types.ts'

const secret = { path: 'career/interviews/first', slug: 'first', title: '某公司第一轮面试记录' } as NoteCard
const short = { path: 'career/interviews/intro', slug: 'intro', title: '导读' } as NoteCard
const found = (text: string, titles: string[] = []) => leakedNotes(text, [secret, short], new Set(titles)).map(n => n.slug)

describe('泄露检查', () => {
  it('认出需要解锁的笔记的网址、路径和标题', () => {
    expect(found('<a href="/engineer-notes/notes/first">')).toEqual(['first'])
    expect(found('{"path":"career/interviews/intro"}')).toEqual(['intro'])
    expect(found('参考某公司第一轮面试记录')).toEqual(['first'])
  })

  it('常见的短标题、相近的网址、公开笔记也用的标题不误报', () => {
    expect(found('先看导读')).toEqual([])
    expect(found('<a href="/notes/first-steps">')).toEqual([])
    expect(found('某公司第一轮面试记录', ['某公司第一轮面试记录'])).toEqual([])
  })

  it('只有公开笔记写着的标题和分组名才放行，需要解锁的笔记自己的不算', () => {
    const card = (isPrivate: boolean, title: string, group: string[]) => ({ isPrivate, title, group }) as NoteCard
    const names = publicNames([card(false, '添加数据', ['MySQL基础知识']), card(true, '某公司第一轮面试记录', ['某公司面试汇总'])])
    expect([...names]).toEqual(['添加数据', 'MySQL基础知识'])
  })

  it('认出从需要解锁的笔记复制到公开笔记的段落，不管加没加格式', () => {
    const note = (isPrivate: boolean, text: string) => ({ path: 'a/b/c', title: '面试', isPrivate, text })
    const line = '面试官问了很多关于浏览器渲染流程的细节问题，我没答好。'
    expect(copiedLines([note(true, line), note(false, `- **${line.slice(0, 5)}**${line.slice(5)}`)])).toHaveLength(1)
    expect(copiedLines([note(true, line), note(false, '面试官问了别的。')])).toEqual([])
    const code = '```java\npublic static void main(String[] args) {}\n```'
    expect(copiedLines([note(true, code), note(false, code)])).toEqual([])
  })
})

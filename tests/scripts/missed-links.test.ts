import { describe, expect, it } from 'vitest'
import { domains } from '../../knowledge.config.ts'
import { buildIndex } from '../../app/core/build-index.ts'
import { renamed } from '../../scripts/lib/fresh-notes.ts'
import { missedLinks, visibleText } from '../../scripts/lib/missed-links.ts'

const at = (file: string, extra = {}) => ({ path: `backend/databases/${file}`, isPrivate: false, title: file, ...extra })
const { index } = buildIndex(domains, [
  at('tree', { aka: ['B+ 树'], needs: ['按页读写：树有多矮'] }),
  at('explain', { aka: ['EXPLAIN'], needs: ['tree：回表'] }),
  at('slow', { needs: ['explain：看哪里慢'] }),
  at('rules'), at('other'),
])
const find = (texts: Record<string, string>, fresh: string[]) =>
  missedLinks(index, new Map(Object.entries(texts)), new Set(fresh)).map(m => [m.name, ...m.notes.map(n => n.slug)])

describe('漏连提醒', () => {
  it('新笔记的短名在旧笔记里出现过，就提醒', () => {
    expect(find({ rules: '索引是b+树', other: '没提到' }, ['tree'])).toEqual([['B+ 树', 'rules']])
    expect(find({ rules: '数据按页 读写' }, ['tree'])).toEqual([['按页读写', 'rules']])
  })

  it('间接连上的不提醒，两头都是旧的也不提醒', () => {
    expect(find({ slow: 'B+ 树很矮', tree: '用 EXPLAIN 看' }, ['tree', 'slow'])).toEqual([])
    expect(find({ rules: 'B+ 树' }, [])).toEqual([])
    expect(find({ rules: 'B+ 树', other: 'B+ 树' }, ['rules'])).toEqual([['B+ 树', 'rules']])
  })

  it('英文要整个词对上，代码块和链接地址里的不算', () => {
    expect(find({ rules: 'explained' }, ['explain'])).toEqual([])
    expect(visibleText('看 [这篇](./explain.md)\n```sql\nEXPLAIN SELECT 1\n```\n用 `EXPLAIN`')).toBe('看 [这篇]\n\n用 `EXPLAIN`')
  })
})

it('从改动里认出新文件，和改过短名、「先要懂」的文件；只改正文的不算', () => {
  const part = (path: string, body: string, head = '') => `diff --git a/${path} b/${path}\n${head}--- a/${path}\n+++ b/${path}\n@@ -1 +1 @@\n${body}\n`
  expect(renamed([
    part('content/a.md', '+正文', 'new file mode 100644\n'),
    part('content/b.md', '+aka: [B]'),
    part('content/c.md', '+  - 事务：排队'),
    part('content/d.md', '+source: https://x.com'),
  ].join(''))).toEqual(['content/a.md', 'content/b.md', 'content/c.md'])
})

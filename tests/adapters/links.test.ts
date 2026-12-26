import { expect, it } from 'vitest'
import { linksOf } from '../../app/adapters/nuxt-content/links.ts'

it('取出正文里的链接，藏在列表和加粗里的也算', () => {
  expect(linksOf([
    ['p', {}, '看', ['a', { href: './a.md' }, ['strong', {}, '甲']]],
    ['ul', {}, ['li', {}, ['strong', {}, ['a', { href: 'https://x.com' }, '乙']], ['img', { src: 'b.png' }]]],
  ])).toEqual(['./a.md', 'https://x.com'])
})

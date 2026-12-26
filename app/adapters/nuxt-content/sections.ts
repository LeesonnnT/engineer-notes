import type { Section } from '../../core/ports.ts'

/** 正文的一个节点：文字，或者 [标签, 属性, ...下级]。 */
export type Node = string | [string, Record<string, unknown>, ...Node[]]

/** 从正文里取出小节。各篇笔记用的标题级别不一样，只取这篇里最大的两级。 */
export function sectionsOf(nodes: Node[]): Section[] {
  const headings = nodes.flatMap((node) => {
    if (typeof node === 'string' || !/^h[1-6]$/.test(node[0]) || !node[1].id) return []
    return [{ id: String(node[1].id), title: textOf(node).trim(), level: Number(node[0][1]) }]
  }).filter(h => h.title)
  const levels = [...new Set(headings.map(h => h.level))].sort().slice(0, 2)
  return headings.filter(h => levels.includes(h.level)).map(({ id, title, level }) => ({ id, title, isSub: level !== levels[0] }))
}

const OPENING = 120

/** 开头的一小段文字。跳过标题、图片和「如下：」这种引出下文的话，实在没有才用它。 */
export function openingOf(nodes: Node[]): string {
  const texts = nodes
    .filter(node => typeof node !== 'string' && ['p', 'blockquote', 'ul', 'ol'].includes(node[0]))
    .map(node => textOf(node).replace(/\s+/g, ' ').trim())
    .filter(text => text.length > 8)
  const text = texts.find(t => !/[：:]$/.test(t)) ?? texts[0] ?? ''
  return text.length > OPENING ? `${text.slice(0, OPENING)}…` : text
}

function textOf(node: Node): string {
  return typeof node === 'string' ? node : (node.slice(2) as Node[]).map(textOf).join('')
}

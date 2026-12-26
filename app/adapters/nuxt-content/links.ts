import type { Node } from './sections.ts'

/** 正文里的全部链接，照原样取出来。 */
export function linksOf(nodes: Node[]): string[] {
  return nodes.flatMap((node) => {
    if (typeof node === 'string') return []
    const [tag, props, ...inner] = node
    return [...(tag === 'a' && props.href ? [String(props.href)] : []), ...linksOf(inner)]
  })
}

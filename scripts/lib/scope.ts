import { existsSync } from 'node:fs'
import { join } from 'node:path'

export type Scope = 'local' | 'public'

export const ROOT = join(import.meta.dirname, '../..')

/**
 * 没有明确说是 local，就一律当公开版处理。
 * 这样忘了设置时，最坏的结果是少显示内容，而不是泄露私密笔记。
 */
export function currentScope(): Scope {
  return process.env.NOTES_SCOPE === 'local' ? 'local' : 'public'
}

export interface ContentRoot {
  dir: string
  isPrivate: boolean
}

export function contentRoots(scope: Scope): ContentRoot[] {
  const roots = [{ dir: join(ROOT, 'content'), isPrivate: false }]
  const privateDir = join(ROOT, 'content-private')
  if (scope === 'local' && existsSync(privateDir)) roots.push({ dir: privateDir, isPrivate: true })
  return roots
}

/** 私密笔记在内容库里的路径前缀，用来和公开笔记区分。 */
export const PRIVATE_PREFIX = 'private'

/** 两个版本的构建结果分开放，可以同时构建。 */
export function outputDir(scope: Scope): string {
  return join(ROOT, '.data', `output-${scope}`)
}

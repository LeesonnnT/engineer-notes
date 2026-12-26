import { existsSync } from 'node:fs'
import { join } from 'node:path'

/** sealed 只生成加密要用的数据，不生成页面，也不会直接发布。 */
export type Scope = 'local' | 'public' | 'sealed'

export const ROOT = join(import.meta.dirname, '../..')
export const PRIVATE_DIR = join(ROOT, 'content-private')
export const IMAGES = '**/*.{png,jpg,jpeg,gif,webp,avif,svg}'

/**
 * 没有明确说明，就一律当公开版处理。
 * 这样忘了设置时，最坏的结果是少显示内容，而不是泄露需要解锁的笔记。
 */
export function currentScope(): Scope {
  const scope = process.env.NOTES_SCOPE
  return scope === 'local' || scope === 'sealed' ? scope : 'public'
}

export interface ContentRoot {
  dir: string
  isPrivate: boolean
}

export function contentRoots(scope: Scope): ContentRoot[] {
  const roots = [{ dir: join(ROOT, 'content'), isPrivate: false }]
  if (scope !== 'public' && existsSync(PRIVATE_DIR)) roots.push({ dir: PRIVATE_DIR, isPrivate: true })
  return roots
}

/** 需要解锁的笔记在内容库里的路径前缀，用来和公开笔记区分。 */
export const PRIVATE_PREFIX = 'private'

/** 几个版本的构建结果分开放，可以同时构建。 */
export function outputDir(scope: Scope): string {
  return join(ROOT, '.data', `output-${scope}`)
}

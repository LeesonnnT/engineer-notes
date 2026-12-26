import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join, relative } from 'node:path'
import { PRIVATE_DIR, ROOT } from './scope.ts'

/** 还没推送的笔记里，哪些是新写的，或者改过标题、短名、「先要懂」。返回相对项目的路径。 */
export function freshNotes(): Set<string> {
  return new Set([ROOT, PRIVATE_DIR].filter(dir => existsSync(join(dir, '.git'))).flatMap((dir) => {
    const git = (...args: string[]) => {
      try {
        return execFileSync('git', ['-C', dir, '-c', 'core.quotepath=off', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28 })
      }
      catch {
        return ''
      }
    }
    const base = git('rev-parse', '--verify', '@{upstream}').trim() || 'HEAD'
    const added = git('ls-files', '--others', '--exclude-standard', '--', '*.md').split('\n').filter(Boolean)
    return [...added, ...renamed(git('diff', '-U0', base, '--', '*.md'))].map(path => relative(ROOT, join(dir, path)).replaceAll('\\', '/'))
  }))
}

/** 从改动里挑出新文件，和标题、短名、「先要懂」有变化的文件。 */
export function renamed(diff: string): string[] {
  return diff.split(/^diff --git /m).slice(1).flatMap((part) => {
    const path = /^\+\+\+ b\/(.+?)\t?\r?$/m.exec(part)?.[1]
    return path && (/^new file/m.test(part) || /^\+(title:|aka:|needs:| *- [^：\n]+：)/m.test(part)) ? [path] : []
  })
}

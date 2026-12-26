import { existsSync, globSync, readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { parse } from 'yaml'
import { domains } from '../../knowledge.config.ts'
import { buildIndex } from '../../app/core/build-index.ts'
import { checkFrontmatter } from '../../app/core/note-schema.ts'
import type { Issue, KnowledgeIndex, RawNote } from '../../app/core/types.ts'
import type { NoteSource } from './leaks.ts'
import { ROOT, contentRoots } from './scope.ts'
import type { Scope } from './scope.ts'

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/
const CODE = /^[ \t>]*(`{3,})[^`\n]*\n[\s\S]*?^[ \t>]*\1`*[ \t]*$|`[^`\n]*`/gm
const LINK = /!?\[[^\]]*(?<!\\)\]\(\s*<?([^)\s>]+)>?[^)]*\)/g

/** 直接读 Markdown 文件，不经过 Nuxt。检查脚本和预渲染清单都用它。 */
export function readNotes(scope: Scope): { index: KnowledgeIndex, issues: Issue[], sources: NoteSource[] } {
  const raw: RawNote[] = []
  const sources: NoteSource[] = []
  const issues: Issue[] = []

  for (const root of contentRoots(scope)) {
    for (const file of globSync('**/*.md', { cwd: root.dir, exclude: ['README.md', '.git/**'] })) {
      const path = file.replaceAll('\\', '/')
      const full = join(root.dir, file)
      const report = (message: string) => issues.push({ path: relative(ROOT, full).replaceAll('\\', '/'), message })
      const text = readFileSync(full, 'utf8')

      const data = readFrontmatter(text, report)
      if (!data) continue
      const problems = checkFrontmatter(data)
      problems.forEach(report)
      const body = text.replace(FRONTMATTER, '')
      checkLinks(body, full, report)
      if (!problems.length) {
        sources.push({ path: relative(ROOT, full).replaceAll('\\', '/'), title: String(data.title), isPrivate: root.isPrivate, text: body })
        const links = [...body.replace(CODE, '').matchAll(LINK)].filter(([link]) => !link.startsWith('!')).map(([, href]) => href!)
        raw.push({ ...(data as unknown as RawNote), path: path.replace(/\.md$/, ''), isPrivate: root.isPrivate, links })
      }
    }
  }

  const built = buildIndex(domains, raw)
  return { index: built.index, issues: [...issues, ...built.issues], sources }
}

function readFrontmatter(text: string, report: (m: string) => void): Record<string, unknown> | null {
  const block = FRONTMATTER.exec(text)
  if (!block) {
    report('文件开头缺少用 --- 包起来的标题等信息')
    return null
  }
  try {
    return parse(block[1]!) ?? {}
  }
  catch (error) {
    report(`开头字段的格式不对：${(error as Error).message.split('\n')[0]}`)
    return null
  }
}

function checkLinks(body: string, file: string, report: (m: string) => void) {
  for (const [, href] of body.replace(CODE, '').matchAll(LINK)) {
    if (/^https?:\/\/[^/]*(feishu|larksuite)[^/]*\/\w/i.test(href!)) report(`不要引用飞书地址，会过期：${href}`)
    if (/^([a-z]+:|#|\/)/i.test(href!)) continue
    const target = decodeURI(href!.split(/[?#]/)[0]!)
    if (!existsSync(join(dirname(file), target))) report(`链接或图片找不到：${href}`)
  }
}

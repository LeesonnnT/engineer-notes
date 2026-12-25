import { z } from 'zod'

/** 每篇笔记开头都能写的字段。 */
const base = {
  title: z.string().min(1),
  summary: z.string().optional(),
  slug: z.string().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '日期要写成 2026-12-25 这样').optional(),
  order: z.number().optional(),
  group: z.array(z.string().min(1)).optional(),
  tags: z.array(z.string()).optional(),
  also: z.array(z.string()).optional(),
  related: z.array(z.string()).optional(),
  series: z.object({ name: z.string(), order: z.number() }).optional(),
}

/** 内容类型和它特有的字段。加一种类型就加一项，再到 features/reader/kinds.ts 登记样式。 */
export const kindFields = {
  article: {},
  project: {
    background: z.string().min(1),
    tradeoff: z.string().min(1),
    result: z.string().min(1),
  },
} as const satisfies Record<string, Record<string, z.ZodType>>

export type Kind = keyof typeof kindFields

const kinds = Object.keys(kindFields) as [Kind, ...Kind[]]

/** 所有类型的字段合在一起，特有字段都可不写。给内容库建表用。 */
export const noteSchema = z.object({
  ...base,
  kind: z.enum(kinds).optional(),
  ...Object.fromEntries(
    Object.values(kindFields).flatMap(f => Object.keys(f)).map(key => [key, z.string().optional()]),
  ),
})

/** 按笔记自己的类型严格检查，写错字段名也会报出来。 */
export function checkFrontmatter(data: unknown): string[] {
  const kind = (data as { kind?: string } | null)?.kind ?? 'article'
  if (!(kind in kindFields)) return [`没有 ${kind} 这种内容类型，可用的有 ${kinds.join('、')}`]
  const schema = z.strictObject({ ...base, kind: z.enum(kinds).optional(), ...kindFields[kind as Kind] })
  const result = schema.safeParse(data ?? {})
  return result.success ? [] : result.error.issues.map(issue => explain(issue, data as Record<string, unknown>))
}

function explain(issue: z.core.$ZodIssue, data: Record<string, unknown>): string {
  if (issue.code === 'unrecognized_keys') return `不认识的字段 ${issue.keys.join('、')}，检查是不是写错了`
  const name = issue.path.join('.')
  if (issue.path.length === 1 && data[name] === undefined) return `缺少 ${name}`
  return issue.code === 'invalid_type' ? `${name} 的格式不对` : `${name}：${issue.message}`
}

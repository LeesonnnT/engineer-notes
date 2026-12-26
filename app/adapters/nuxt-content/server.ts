import { queryCollection, queryCollectionSearchSections } from '@nuxt/content/server'
import type { ContentEvent } from '@nuxt/content/server'
import { domains } from '../../../knowledge.config.ts'
import { buildIndex } from '../../core/build-index.ts'
import { kindFields } from '../../core/note-schema.ts'
import type { Kind } from '../../core/note-schema.ts'
import type { NoteContent, SearchDocument } from '../../core/ports.ts'
import type { KnowledgeIndex, NoteCard, RawNote } from '../../core/types.ts'
import { linksOf } from './links.ts'
import { openingOf, sectionsOf } from './sections.ts'
import type { Node } from './sections.ts'

const PRIVATE = /^\/private\//

let built: Promise<KnowledgeIndex> | null = null

/** 整理一次要读全部正文，生成网站时每一页都会用到，所以留着重复用。开发时每次重读，改完马上能看到。 */
export function readIndex(event: ContentEvent): Promise<KnowledgeIndex> {
  if (import.meta.dev) return readIndexNow(event)
  built ??= readIndexNow(event)
  built.catch(() => { built = null })
  return built
}

async function readIndexNow(event: ContentEvent): Promise<KnowledgeIndex> {
  const rows = await queryCollection(event, 'notes')
    .select('path', 'title', 'summary', 'kind', 'slug', 'date', 'order', 'group', 'tags', 'also', 'related', 'series', 'source', 'aka', 'needs', 'body')
    .all()
  const raw: RawNote[] = rows.map(({ body, ...row }) => ({
    ...row,
    links: linksOf(nodesOf(body)),
    path: row.path.replace(PRIVATE, '/').slice(1),
    isPrivate: PRIVATE.test(row.path),
  }))
  return buildIndex(domains, raw).index
}

export async function readNoteContent(event: ContentEvent, slug: string): Promise<NoteContent | null> {
  const note = (await readIndex(event)).notes[slug]
  if (!note) return null
  const row = await queryCollection(event, 'notes').path(contentPath(note)).first()
  if (!row) return null

  const values = row as unknown as Record<string, string>
  const names = Object.keys(kindFields[note.kind as Kind] ?? {})
  const nodes = nodesOf(row.body)
  return { body: { type: row.body.type, value: nodes }, sections: sectionsOf(nodes), opening: openingOf(nodes), fields: Object.fromEntries(names.map(n => [n, values[n] ?? ''])) }
}

export async function readSearchDocuments(event: ContentEvent): Promise<SearchDocument[]> {
  const { notes } = await readIndex(event)
  const sections = await queryCollectionSearchSections(event, 'notes', { ignoredTags: ['style'] })
  const texts = new Map<string, string[]>()
  for (const section of sections) {
    const [path = ''] = section.id.split('#')
    texts.set(path, [...(texts.get(path) ?? []), section.title, section.content])
  }
  return Object.values(notes).map(note => ({
    slug: note.slug,
    title: note.title,
    text: [note.summary, ...note.tags, ...(texts.get(contentPath(note)) ?? [])].join(' '),
  }))
}

const nodesOf = (body: unknown) => (body as { value: Node[] }).value

function contentPath(note: NoteCard): string {
  return `${note.isPrivate ? '/private' : ''}/${note.path}`
}

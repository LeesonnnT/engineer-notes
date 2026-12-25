import { queryCollection, queryCollectionSearchSections } from '@nuxt/content/server'
import type { ContentEvent } from '@nuxt/content/server'
import { domains } from '../../../knowledge.config.ts'
import { buildIndex } from '../../core/build-index.ts'
import { kindFields } from '../../core/note-schema.ts'
import type { Kind } from '../../core/note-schema.ts'
import type { NoteContent, SearchDocument } from '../../core/ports.ts'
import type { KnowledgeIndex, NoteCard, RawNote } from '../../core/types.ts'

const PRIVATE = /^\/private\//

export async function readIndex(event: ContentEvent): Promise<KnowledgeIndex> {
  const rows = await queryCollection(event, 'notes')
    .select('path', 'title', 'summary', 'kind', 'slug', 'date', 'order', 'group', 'tags', 'also', 'related', 'series')
    .all()
  const raw: RawNote[] = rows.map(row => ({
    ...row,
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
  const { type, value } = row.body as unknown as { type: string, value: unknown }
  return { body: { type, value }, fields: Object.fromEntries(names.map(n => [n, values[n] ?? ''])) }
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

function contentPath(note: NoteCard): string {
  return `${note.isPrivate ? '/private' : ''}/${note.path}`
}

import MiniSearch from 'minisearch'
import type { CatalogPort, ImagePort, NoteContent, NoteContentPort, SearchDocument, SearchPort } from '../../core/ports.ts'
import { tokenize } from '../../core/tokenize.ts'
import type { KnowledgeIndex } from '../../core/types.ts'

export type FetchJson = <T>(path: string) => Promise<T>

/** 读笔记要用到的全部能力，来自同一批文件。 */
export interface NoteLibrary {
  catalog: CatalogPort
  content: NoteContentPort
  search: SearchPort
  images: ImagePort
}

export function createLibrary(fetchJson: FetchJson, findImage: (path: string) => ReturnType<ImagePort['find']>, options?: { cache?: boolean }): NoteLibrary {
  return {
    catalog: createCatalog(fetchJson, options),
    content: createNoteContent(fetchJson, options),
    search: createSearch(fetchJson),
    images: { find: (path, isPrivate) => findImage(`/media/${isPrivate ? 'private/' : ''}${path}`) },
  }
}

/** 知识索引在一次访问里不会变，读一次就够。开发时要看到新内容，所以可以关掉缓存。 */
export function createCatalog(fetchJson: FetchJson, { cache = true } = {}): CatalogPort {
  let loading: Promise<KnowledgeIndex> | null = null
  return {
    load() {
      if (loading && cache) return loading
      loading = fetchJson<KnowledgeIndex>('/data/catalog.json')
      loading.catch(() => { loading = null })
      return loading
    },
  }
}

export function createNoteContent(fetchJson: FetchJson, { cache = true } = {}): NoteContentPort {
  const loaded = new Map<string, Promise<NoteContent>>()
  return {
    load(note) {
      if (cache && loaded.has(note.slug)) return loaded.get(note.slug)!
      const pending = fetchJson<NoteContent>(`/data/notes/${note.slug}.json`)
      if (cache) {
        loaded.set(note.slug, pending)
        pending.catch(() => loaded.delete(note.slug))
      }
      return pending
    },
  }
}

/** 第一次搜索时才下载索引，之后都在浏览器里算，断网也能用。 */
export function createSearch(fetchJson: FetchJson): SearchPort {
  let loading: Promise<MiniSearch<SearchDocument>> | null = null

  async function open() {
    const documents = await fetchJson<SearchDocument[]>('/data/search.json')
    const engine = new MiniSearch<SearchDocument>({ idField: 'slug', fields: ['title', 'text'], tokenize })
    // 分批建索引，笔记多了也不会卡住打字。
    await engine.addAllAsync(documents, { chunkSize: 5 })
    return engine
  }

  function ready() {
    loading ??= open()
    loading.catch(() => { loading = null })
    return loading
  }

  return {
    // 没准备好也没关系，真正搜索时会再试一次。
    prepare: () => void ready().catch(() => {}),
    async search(query) {
      if (!tokenize(query).length) return []
      const engine = await ready()
      return engine
        .search(query, { combineWith: 'AND', prefix: true, boost: { title: 4 } })
        .map(hit => String(hit.id))
    },
  }
}

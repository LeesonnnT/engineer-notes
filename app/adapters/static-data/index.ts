import MiniSearch from 'minisearch'
import type { CatalogPort, NoteContent, NoteContentPort, SearchDocument, SearchPort } from '../../core/ports.ts'
import { tokenize } from '../../core/tokenize.ts'
import type { KnowledgeIndex } from '../../core/types.ts'

export type FetchJson = <T>(path: string) => Promise<T>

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

export function createNoteContent(fetchJson: FetchJson): NoteContentPort {
  return { load: note => fetchJson<NoteContent>(`/data/notes/${note.slug}.json`) }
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

  return {
    async search(query) {
      if (!tokenize(query).length) return []
      loading ??= open()
      loading.catch(() => { loading = null })
      const engine = await loading
      return engine
        .search(query, { combineWith: 'AND', prefix: true, boost: { title: 4 } })
        .map(hit => String(hit.id))
    },
  }
}

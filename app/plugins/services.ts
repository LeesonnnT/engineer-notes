import { defineNuxtPlugin, useRuntimeConfig } from '#imports'
import { mermaidDiagrams } from '~/adapters/mermaid'
import NoteBody from '~/adapters/nuxt-content/NoteBody.vue'
import { createCatalog, createNoteContent, createSearch } from '~/adapters/static-data'
import type { FetchJson } from '~/adapters/static-data'
import { servicesKey } from '~/services'

export default defineNuxtPlugin((nuxtApp) => {
  const { baseURL } = useRuntimeConfig().app
  const fetchJson = ((path: string) => $fetch(path)) as FetchJson

  nuxtApp.vueApp.provide(servicesKey, {
    // 服务端每次请求都会新建一份，可以放心缓存；开发时浏览器不缓存，改完笔记马上能看到。
    catalog: createCatalog(fetchJson, { cache: import.meta.server || !import.meta.dev }),
    content: createNoteContent(fetchJson),
    search: createSearch(fetchJson),
    diagrams: mermaidDiagrams,
    NoteBody,
    mediaUrl: (path, isPrivate) => `${baseURL}media/${isPrivate ? 'private/' : ''}${path}`,
  })
})

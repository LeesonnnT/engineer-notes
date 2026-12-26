import { defineNuxtPlugin, refreshNuxtData, useRuntimeConfig } from '#imports'
import { createLockedNotes } from '~/adapters/locked-notes'
import type { KeyStore } from '~/adapters/locked-notes'
import { mermaidDiagrams } from '~/adapters/mermaid'
import NoteBody from '~/adapters/nuxt-content/NoteBody.vue'
import { createLibrary } from '~/adapters/static-data'
import type { FetchJson } from '~/adapters/static-data'
import type { LockPort } from '~/core/ports'
import { servicesKey } from '~/services'

export default defineNuxtPlugin((nuxtApp) => {
  const { app: { baseURL }, public: { hasLocked } } = useRuntimeConfig()
  const url = (path: string) => baseURL + path.slice(1)

  const publicNotes = createLibrary(
    ((path: string) => $fetch(path)) as FetchJson,
    url,
    // 服务端每次请求都会新建一份，可以放心缓存；开发时浏览器不缓存，改完笔记马上能看到。
    { cache: import.meta.server || !import.meta.dev },
  )
  const locked = hasLocked ? createLockedNotes(publicNotes, name => fetchBytes(url(`/locked/${name}.bin`)), keys) : null

  /** 已经画在页面上的列表换成完整的。 */
  const showAll = () => nuxtApp.runWithContext(() => refreshNuxtData('catalog'))

  const lock: LockPort | null = locked && {
    get isOpen() { return locked.isOpen },
    async unlock(key) {
      const result = await locked.unlock(key)
      if (result === 'open') await showAll()
      return result
    },
    forget() {
      locked.forget()
      // 整页重来，已经还原出来的内容也从内存里清掉。
      location.assign(baseURL)
    },
  }

  if (import.meta.client && locked) {
    // nuxt.config.ts 里的脚本在网页一打开时加上了 unlocking，等列表补全才显示，不会先短后长。
    const reveal = () => document.documentElement.classList.remove('unlocking')
    nuxtApp.hook('app:error', reveal)
    locked.restore()
      .then(result => result === 'open' && nuxtApp.payload.serverRendered ? showAll() : undefined)
      .finally(reveal)
  }

  const { catalog, content, search, images } = locked?.library ?? publicNotes
  nuxtApp.vueApp.provide(servicesKey, { catalog, content, search, images, lock, diagrams: mermaidDiagrams, NoteBody })
})

async function fetchBytes(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`没有取到 ${url}：${response.status}`)
  return new Uint8Array(await response.arrayBuffer())
}

const KEY = 'notes-key'
/** 浏览器禁用了存储时，解锁只在这一次有效。 */
const keys: KeyStore = {
  read() {
    try { return import.meta.client ? localStorage.getItem(KEY) : null }
    catch { return null }
  },
  write(key) {
    try { localStorage.setItem(KEY, key) }
    catch { /* 见上 */ }
  },
  clear() {
    try { localStorage.removeItem(KEY) }
    catch { /* 见上 */ }
  },
}

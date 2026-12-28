import { defineNuxtPlugin, refreshNuxtData, useRuntimeConfig } from '#imports'
import { browserMemory } from '~/adapters/browser-storage'
import { createPrefsStore } from '~/adapters/browser-storage/prefs'
import { createReadingStore } from '~/adapters/browser-storage/readings'
import { createGithubReadings } from '~/adapters/github-sync'
import type { SyncAccess } from '~/adapters/github-sync'
import { createSync } from '~/adapters/github-sync/sync'
import { createLockedNotes } from '~/adapters/locked-notes'
import { mermaidDiagrams } from '~/adapters/mermaid'
import NoteBody from '~/adapters/nuxt-content/NoteBody.vue'
import { createLibrary } from '~/adapters/static-data'
import type { FetchJson } from '~/adapters/static-data'
import type { LockPort } from '~/core/ports'
import { SYNC } from '~/core/sealed-box'
import { servicesKey } from '~/services'

export default defineNuxtPlugin((nuxtApp) => {
  const { app: { baseURL }, public: { hasLocked, hasSync } } = useRuntimeConfig()
  const url = (path: string) => baseURL + path.slice(1)

  const publicNotes = createLibrary(
    ((path: string) => $fetch(path)) as FetchJson,
    url,
    // 服务端每次请求都会新建一份，可以放心缓存；开发时浏览器不缓存，改完笔记马上能看到。
    { cache: import.meta.server || !import.meta.dev },
  )
  const store = createReadingStore({ visits: browserMemory('notes-read'), later: browserMemory('notes-later'), wants: browserMemory('notes-wants') })
  const prefs = createPrefsStore(browserMemory('notes-layout'))
  const sync = createSync(store, hasSync)
  const locked = hasLocked ? createLockedNotes(publicNotes, name => fetchBytes(url(`/locked/${name}.bin`)), browserMemory('notes-key')) : null

  /** 已经画在页面上的列表换成完整的。 */
  const showAll = () => nuxtApp.runWithContext(() => refreshNuxtData('catalog'))

  /** 令牌和笔记一起加密，解锁后才拿得到，所以别人看不到也改不了这些记录。 */
  async function startSync() {
    if (!hasSync || !locked?.isOpen) return
    const access = await locked.read<SyncAccess>(SYNC).catch(() => null)
    if (access) sync.start(createGithubReadings(access))
  }

  const lock: LockPort | null = locked && {
    get isOpen() { return locked.isOpen },
    async unlock(key) {
      const result = await locked.unlock(key)
      if (result === 'open') {
        void startSync()
        await showAll()
      }
      return result
    },
    forget() {
      locked.forget()
      // 看过的记录里有需要解锁的笔记的网址名，一起清掉。先停下同步，不然离开页面时又会取回来。
      sync.stop()
      store.clear()
      // 整页重来，已经还原出来的内容也从内存里清掉。
      location.assign(baseURL)
    },
  }

  if (import.meta.client && locked) {
    // nuxt.config.ts 里的脚本在网页一打开时加上了 unlocking，等列表补全才显示，不会先短后长。
    const reveal = () => document.documentElement.classList.remove('unlocking')
    nuxtApp.hook('app:error', reveal)
    locked.restore()
      .then((result) => {
        if (result !== 'open') return
        void startSync()
        return nuxtApp.payload.serverRendered ? showAll() : undefined
      })
      .finally(reveal)
    // 换到别的设备前存好，换回来时取最新的。
    document.addEventListener('visibilitychange', () => void sync.run())
    window.addEventListener('online', () => void sync.run())
  }

  const { catalog, content, search, images } = locked?.library ?? publicNotes
  nuxtApp.vueApp.provide(servicesKey, { catalog, content, search, images, lock, readings: store.readings, later: store.later, wants: store.wants, prefs, sync, diagrams: mermaidDiagrams, NoteBody })
})

async function fetchBytes(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`没有取到 ${url}：${response.status}`)
  return new Uint8Array(await response.arrayBuffer())
}

import { shallowRef } from 'vue'
import type { LockPort, UnlockResult } from '../../core/ports.ts'
import { WrongKeyError, createSealedBox, unpackJson } from '../../core/sealed-box.ts'
import { createLibrary } from '../static-data/index.ts'
import type { FetchJson, NoteLibrary } from '../static-data/index.ts'

/** 按加密后的文件名取文件。取不到就抛出异常。 */
export type FetchSealed = (name: string) => Promise<Uint8Array<ArrayBuffer>>

/** 这个浏览器记住的密钥。 */
export interface KeyStore {
  read(): string | null
  write(key: string): void
  clear(): void
}

export interface LockedNotes extends LockPort {
  /** 没解锁时只有公开笔记，解锁后是全部笔记。 */
  library: NoteLibrary
  /** 用记住的密钥试着解锁，网页打开时调用一次。没有记住过就返回 null。 */
  restore(): Promise<UnlockResult | null>
  /** 解锁后读一个加密的 JSON 文件。 */
  read<T>(path: string): Promise<T>
}

interface Opened {
  library: NoteLibrary
  read<T>(path: string): Promise<T>
}

const TYPES: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', svg: 'image/svg+xml',
}

export function createLockedNotes(publicNotes: NoteLibrary, fetchSealed: FetchSealed, keys: KeyStore): LockedNotes {
  const opened = shallowRef<Opened>()
  let restoring: Promise<UnlockResult | null> = Promise.resolve(null)

  async function unlock(key: string): Promise<UnlockResult> {
    try {
      const found = await openNotes(key, fetchSealed)
      // 目录能还原出来，就说明密钥是对的。
      await found.library.catalog.load()
      opened.value = found
      keys.write(key)
      return 'open'
    }
    catch (error) {
      return error instanceof WrongKeyError ? 'wrong' : 'failed'
    }
  }

  /** 正在用记住的密钥解锁时先等一等，免得先拿到公开的那份。 */
  async function current(): Promise<NoteLibrary> {
    await restoring
    return opened.value?.library ?? publicNotes
  }

  return {
    get isOpen() { return !!opened.value },
    unlock,
    async read<T>(path: string) {
      if (!opened.value) throw new Error('还没有解锁')
      return opened.value.read<T>(path)
    },
    restore() {
      const key = keys.read()
      if (key) {
        restoring = unlock(key).then((result) => {
          // 换过密钥，旧的再也打不开了。没连上网站时留着，下次再试。
          if (result === 'wrong') keys.clear()
          return result
        })
      }
      return restoring
    },
    forget() {
      keys.clear()
      opened.value = undefined
    },
    library: {
      catalog: { load: async () => (await current()).catalog.load() },
      search: {
        prepare: () => void current().then(notes => notes.search.prepare()),
        search: async query => (await current()).search.search(query),
      },
      content: { load: async note => (note.isPrivate ? await current() : publicNotes).content.load(note) },
      images: { find: (path, isPrivate) => ((isPrivate && opened.value?.library) || publicNotes).images.find(path, isPrivate) },
    },
  }
}

async function openNotes(key: string, fetchSealed: FetchSealed): Promise<Opened> {
  const box = await createSealedBox(key)
  const read = async (path: string) => box.open(path, await fetchSealed(await box.nameOf(path)))

  const readJson = async <T>(path: string) => unpackJson<T>(await read(path))

  const library = createLibrary(
    readJson as FetchJson,
    (path) => {
      const file = decodeURI(path)
      const type = TYPES[file.split('.').pop()!.toLowerCase()]
      return { open: async () => URL.createObjectURL(new Blob([await read(file)], { type })) }
    },
  )
  return { library, read: readJson }
}

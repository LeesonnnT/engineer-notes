import { globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { CATALOG, SYNC, createSealedBox, packJson, unpackJson } from '../../app/core/sealed-box.ts'
import type { KnowledgeIndex } from '../../app/core/types.ts'
import { IMAGES, PRIVATE_DIR, PRIVATE_PREFIX } from './scope.ts'

/** 一次处理这么多个文件，图片再多也不会占满内存。 */
const BATCH = 32

/**
 * 把需要解锁的笔记和图片逐个加密，放进 out。
 * data 是 sealed 版生成的数据，sync 是同步阅读记录用的仓库和令牌。返回加密了几篇笔记和几张图片。
 */
export async function sealNotes(key: string, data: string, out: string, sync: { repo: string, token: string } | null): Promise<{ notes: number, images: number }> {
  const box = await createSealedBox(key)
  const readJson = (path: string) => JSON.parse(readFileSync(join(data, path), 'utf8')) as unknown
  const index = readJson(CATALOG) as KnowledgeIndex
  const notes = Object.values(index.notes).filter(n => n.isPrivate).map(n => `/data/notes/${n.slug}.json`)
  const images = globSync(IMAGES, { cwd: PRIVATE_DIR, exclude: ['.git/**'] })

  const files = [
    ...[CATALOG, '/data/search.json', ...notes].map(path => ({ path, read: () => packJson(readJson(path)) })),
    ...(sync ? [{ path: SYNC, read: () => packJson(sync) }] : []),
    ...images.map(file => ({
      path: `/media/${PRIVATE_PREFIX}/${file.replaceAll('\\', '/')}`,
      read: async () => new Uint8Array(readFileSync(join(PRIVATE_DIR, file))),
    })),
  ]
  mkdirSync(out, { recursive: true })
  for (let i = 0; i < files.length; i += BATCH) {
    await Promise.all(files.slice(i, i + BATCH).map(async ({ path, read }) => {
      writeFileSync(join(out, `${await box.nameOf(path)}.bin`), await box.seal(path, await read()))
    }))
  }

  // 放上去的东西自己先打开一遍，数量也要对得上。
  const sealed = new Uint8Array(readFileSync(join(out, `${await box.nameOf(CATALOG)}.bin`)))
  const opened = await unpackJson<KnowledgeIndex>(await box.open(CATALOG, sealed))
  if (Object.keys(opened.notes).length !== Object.keys(index.notes).length) throw new Error('加密后的目录和原来的不一致')
  if (globSync('*.bin', { cwd: out }).length !== files.length) throw new Error('加密后的文件数量不对')
  return { notes: notes.length, images: images.length }
}

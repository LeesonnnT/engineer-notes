import { cpSync, globSync, mkdirSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { defineNuxtModule } from 'nuxt/kit'
import { IMAGES, PRIVATE_PREFIX, ROOT, contentRoots, currentScope } from '../scripts/lib/scope.ts'

/** 图片放在笔记旁边，这里把它们收集起来，以 /media/ 开头的地址提供给网页。 */
export default defineNuxtModule({
  meta: { name: 'note-media' },
  setup(_, nuxt) {
    const scope = currentScope()
    // 加密时直接从笔记文件夹里取图片。
    if (scope === 'sealed') return
    const out = join(ROOT, '.data', `media-${scope}`)
    rmSync(out, { recursive: true, force: true })
    mkdirSync(out, { recursive: true })

    for (const root of contentRoots(scope)) {
      for (const file of globSync(IMAGES, { cwd: root.dir, exclude: ['.git/**'] })) {
        const target = join(out, root.isPrivate ? PRIVATE_PREFIX : '', file)
        mkdirSync(dirname(target), { recursive: true })
        cpSync(join(root.dir, file), target)
      }
    }

    nuxt.hook('nitro:config', (config) => {
      config.publicAssets = [...(config.publicAssets ?? []), { dir: out, baseURL: '/media', maxAge: 60 * 60 * 24 }]
    })
  },
})

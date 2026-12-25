import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'

const eslint = new ESLint()
async function problems(filePath: string, code: string) {
  const [result] = await eslint.lintText(code, { filePath })
  return result!.messages.filter(m => m.ruleId === 'local/layers').map(m => m.message)
}

describe('依赖方向', () => {
  it.each([
    ['app/core/x.ts', `import { ref } from 'vue'; ref()`],
    ['app/core/x.ts', `export * from '../features/home/stack-geometry.ts'`],
    ['app/ui/x.ts', `import '../core/queries.ts'`],
    ['app/features/home/x.ts', `import '~/adapters/static-data'`],
    ['app/features/home/x.ts', `import '../search/useNoteSearch.ts'`],
    ['app/features/home/x.ts', `import { useRoute } from '#imports'; useRoute()`],
    ['app/features/home/X.vue', `<script setup lang="ts">\nimport MiniSearch from 'minisearch'\nnew MiniSearch({ fields: [] })\n</script>`],
    ['app/pages/x.ts', `export const load = () => import('~/adapters/static-data')`],
  ])('%s 里拦住 %s', async (file, code) => {
    expect(await problems(file, code)).toHaveLength(1)
  })

  it.each([
    ['app/features/home/x.ts', `import '../../core/queries.ts'; import './stack-geometry.ts'; import { ref } from 'vue'; ref()`],
    ['app/pages/x.ts', `import '~/features/demos'; import '~/services'`],
    ['app/adapters/x.ts', `import 'minisearch'; import '../core/tokenize.ts'`],
  ])('%s 里允许正常引用', async (file, code) => {
    expect(await problems(file, code)).toEqual([])
  })
})

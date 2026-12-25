import { defineCollection, defineContentConfig } from '@nuxt/content'
import { noteSchema } from './app/core/note-schema.ts'
import { PRIVATE_PREFIX, contentRoots, currentScope } from './scripts/lib/scope.ts'

export default defineContentConfig({
  collections: {
    notes: defineCollection({
      type: 'page',
      source: contentRoots(currentScope()).map(root => ({
        include: '*/*/*.md',
        cwd: root.dir,
        prefix: root.isPrivate ? `/${PRIVATE_PREFIX}` : '/',
      })),
      schema: noteSchema,
    }),
  },
})

import { createError, defineEventHandler, getRouterParam } from 'h3'
import { readNoteContent } from '~~/app/adapters/nuxt-content/server'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'file')?.replace(/\.json$/, '') ?? ''
  const content = await readNoteContent(event, slug)
  if (!content) throw createError({ statusCode: 404, statusMessage: 'Note not found' })
  return content
})

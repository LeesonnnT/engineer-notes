import { defineEventHandler } from 'h3'
import { readSearchDocuments } from '~~/app/adapters/nuxt-content/server'

export default defineEventHandler(event => readSearchDocuments(event))

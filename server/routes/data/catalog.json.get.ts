import { defineEventHandler } from 'h3'
import { readIndex } from '~~/app/adapters/nuxt-content/server'

export default defineEventHandler(event => readIndex(event))

import { inject, provide } from 'vue'
import type { InjectionKey } from 'vue'
import type { NoteCard } from '../../core/types.ts'

/** 正文里的链接和图片要知道自己在哪篇笔记里，才能解析相对路径。 */
export interface NoteContext {
  linkTo: (href: string) => NoteCard | null
  imageUrl: (src: string) => string
}

const key: InjectionKey<NoteContext> = Symbol('note')

export const provideNoteContext = (context: NoteContext) => provide(key, context)

export function useNoteContext(): NoteContext {
  return inject(key, { linkTo: () => null, imageUrl: src => src })
}

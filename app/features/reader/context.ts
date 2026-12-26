import { inject, provide } from 'vue'
import type { InjectionKey } from 'vue'
import type { DiagramPort, ImageSource } from '../../core/ports.ts'
import type { NoteTarget } from '../../core/queries.ts'

/** 正文里的组件要用到的东西：链接和图片要知道自己在哪篇笔记里，才能解析相对路径。 */
export interface NoteContext {
  linkTo: (href: string) => NoteTarget | null
  findImage: (src: string) => ImageSource
  drawDiagram: DiagramPort['draw']
}

const key: InjectionKey<NoteContext> = Symbol('note')

export const provideNoteContext = (context: NoteContext) => provide(key, context)

export function useNoteContext(): NoteContext {
  return inject(key, { linkTo: () => null, findImage: src => src, drawDiagram: () => Promise.reject(new Error('没有接入画图')) })
}

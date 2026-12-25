import { inject } from 'vue'
import type { Component, InjectionKey } from 'vue'
import type { CatalogPort, DiagramPort, NoteContentPort, SearchPort } from './core/ports.ts'

/** 页面能用到的全部外部能力。具体实现在 plugins/services.ts 里接入，页面不知道是谁提供的。 */
export interface Services {
  catalog: CatalogPort
  content: NoteContentPort
  search: SearchPort
  diagrams: DiagramPort
  /** 能把 NoteContent.body 画出来的组件，和 content 成对替换。 */
  NoteBody: Component
  mediaUrl: (path: string, isPrivate: boolean) => string
}

export const servicesKey: InjectionKey<Services> = Symbol('services')

export function useServices(): Services {
  const services = inject(servicesKey)
  if (!services) throw new Error('services 还没有接入，检查 app/plugins/services.ts')
  return services
}

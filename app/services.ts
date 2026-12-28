import { inject } from 'vue'
import type { Component, InjectionKey } from 'vue'
import type { CatalogPort, DiagramPort, ImagePort, LaterPort, LockPort, NoteContentPort, PrefsPort, ReadingLogPort, SearchPort, SyncPort, WantPort } from './core/ports.ts'

/** 页面能用到的全部外部能力。具体实现在 plugins/services.ts 里接入，页面不知道是谁提供的。 */
export interface Services {
  catalog: CatalogPort
  content: NoteContentPort
  search: SearchPort
  images: ImagePort
  diagrams: DiagramPort
  readings: ReadingLogPort
  later: LaterPort
  /** 自己记下的待补知识。 */
  wants: WantPort
  /** 阅读页桌面端布局偏好。 */
  prefs: PrefsPort
  /** 这些记录在几台设备之间同步得怎么样了。 */
  sync: SyncPort
  /** 这个版本的网站没有需要解锁的笔记时是 null。 */
  lock: LockPort | null
  /** 能把 NoteContent.body 画出来的组件，和 content 成对替换。 */
  NoteBody: Component
}

export const servicesKey: InjectionKey<Services> = Symbol('services')

export function useServices(): Services {
  const services = inject(servicesKey)
  if (!services) throw new Error('services 还没有接入，检查 app/plugins/services.ts')
  return services
}

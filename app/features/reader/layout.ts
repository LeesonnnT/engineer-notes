import { inject, provide } from 'vue'
import type { InjectionKey, Ref } from 'vue'
import type { LayoutMode } from '../../core/ports.ts'

export interface ReaderLayout {
  readonly mode: Ref<LayoutMode>
  readonly outline: Ref<boolean>
  readonly peeking: Ref<boolean>
  setMode(mode: LayoutMode): void
  toggleFocus(): void
  toggleRail(): void
  toggleOutline(): void
  openPeek(): void
  closePeek(): void
  openPalette(): void
}

const key: InjectionKey<ReaderLayout> = Symbol('reader-layout')

export function provideReaderLayout(layout: ReaderLayout) {
  provide(key, layout)
}

export function useReaderLayout(): ReaderLayout | null {
  return inject(key, null)
}

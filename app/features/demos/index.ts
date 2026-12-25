import { defineAsyncComponent } from 'vue'
import type { Component } from 'vue'

/**
 * 能写进 Markdown 的互动演示，用法是 ::binary-switch{value="45"}。
 * 每个演示里都要写一段文字说明，离开这个网站也能读懂。
 */
export const demos: Record<string, Component> = {
  'binary-switch': defineAsyncComponent(() => import('./BinarySwitch.vue')),
}

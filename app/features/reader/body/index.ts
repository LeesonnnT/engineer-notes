import type { Component } from 'vue'
import CodeBlock from './CodeBlock.vue'
import NoteImage from './NoteImage.vue'
import NoteLink from './NoteLink.vue'

/** Markdown 标签对应的组件。没有列出来的按普通 HTML 显示。 */
export const bodyComponents: Record<string, Component> = { a: NoteLink, img: NoteImage, pre: CodeBlock }

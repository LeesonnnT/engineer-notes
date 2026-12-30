import { h } from 'vue'
import type { Component, FunctionalComponent } from 'vue'
import CodeBlock from './CodeBlock.vue'
import NoteHeading from './NoteHeading.vue'
import NoteImage from './NoteImage.vue'
import NoteLink from './NoteLink.vue'
import NoteTable from './NoteTable.vue'

const heading = (tag: string): FunctionalComponent => (props, { slots }) => h(NoteHeading, { ...props, tag }, slots)

/** Markdown 标签对应的组件。没有列出来的按普通 HTML 显示。 */
export const bodyComponents: Record<string, Component> = {
  a: NoteLink,
  img: NoteImage,
  pre: CodeBlock,
  table: NoteTable,
  ...Object.fromEntries(['h2', 'h3', 'h4', 'h5', 'h6'].map(tag => [tag, heading(tag)])),
}

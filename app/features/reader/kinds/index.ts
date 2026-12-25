import type { Component } from 'vue'
import ProjectFacts from './ProjectFacts.vue'

/** 内容类型在正文上方的专属区域。没有登记的类型按普通文章显示。 */
export const kindHeaders: Record<string, Component> = { project: ProjectFacts }

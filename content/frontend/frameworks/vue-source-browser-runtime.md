---
title: "浏览器运行时"
date: 2026-01-22
order: 5
group: ["vue","vue源码"]
---

## 认识渲染器

vue 基于虚拟 dom 生成真实dom （h 函数，render 函数，不要与组件中的 render混淆）

vue 通过渲染器，将虚拟节点转换成真实 dom，最终渲染到页面上

vnode => render => 真实 dom

通过 createRender 可以创建一个渲染器

渲染器的本质就是把封装好的虚拟节点通过 dom 操作渲染到页面上

runtime-dom 封装好浏览器 dom 操作的 api，依赖于 runtime-core 核心运行时，runtime-core 依赖于响应式模块 reactivity，vue 包导出来 runtime-dom

## patchProp 设置属性

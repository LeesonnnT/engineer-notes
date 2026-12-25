---
title: 策略模式：把一串 if 换成一张表
summary: 前端最常用的设计模式之一，适合同一件事有多种做法的场景。
date: 2026-12-23
also: [frontend/engineering]
related: [why-nuxt]
tags: [设计模式, TS, 示例]
---

同一件事有几种做法，又会不断增加，就适合把每种做法放进一张表里，用的时候按名字去取。

```ts
type Formatter = (value: number) => string

const formatters: Record<string, Formatter> = {
  percent: v => `${(v * 100).toFixed(1)}%`,
  money: v => `¥${(v / 100).toFixed(2)}`,
  plain: v => String(v),
}

export function format(value: number, type: string) {
  return (formatters[type] ?? formatters.plain!)(value)
}
```

加一种格式只加一行，`format` 不用改。这就是开闭原则最日常的样子。

## 什么时候不要用

只有两三种情况、以后也不会增加，直接写 `if` 更清楚。为了模式而拆开，读代码的人要多跳一次。

---
title: "js 运行时"
date: 2026-05-07
order: 12
---

不能简单理解为浏览器执行 JS

## 基本概念

**JS 运行时 = 一整套“让 JavaScript 能运行起来”的环境**

它不仅仅是 JS 语言本身，而是：

> **JS 引擎 + 宿主环境提供的 API + 事件循环机制**

## 核心组成

### JS 引擎（语言执行器）

负责

- 解析代码（Parser）
- 编译/优化（JIT）
- 执行代码

典型代表：

- V8（Chrome / Node.js） 
- SpiderMonkey（Firefox） 

注意：  
**JS 引擎本身 ≠ JS 运行时**

它只能执行：

```text
let a = 1 + 2
```

但它**不会**处理：

```text
setTimeout(...)
fetch(...)
document.querySelector(...)
```

### 宿主环境（真正让 JS“有用”的东西）

JS 本身是“裸的”，没有 IO、没有网络、没有 DOM。

这些能力来自运行时提供的 API：

#### 在浏览器中：

-  DOM API（操作页面） 
- `setTimeout`
- `fetch`
-  事件系统 

这些都来自浏览器（比如 Google Chrome），不是 JS 语言

#### 在 Node.js 中：

-  文件系统（fs） 
-  网络（http） 
-  进程控制 

由 Node.js 提供

### 事件循环（Event Loop）（运行时的灵魂）

这是 JS 运行时最核心的机制之一：

它解决的是：

> JS 是单线程，怎么处理异步？

核心逻辑：

-  同步代码 → 进入调用栈执行 
-  异步任务 → 放入任务队列 
-  Event Loop → 不断调度执行

### 用一句话总结结构

可以把 JS 运行时理解成：

JS 运行时 = JS 引擎（执行代码）+ Web API / Node API（提供能力）+ Event Loop（调度机制）

## 浏览器 vs Node.js（两个典型运行时）

| 组成 | 浏览器运行时 | Node.js运行时 |
| --- | --- | --- |
| 引擎 | V8 / SpiderMonkey | V8 |
| API | DOM / BOM | fs / http |
| 事件循环 | 浏览器实现 | libuv 实现 |

## 误区

**JavaScript 语言本身并没有“异步能力”**

比如：

setTimeout(() => {}, 1000)

-  不是 JS 提供的 
-  是运行时提供的 

## 形象理解

如果 JS 是一个人：

-  JS 引擎 = 大脑（会算、会执行） 
-  运行时 = 身体 + 外部世界 
-  Event Loop = 神经系统（调度） 

没有运行时：

> JS 只能“思考”，不能“行动”

## 深入

-  作用域 
-  作用域链 
-  执行顺序 

这些其实属于：**JS 引擎内部机制**

而：

-  setTimeout 
-  Promise 调度 
-  IO 

属于：**运行时机制**

## 核心组成提供者

### JS 引擎（执行代码）是谁提供的？

由**引擎实现方（通常是浏览器厂商或运行时平台）提供**

常见例子：

-  Chrome / Node.js：V8（Google） 
-  Firefox：SpiderMonkey
-  Safari：JavaScriptCore

**负责**

-  解析 JS（Parser） 
-  编译（JIT） 
-  执行代码（Call Stack） 
-  管理作用域、闭包、执行上下文 

简单说：**纯 JS 语言本身的执行能力**

### Web API / Node API 是谁提供的？

这个不是 JS 的一部分，而是**运行环境提供的能力**

#### 在浏览器中：

由浏览器实现（遵循 WHATWG / W3C 标准）

常见 API：

-  DOM（document） 
-  setTimeout 
-  fetch 
-  addEventListener 

这些本质上是浏览器内部（通常是 C++）实现的能力

#### 在 Node.js 中：

由 Node.js 提供

底层依赖：

- libuv（事件驱动 + IO） 

常见 API：

-  fs 
-  http 
-  setTimeout 
-  process 

注意：

- **Node 没有 DOM**
-  但有自己的“系统级 API” 

### Event Loop 是谁提供的？

这是很多人最容易误解的点：

**Event Loop 不是 JS 引擎提供的！**

#### 在浏览器中：

由浏览器实现（遵循 HTML 标准）

-  规范来源：WHATWG 的 HTML 标准 
-  浏览器自己实现调度机制 

所以：

-  宏任务 / 微任务队列 
-  渲染时机 

这些都属于浏览器层

#### 在 Node.js 中：

由 Node.js + libuv 实现

-  事件循环核心：libuv
-  Node 在其之上增加： 

  -  nextTick queue 
  -  microtask queue

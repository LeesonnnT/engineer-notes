---
title: "事件循环机制（event loop 多任务模型）"
date: 2026-04-20
order: 15
group: ["js 运行时"]
---

**把事件循环简化成“宏任务 vs 微任务”只是入门模型**。真实实现里，调度是**分层、多队列、多阶段**的，而且不同运行时（浏览器 vs Node.js）还不完全一样。

## 误区

错误理解：只有一个“宏任务队列”和一个“微任务队列”

更接近真实：**有多个任务来源（task sources），多个队列，分阶段调度**

## 浏览器里的“多队列模型”（接近规范）

在浏览器中（比如 Google Chrome），不是一个宏任务队列，而是：

### 1. 不同来源的 Task Queue（宏任务其实分很多类）

常见 task sources：

-  定时器（setTimeout / setInterval） 
-  用户交互（click / input） 
-  网络（fetch / XHR） 
-  postMessage 
-  MessageChannel 
-  渲染相关任务 

**每一类都有自己的队列（或逻辑队列）**

### 2. 浏览器会“挑一个队列执行”

不是简单 FIFO，而是：**浏览器调度器会根据策略，从多个队列中选择一个 task 执行**

策略可能考虑：

-  用户交互优先（避免卡顿） 
-  渲染时机 
-  任务是否长时间未执行（避免饿死） 

这就是为什么：有些任务“感觉更快”，但不是因为代码本身，而是调度策略

## 微任务也不只是 Promise

### 微任务队列（Microtask Queue）

包含：

-  Promise.then / catch / finally 
-  queueMicrotask 
-  MutationObserver 

关键点：**微任务是“当前任务结束后的收尾阶段”**

### 重要机制：microtask checkpoint

浏览器在这些时机会执行微任务：

-  每个 task 执行完后 
-  DOM 操作后（某些情况） 
-  规范定义的 checkpoint 

执行规则：

不断执行微任务，直到队列为空

这会带来一个问题：

#### 微任务“饿死”宏任务

```text
function loop() {
  Promise.resolve().then(loop);
}
loop();
```

宏任务永远得不到执行（浏览器会卡死）

## 渲染（Rendering）其实也是调度的一部分

这是很多人完全忽略的点。

浏览器的一轮循环更接近：

```text
执行一个 task
↓
清空微任务
↓
是否需要渲染？
↓
执行渲染（layout / paint）
↓
下一轮
```

### equestAnimationFrame（rAF）

它不是普通任务：

-  在**渲染前**执行 
-  用于动画 

### requestIdleCallback

-  在浏览器“空闲时”执行 
-  优先级更低 

所以真实优先级大致是：

```text
当前执行栈
→ 微任务
→ 渲染前回调（rAF）
→ 渲染
→ 宏任务（多个队列中挑一个）
→ idle任务
```

（注意：不是绝对顺序，而是调度阶段）

## Node.js：完全不同的“阶段模型”

浏览器是“任务驱动”，而 Node.js 是**阶段驱动（phases）**

### Node 的事件循环阶段

```text
timers          (setTimeout / setInterval)
pending callbacks
idle, prepare
poll            (I/O)
check           (setImmediate)
close callbacks
```

### 每个阶段都有自己的队列

不是一个宏任务队列，而是：**每个 phase = 一个队列**

### 更复杂的一点：两个“微任务系统”

#### Promise microtask

#### process.nextTick（优先级更高）

执行顺序：

```text
当前代码
→ process.nextTick（全部）
→ Promise microtask（全部）
→ 进入下一阶段
```

#### nextTick 可以“插队到爆”

```text
function loop() {
  process.nextTick(loop);
}
loop();
```

会阻塞整个事件循环（比 Promise 还狠）

## 模型

```md
while (true) {
  1. 选择一个最合适的 task queue
  2. 执行一个 task

  3. 执行所有 microtask

  4. 执行渲染相关（浏览器）
     - rAF
     - layout
     - paint

  5. 执行 idle 回调（如果有时间）

  6. 进入下一轮
}
```

## 为什么这样设计

因为浏览器要同时保证：

-  JS 执行 
-  UI 不卡顿 
-  动画流畅 
-  用户交互优先 

本质是一个：**实时调度系统（Real-time scheduler）**

## 进阶

**浏览器调度器（scheduler）策略**

**rAF / 帧率 / 16.6ms**

**长任务（Long Task）如何阻塞 UI**

## 避免微任务/高优先级任务可能“饿死”低优先级任务”

### 典型例子（微任务饿死宏任务）

```text
function loop() {
  Promise.resolve().then(loop);
}
loop();
```

这是微任务无限递归

 宏任务（setTimeout 等）永远得不到执行

 渲染也被阻塞 → 页面卡死

### 浏览器如何解决

#### 微任务“清空优先” + 渲染保护

-  事件循环规定：每个 task 执行完后清空微任务队列 
-  但是浏览器会在**多轮循环中插入渲染检查**： 

  -  如果微任务执行太久，浏览器可能触发 **渲染 / layout** 强制插入 
  -  防止 UI 永远卡住 

> 本质是 **微任务不能无限阻塞渲染**（规范允许浏览器做优化，防止“饿死”渲染）

#### 宏任务的公平调度

-  浏览器内部 task queue 不止一个队列 

  -  用户交互队列 
  -  定时器队列 
  -  网络回调队列 
-  调度器会轮流选择队列里的任务执行 
-  避免某个队列一直被饿死 这是“饥饿预防”策略：不同来源的任务轮流被挑选

#### rAF / 渲染帧保护

-  浏览器保证每隔 \~16ms 会触发一次渲染 
-  如果微任务队列过长，浏览器可能暂停微任务，插入渲染帧 
-  避免动画卡顿

### Node.js 的策略

Node 的事件循环更分阶段：

```text
timers → I/O callbacks → idle/prepare → poll → check → close callbacks
```

-  每个 phase 有自己的队列 
-  微任务（Promise）会在 **每个阶段结束后执行**
- `process.nextTick` 比 Promise 优先级更高，但 Node 限制了 **递归次数**

  -  如果无限递归，会触发 **RangeError: Maximum call stack size exceeded**
  -  这是 Node 的“饥饿保护” 

#### Node 中公平调度的机制

1. **阶段轮转**

   -  不同类型的任务按阶段轮流执行 
2. **微任务清空限制**

   -  新生成的微任务仍在当前阶段清空，但不会跨阶段无限阻塞 
3. **I/O / timers 得到保证**

   -  每轮事件循环至少执行一次 timers / I/O 
   -  避免长微任务饿死外部 I/O 

## 调度策略总结

可以归纳为三类：

| 问题 | 浏览器策略 | Node策略 |
| --- | --- | --- |
| 微任务饿死宏任务 | 渲染插入 checkpoint → 强制切换宏任务 | 每阶段后清空微任务，阶段轮转保证宏任务被执行 |
| 单队列饿死其他队列 | 多队列轮选，任务来源轮换 | 阶段队列轮转，每阶段只处理本阶段队列 |
| 无限递归微任务 | 浏览器可能暂停微任务插入渲染 | Node 会限制 nextTick 调用深度，避免栈溢出 |

## 工程化认知

事件循环调度不是**完全公平的 FIFO**，而是：

1. **优先级管理**（微任务 > 宏任务） 
2. **阶段轮转 / 队列轮换**
3. **渲染 / UI 插入**
4. **栈溢出保护 / 调用深度限制**

> 总结一句话：**高优先级任务可以抢占，但系统保证低优先级任务最终能执行，渲染不会被无限阻塞**

```text
ECMAScript（语言层）
  ↓
定义：Promise / Job Queue（microtask）

HTML Standard（运行时层）
  ↓
定义：Event Loop / Task / Microtask / 渲染时机

实现层（浏览器 / Node）
  ↓
V8（执行 + microtask）
Scheduler（调度）
TaskQueue（任务）
Renderer（渲染）
libuv（Node 事件循环）
```

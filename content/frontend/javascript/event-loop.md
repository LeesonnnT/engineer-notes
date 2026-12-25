---
title: "事件循环机制（event loop 简单理解）"
date: 2026-04-20
order: 14
group: ["js 运行时"]
---

事件循环（Event Loop）如果只停留在“宏任务 / 微任务”的背诵层面，其实是没真正理解的。应该从**执行过程的本质**来理解

## 基本概念

**事件循环 = 一种调度机制，用来在“单线程”里协调：**

-  同步代码 
-  异步回调 
-  不同优先级任务 

本质一句话：**不断检查调用栈是否为空，然后从队列中取任务执行**

## JS 执行的核心结构

必须建立这个模型。

整个运行时可以抽象成 4 个核心区：

```text
调用栈（Call Stack）
任务队列（Task Queue / 宏任务队列）
微任务队列（Microtask Queue）
Web APIs（或 Node APIs）
```

## 执行流程（一步一步走）

示例代码

```js
console.log(1);

setTimeout(() => {
  console.log(2);
}, 0);

Promise.resolve().then(() => {
  console.log(3);
});

console.log(4);
```

### 第一步：执行同步代码（进入调用栈）

```text
console.log(1); // 输出 1
console.log(4); // 输出 4
```

### 第二步：处理异步任务

#### `setTimeout`

-  交给运行时（浏览器 / Node） 
-  定时结束后 → 放入 **宏任务队列**

#### `Promise.then`

-  不经过 Web API 
-  直接进入 **微任务队列**

### 第三步：事件循环开始工作

遵循一定规则

## 核心规则

### 规则 1：调用栈为空才会取任务

### 规则 2：先执行“所有微任务”

👉 微任务优先级 **高于宏任务**

### 规则 3：再执行一个宏任务

### 规则 4：循环重复

## 回到上面的例子

当前状态：

-  宏任务队列：`setTimeout`
-  微任务队列：`Promise.then`

### 执行顺序：

1.  执行所有微任务 → 输出 `3`
2.  执行一个宏任务 → 输出 `2`

```text
1
4
3
2
```

## 完整流程

1️⃣ 执行同步代码（主线程）

2️⃣ 遇到异步 → 丢给运行时

3️⃣ 同步代码执行完（调用栈清空）

4️⃣ 执行所有微任务

5️⃣ 执行一个宏任务

6️⃣ 回到第4步（循环）

## 微任务 vs 宏任务（不要死记，要理解“为什么”）

### 微任务（高优先级）

常见：

-  Promise.then / catch / finally 
-  queueMicrotask 
-  MutationObserver 

特点：**“当前任务的收尾工作”**

### 宏任务（低优先级）

常见：

-  setTimeout 
-  setInterval 
-  setImmediate（Node） 
-  I/O 

特点：**“下一轮事件循环再执行”**

## 关键理解点：为什么要有“微任务”？

如果没有微任务：

```text
Promise.resolve().then(() => updateUI());
```

UI 更新可能被延迟到下一轮循环

有微任务：可以在当前任务结束后立即执行

保证：

-  状态一致性 
-  更流畅的 UI 更新

## 经典的坑

```js
setTimeout(() => {
  console.log("timeout");
}, 0);

Promise.resolve().then(() => {
  console.log("promise");
});
```

输出

```text
promise
timeout
```

不是因为“Promise 更快”，而是：**微任务优先级更高**

## 微任务会“清空执行”

```text
Promise.resolve().then(() => {
  console.log(1);
  Promise.resolve().then(() => console.log(2));
});
```

输出：

```text
1
2
```

原因：

-  微任务执行过程中产生的新微任务 
-  会继续执行（**直到队列清空**）

## 浏览器 vs Node 的差异

### 浏览器：

简单模型：

```text
宏任务 → 清空微任务 → 渲染 → 下一轮
```

### Node.js（更复杂）：

由 Node.js 的事件循环分多个阶段：

```text
timers
pending callbacks
idle, prepare
poll
check
close callbacks
```

并且： 每个阶段后都会清空微任务队列

## 总结

事件循环不是“循环执行任务”：而是**在“同步执行”与“异步回调”之间做调度**

简单理解是做了三件事情：

1. **保证单线程不阻塞**
2. **协调异步执行顺序**
3. **提供任务优先级（微任务 > 宏任务）**

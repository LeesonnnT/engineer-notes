---
title: "JS 是如何运行的"
date: 2026-05-08
order: 13
group: ["js 运行时"]
---

以 V8 引擎为例

JS 从代码 → 执行 → 回收 的完整流程

## JS 运行全流程（从输入到执行）

### 代码 → AST

```text
let a = 1 + 2;
```

↓

被解析成 AST（抽象语法树）

这是语法层结构，不执行代码

### AST → 字节码（解释执行）

V8 用：

-  Ignition（解释器） 

把 AST 转成字节码并执行

### 创建执行上下文（关键）

在执行代码前：

创建执行上下文：

-  变量环境 
-  词法环境 
-  this 

这一步是“规范层”，但由 V8 实现

### 执行代码（同步部分）

```text
console.log(a);
```

在执行上下文中运行

### 遇到函数调用 → 入栈

```text
foo();
```

创建新的执行上下文 → 压入调用栈

### 遇到异步任务

```text
setTimeout(() => {}, 1000);
```

这里发生了“跨层协作”：

##### JS 引擎：

-  只负责注册回调 

##### 浏览器 / Node：

-  计时器由 Web API / Node API 处理

### 事件循环调度

当主线程空了：

-  从任务队列取任务 
-  放入调用栈执行 

这就是 Event Loop

### JIT 优化（TurboFan）

热点代码会被优化：

-  编译成机器码 
-  提升性能 

### 垃圾回收（GC）

当变量不再被引用：

-  新生代（Scavenge） 
-  老生代（Mark-Sweep / Mark-Compact） 

自动释放内存

## 误区

错误理解：

> “执行上下文 = JS 运行机制的全部”

实际上它只是：

> **“同步代码执行时的作用域管理机制”**

另一个误区：

> “事件循环是 JS 的一部分”

实际：

-  JS 引擎：执行代码 
-  Event Loop：调度任务（宿主提供）

## 结构图

```text
【语言规范层】
  执行上下文 / 作用域 / this

        ↓

【引擎实现层（V8）】
  AST → 字节码 → JIT

        ↓

【运行时环境】
  Web API / Node API / Event Loop

        ↓

【内存管理】
  GC / 新生代 / 老生代
```

## 示例演示

一个完整示例，把**同步执行、函数调用、执行上下文、异步任务、事件循环、内存管理**全链路走一遍。

### 示例代码

```js
console.log('script start');

let x = 10;

function foo() {
    let y = 20;
    console.log('foo:', x + y);
}

setTimeout(() => {
    console.log('setTimeout callback');
}, 0);

foo();

console.log('script end');
```

### 模拟执行过程

我把每一步拆成 **阶段 + 调用栈 + 执行上下文 + 事件循环 + 内存变化**。

#### 全局执行上下文创建

-  创建全局执行上下文 

  -  变量环境： 
  
    - `x = undefined` (var/let/const 区别：let/const 在 TDZ) 
    - `foo = function`
  -  this → `window` / `global`
-  压入调用栈（Call Stack） 

**调用栈:** `[GlobalEC]`

#### 全局代码执行阶段

1. 执行 `console.log('script start')`  
 输出：

```text
script start
```

1.  执行 `let x = 10`

   - `x` 在全局执行上下文变量环境中初始化为 `10`
2.  定义函数 `foo`

   - `foo` 的函数对象已创建 
   -  函数内部词法环境准备好了 
3.  执行 `setTimeout(...)`

   -  浏览器 / Node API 注册回调 
   -  0ms 到期后回调进入 **任务队列**
   -  注意：回调 **不会马上执行**
4.  执行 `foo()`

   -  创建 **函数执行上下文 FooEC**
   
     -  词法环境： 
     
       - `y = 20`
       -  作用域链指向外层全局 
   -  压入调用栈 

**调用栈:** `[GlobalEC, FooEC]`

#### 执行 foo 内部

1.  执行 `console.log('foo:', x + y)`

   -  通过作用域链： 
   
     - `y = 20` (在 FooEC) 
     - `x = 10` (在 GlobalEC) 
   - 输出：

   ```text
   foo: 30
   ```
2.  foo 执行完毕 

   -  FooEC 弹出调用栈 
   -  内部变量 `y` 变成垃圾 → **等待 GC**

**调用栈:** `[GlobalEC]`  
**垃圾回收:** `y` 在下一轮 GC 可能被回收

#### 执行全局剩余同步代码

1. 执行 `console.log('script end')`  
 输出：

   ```text
   script end
   ```
2.  全局同步代码执行完毕 

**调用栈:** `[]`（空栈）

#### 事件循环调度异步任务

-  主线程空了 
-  检查任务队列 

  -  0ms 定时器回调 `() => console.log('setTimeout callback')`
-  创建函数执行上下文 TimeoutEC 

  -  词法环境：无额外变量 
  -  作用域链：指向全局 

**调用栈:** `[TimeoutEC]`

-  执行 `console.log('setTimeout callback')`  
 输出：

  ```text
  setTimeout callback
  ```
- TimeoutEC 弹出调用栈 
- 内部变量无引用 → **垃圾回收**

#### 内存回收阶段

-  foo 内部变量 `y` 已无引用 → GC 回收 
-  Timeout 回调执行完成 → GC 回收 
-  全局变量 `x` 和函数 `foo` 仍存在全局上下文 → 不回收

#### 图示

```text
Time 0:                 Time 1:

Call Stack:             Call Stack:
[GlobalEC]              []

Task Queue:             Task Queue:
setTimeout callback     setTimeout callback

Execution:              Execution:
Global code running     Timeout callback runs
```

1. **执行上下文**管理每个函数 / 全局的作用域 
2. **作用域链**保证变量查找正确 
3. **调用栈**保证同步执行顺序 
4. **任务队列 + 事件循环**保证异步任务延后执行 
5. **垃圾回收**自动清理不再引用的变量

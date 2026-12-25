---
title: "闭包"
date: 2026-05-16
order: 4
group: ["规范层"]
---

## 闭包的本质（唯一核心）

闭包（Closure）的本质：

> 函数对象通过 `[[Environment]]` 引用其创建时的词法环境（Lexical Environment），从而使该环境在函数外部仍然可达，因此不会被 GC 回收。

也可以工程化地理解为：

> 闭包 = “函数 + 被保留下来的状态环境”

进一步抽象：

> 闭包 = “状态 + 行为 + 生命周期”的绑定机制

这意味着：

- 函数不仅是“可执行代码”
- 还携带：

  - 创建时的上下文
  - 状态
  - 作用域
  - 生命周期

所以：

> 闭包不是一个语法技巧，而是现代前端所有“有状态抽象”的底层运行机制。

## 二、闭包为什么重要（四个核心能力）

现代前端几乎所有抽象层都依赖闭包。

闭包本质上提供了四种能力：

### 状态保持（Persistence）

函数执行结束后，状态仍然存在。

```js
function counter() {
  let x = 0;
  return () => ++x;
}
```

特征：

- 状态跨调用存在
- 生命周期超过调用栈生命周期

本质：

- 词法环境仍然可达
- GC 不会回收

### 状态封装（Encapsulation）

闭包可以形成“私有状态”。

```js
function createStore() {
  let state = {};

  return {
    get() {
      return state;
    }
  };
}
```

本质：

- 外部无法直接访问 lexical environment
- 只能通过暴露的方法操作状态

工程意义：

- 数据隐藏
- 状态隔离
- 防止全局污染

### 上下文绑定（Context Binding）

函数会携带创建时环境。

```js
function createLogger(prefix) {
  return msg => {
    console.log(prefix, msg);
  };
}
```

本质：

- 行为与上下文绑定
- 参数被预绑定

工程意义：

- 减少重复参数
- 创建 domain context
- 定制行为

### 延迟执行（Deferred Execution）

函数未来执行时，仍然可以访问当时的状态。

```js
function fetchData() {
  let start = Date.now();

  setTimeout(() => {
    console.log(Date.now() - start);
  }, 1000);
}
```

本质：

- callback 持有创建时环境
- continuation（延续执行）

工程意义：

- 异步上下文保持
- 事件系统
- effect 系统

## 三、闭包的系统层级（统一分类）

你原来的分类很多，其实最终可以统一为三个层级：

## 数据闭包（Data Closures）

核心作用：保存状态

典型场景：

- store
- composable
- module cache
- debounce timer
- 本地缓存

统一模型：

```js
function createState() {
  let state = 0;

  return {
    get() {
      return state;
    },
    set(v) {
      state = v;
    }
  };
}
```

特征：

- 状态跨调用存在
- 私有状态
- 生命周期被延长

工程意义：

- 状态隔离
- 私有内存空间
- 有状态对象抽象

## 行为闭包（Behavior Closures）

核心作用：绑定行为上下文

典型场景：

- logger
- validator
- formatter
- API client
- currying
- middleware
- function factory

统一模型：

```js
function createApi(baseURL) {
  return function request(path) {
    return fetch(baseURL + path);
  };
}
```

特征：

- 参数预绑定
- 行为定制化
- 形成 domain context

工程意义：

- 减少重复参数
- SDK 设计
- 抽象复用

## 系统闭包（System Closures）

核心作用：构建整个运行时系统

这是现代前端最重要的一层。

包括：

### 模块系统

#### ES Module / CommonJS

```js
let count = 0;

export function inc() {
  count++;
}
```

本质：

- module scope = lexical environment
- export function 持有 environment

所以：模块本身就是系统级闭包容器

### 框架系统

#### React

```js
function Counter() {
  const [count, setCount] = useState(0);

  function handleClick() {
    setCount(count + 1);
  }
}
```

本质：

每次 render：

```text
Counter()
 ├── LexicalEnvironment
 │     ├── count
 │     ├── setCount
 │     └── handleClick → closure
```

但 React 有一个关键特殊点：每次 render 都会重新创建 closure

真正的 state：

- 不存于 closure
- 而存于 Fiber hook chain

所以 React 是：“闭包 + 外部状态容器”的混合模型

#### Vue Composition API

```js
function useCounter() {
  let count = ref(0);

  function inc() {
    count.value++;
  }

  return { count, inc };
}
```

本质：

- composable closure
- reactive object + closure

### 响应式系统

包含：

- React hooks closure
- Vue reactive effect
- dependency tracking
- effect system

本质：框架使用闭包构建响应式依赖图

例如：

```js
useEffect(() => {
  console.log(count);
}, [count]);
```

effect function 本质是 closure。

### 异步运行时系统

包括：

- Promise.then
- async/await
- event loop callback
- microtask queue
- setTimeout
- requestAnimationFrame

本质：异步 continuation 必须携带上下文

例如：

```js
async function fetchData() {
  let start = Date.now();

  await fetch("/api");

  console.log(Date.now() - start);
}
```

本质：

- continuation closure
- 恢复执行上下文

### 事件系统

```js
function setup() {
  let count = 0;

  button.addEventListener("click", () => {
    count++;
  });
}
```

本质：

- event handler = closure
- 事件系统只存 function
- function 持有 lexical environment

## 四、经典工程模式（统一归类）

这些其实都只是闭包能力的不同实例。

### 状态隔离器

```js
function createStore() {
  let state = 0;

  return {
    get() {
      return state;
    },
    set(v) {
      state = v;
    }
  };
}
```

用途：

- Redux
- Pinia
- 本地 store
- cache

### 状态记忆器

```js
function debounce(fn, delay) {
  let timer;

  return function (...args) {
    clearTimeout(timer);

    timer = setTimeout(() => {
      fn(...args);
    }, delay);
  };
}
```

用途：

- debounce
- throttle
- reconnect
- timer

本质：瞬时函数 → 有记忆函数

### 配置预绑定器

```js
function createApi(baseURL) {
  return function request(path) {
    return fetch(baseURL + path);
  };
}
```

用途：

- SDK
- logger
- API client
- analytics

### 生命周期绑定器

```js
function init() {
  let count = 0;

  setInterval(() => {
    count++;
  }, 1000);
}
```

用途：

- event listener
- Promise callback
- effect
- timer

### 抽象工厂

```js
function createValidator(rule) {
  return value => rule(value);
}
```

用途：

- middleware
- validator
- formatter
- hooks
- DSL

## 五、闭包与 GC（非常重要）

闭包最深层的影响之一：它改变了变量的生命周期。

普通情况：

```text
函数执行
  ↓
调用栈销毁
  ↓
变量不可达
  ↓
GC 回收
```

闭包情况：

```text
函数执行结束
  ↓
closure 仍引用 lexical environment
  ↓
变量仍然可达
  ↓
GC 不回收
```

因此：闭包本质上是“通过可达性改变生命周期”。

注意：

这里的“栈 / 堆”更多是工程理解。

ECMAScript 规范并不规定：

- 栈
- 堆
- 内存布局

真正规定的是：

- Environment Record
- Lexical Environment
- 可达性语义

## 六、闭包的工程风险

### 内存泄漏

```js
function init() {
  const bigData = new Array(1000000);

  button.onclick = () => {
    console.log(bigData);
  };
}
```

问题：

- DOM 持有 function
- function 持有 lexical environment
- lexical environment 持有大对象

导致：

- bigData 无法回收

### 意外共享状态

经典：

```js
for (var i = 0; i < 3; i++) {
  setTimeout(() => {
    console.log(i);
  });
}
```

原因：多个 closure 共享同一个 environment record

### 调试困难

因为：

- 状态隐藏在 lexical environment
- 生命周期脱离调用栈

## 七、最终理解（真正的统一视角）

不要把闭包理解成：“某种高级技巧”

而应该理解为：JavaScript 中所有“函数携带状态”的底层机制。

现代前端中：

- 模块
- 组件
- hooks
- composable
- store
- Promise
- effect
- event listener
- SDK
- middleware

本质上都建立在：函数 + 词法环境绑定之上。

所以：闭包不是“用在哪里”的问题，而是现代前端所有“有状态抽象”天然都会产生的结构。

最终可以把闭包理解为：前端系统中的最小状态运行单元。

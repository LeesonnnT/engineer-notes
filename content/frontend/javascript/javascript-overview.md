---
title: "JS 范畴"
date: 2026-05-08
order: 1
---

## 四个层级

如果**不先把“规范 vs 实现”这条线划清楚，很多 JS 概念一定会越学越乱**。

一句话总结：

**规范定义“应该发生什么”，引擎决定“怎么实现”，运行时提供“能做什么”**

### 语言层（规范层 / 抽象规则 / ECMAScript 规范）

这一层只有：**抽象规则**，没有真实代码。

规范中的正式概念：

- Execution Context（执行上下文）
- Lexical Environment（词法环境）
- Environment Record（环境记录）
- ThisBinding 绑定
- TDZ
- Promise Job
- Module

社区/教学概念（基于规范抽象）

- Scope Chain（作用域链）
- Hoisting（提升）
- Closure（闭包）

 JS 引擎必须遵守这些规则，至于怎么实现，每个引擎的实现可能不一样，但最终行为要符合规范

保证 JS 跨引擎的行为保持一致，否则在不同的浏览器上会跑出不同的效果

1. 语法规则 `let / const / var / function / class`
2. 执行模型 

- **Execution Context（执行上下文）**
- **Lexical Environment（词法环境）**
- **Environment Record（环境记录）**
- **Scope Chain（作用域链）**

1. 变量机制

- TDZ（暂时性死区）
- hoisting（变量提升）
- binding（绑定）

1. 函数内部机制

- [[Environment]]
- [[ThisMode]]
- [[Construct]]

1. 异步模型（部分）

- Job Queue（微任务）
- Promise Jobs

### 引擎实现层（V8 / SpiderMonkey 等）

规范的实现

比如在 V8 中

```text
源码
 ↓
Parser
 ↓
AST
 ↓
Ignition（解释器）
 ↓
Bytecode（字节码）
 ↓
TurboFan（JIT 编译器）
 ↓
机器码
```

这一层是：**工程实现**

已经进入：

-  编译原理 
-  虚拟机 
-  JIT 
-  优化器 
-  IR 
-  SSA 
-  Inline Cache 

#### 常见引擎

- Chrome / Node → V8
- Firefox → SpiderMonkey
- Safari → JavaScriptCore

#### 有哪些实现

1. 执行上下文 -> Context（V8）

规范说的是 Lexical Environment，V8 引擎中的实现是 Context（数组 + 指针）

1. Environment Record → slot

规范中 binding: i → value，V8 引擎中的实现是 slot[0] = i

1. 作用域链 → Context 链

规范中 outer reference，V8 引擎中的实现是 context.outer → parent context

1. 闭包实现

规范中 [[Environment]]，V8 引擎中的实现是 function.context 指针

1. TDZ 

规范中 uninitialized，V8 中 HOLE 值

### 运行时环境（宿主环境：Browser / Node）

这里容易混乱。记住，JS 引擎其实只会：

```text
计算
执行
创建对象
调用函数
```

它根本没有：

-  DOM 
-  setTimeout 
-  fetch 
-  文件系统 
-  网络 
-  Event Loop 

这些都不是 ECMAScript 本身。

#### 浏览器提供：

-  setTimeout / setInterval
-  DOM API 
-  BOM API 
-  Web API 

  - fetch / XMLHttpRequest
-  事件循环 

#### Node 提供：

-  fs（文件系统）
-  net （网络）
-  process 
-  setImmediate
-  libuv Event Loop

### 内存管理（引擎内部机制：GC / JIT / 优化）

保证 JS 的高效运行

- GC
- 新生代
- 老生代
- 标记清除
- 分代回收
- 增量 GC
- 并发 GC
- JIT 优化
- 隐藏类
- Inline Cache
- 逃逸分析

V8 内部的性能优化机制

这些不影响 JS 语义，只影响代码运行的速度，内存的使用

## 把概念归位

以后看到一个概念时，要问自己：属于哪一层？

| 概念 | 所属层 |
| --- | --- |
| 执行上下文 | ECMAScript 规范层 |
| 词法环境 | ECMAScript 规范层 |
| Promise | ECMAScript 规范层 |
| 微任务队列 | 宿主运行时层（结合规范） |
| Event Loop | 宿主运行时层 |
| DOM | 浏览器宿主层 |
| AST | 引擎实现层 |
| Bytecode | 引擎实现层 |
| Ignition | V8 实现层 |
| TurboFan | V8 实现层 |
| GC | 内存与性能层 |
| Hidden Class | V8 优化层 |

## 误区

1. 作用域是一个对象 - 错误

```text
{
  a: 1
}
```

实际：

-  规范：Environment Record 
-  V8：Context slots

1. 闭包是函数 + 变量 - 不准确

实际：闭包 = 函数 + 对外层 **Environment 的引用**

1. 变量存储在作用域里 - 不准确

实际：变量 = binding → slot（引擎实现）

1. for 循环创建变量 - 错误

实际：for(let) 每轮创建的是 **新的环境（context）**

1. 作用域链是查找对象链 - 错误

实际：是 Environment(词法环境 Lexical Environment) / Context 的链

1. JS 是解释执行的

实际：现代引擎是 JIT（编译 + 执行）

1. this 是函数的属性

实际：this 是 Execution Context 的一部分

## 分层与抽象（核心概念拆解）

### 变量与执行环境 (Variables & Context)

| 概念 | 规范定义 (Spec) | 引擎实现 (V8/Engine) | 教学/误区 (Mental Model) |
| --- | --- | --- | --- |
| 作用域 (Scope) | 词法环境 (Lexical Environment)：定义了标识符如何解析的结构。 | Scope Info：引擎编译时生成的元数据，记录变量位置。 | “一个装变量的盒子”。 |
| 执行上下文 (EC) | Execution Context：包含状态切换、环境引用的抽象记录。 | Stack Frame：在调用栈（Stack）上分配的一块内存。 | “代码运行的当前环境”。 |
| 变量存储 | Environment Record：一个抽象的键值对绑定表。 | Register/Stack/Heap：简单变量在栈，闭包变量在堆，对象在堆。 | “变量存在作用域对象里”。 |
| 提升 (Hoisting) | 实例化阶段 (Instantiation)：在代码执行前创建绑定。 | 预解析 (Pre-parsing)：扫描代码找出 var/function。 | “代码被物理移动到了顶部”。 |
| 暂时性死区 (TDZ) | 变量已创建但未初始化，访问会抛错。 | The Hole：V8 用一个特殊的值（Hole）标记未初始化的槽位。 | “变量在这个阶段还没创建”。 |

#### 关于“作用域 (Scope)”的修正

- **我之前的说法（模糊）：** 作用域 = 词法环境。
- **评价的修正（精准）：** 作用域是**规则（静态）**，词法环境是**实例（动态）**。
- **深度解剖：**

  - 当你写下代码时，**Scope** 就确定了（比如你用了 `let` 还是 `var`，嵌套关系如何），它是编译器眼里的“地图”。
  - 当代码运行到那一行时，引擎会根据这张“地图”创建一个 **Lexical Environment** 的实体。
  - **结论：** 作用域是“宪法”，词法环境是“具体的执法部门”。

#### 关于“变量存储”的修正

- **我之前的说法（模糊）：** 简单变量在栈，闭包变量在堆。
- **评价的修正（精准）：** 变量是 **Binding**，值在 Stack/Heap 取决于引擎优化。
- **深度解剖：**

  - 规范（Spec）里压根没有“栈”和“堆”的概念。规范只说：有一个 `Environment Record` 记录了变量名和值的绑定关系。
  - V8 引擎为了快，会把不逃逸的变量放栈里。但如果引擎愿意，它全放堆里也完全符合规范。
  - **结论：** 不要用“物理位置”去理解变量，要用“绑定关系”去理解。

#### 关于“提升 (Hoisting)”的修正

- **我之前的说法（模糊）：** Hoisting ≈ 预解析。
- **评价的修正（精准）：** Hoisting 是 **Declaration Instantiation（声明实例化）**。
- **深度解剖：**

  - “提升”这个词在 ECMAScript 规范里其实**不存在**，它是社区造出来的词。
  - 规范真实描述的过程是：在进入一个执行上下文时，引擎会先扫描一遍所有的 `var`、`function`、`let`，并在环境里创建对应的 **Binding**。
  - **结论：** 所谓提升，其实是“创建阶段”和“执行阶段”的分离。

### 函数与闭包 (Functions & Closures)

| 概念 | 规范定义 (Spec) | 引擎实现 (V8/Engine) | 教学/误区 (Mental Model) |
| --- | --- | --- | --- |
| 函数对象 | Internal Slots：如 \[\[Call\]\], \[\[Construct\]\], \[\[Environment\]\]。 | JSFunction：V8 中的一个 C++ 类实例，包含代码指针。 | “函数就是一段可以运行的代码”。 |
| 闭包 (Closure) | 函数持有的 \[\[Environment\]\] 引用，使外层环境不被销毁。 | Context + Scope Chain：函数对象上挂着一个指向父环境内存的指针。 | “函数套函数，内部访问外部变量”。 |
| this 关键字 | ThisBinding：取决于调用方式（Base Value）。 | Receiver：在寄存器或栈中传递的第一个隐藏参数。 | “this 指向函数所属的对象”。 |
| 构造函数 | \[\[Construct\]\] 逻辑：创建实例，绑定原型。 | New Target + Allocator：引擎分配内存并初始化对象的 Hidden Class。 | “new 会复刻一个对象出来”。 |

#### 关于 "this" 的修正（这是最高级的一点）

- **我之前的说法（模糊）：** 取决于调用方式。
- **评价的修正（精准）：** 取决于 **CallExpression 的 Base Value**。
- **深度解剖：**

  - 这是区分你是“背诵四条规则”还是“理解底层原理”的关键。
  - 当你执行 `obj.func()` 时，在规范里这叫一个 `Reference`（引用类型）。这个引用由三部分组成：`base` (即 `obj`), `referenced name` (即 `func`), 和 `strict flag`。
  - **this 的秘密：** 引擎会去看这个 `Reference` 的 `base` 是什么。如果是 `obj`，`this` 就是 `obj`。
  - **结论：** `this` 不是在函数运行时才去找，而是在调用的那一瞬间，根据“引用记录”决定的。

### 对象与原型 (Objects & Prototypes)

| 概念 | 规范定义 (Spec) | 引擎实现 (V8/Engine) | 教学/误区 (Mental Model) |
| --- | --- | --- | --- |
| 原型链 | \[\[Prototype\]\] 内部槽位链接。 | \_\_proto\_\_ 指针或 Map/Shape 链。 | “对象一层层向上查找属性的链子”。 |
| 属性查找 | \[\[Get\]\] 内部方法，根据原型链递归查找。 | Inline Cache (IC)：缓存上次查找的位置，直接跳过查找。 | “JS 会每次遍历原型链找 key”。 |
| 对象结构 | Property Descriptor (writable, enumerable...) | Hidden Classes (Maps)：为了优化性能，V8 给动态对象加了“类”。 | “JS 对象就是一个简单的 Hash Map”。 |

### 异步模型 (Asynchrony)

这是“规范”与“运行环境”交叉最深的地方。

| 概念 | 规范定义 (Spec) | 运行环境实现 (Browser/Node) | 教学/误区 (Mental Model) |
| --- | --- | --- | --- |
| 微任务 (Microtask) | Job Queue / Promise Jobs。 | Microtask Queue：在当前 Task 结束清空栈后立即执行。 | “比宏任务快的异步”。 |
| 宏任务 (Macrotask) | 规范中没有“宏任务”这个词，只有 Task。 | Event Loop 调度：由浏览器/Node 控制，处理计时器、I/O。 | “所有的异步统称为 Event Loop”。 |
| setTimeout | 不属于 ES 规范。 | Web API / Libuv：由环境定时，到期后往 Task 队列扔回调。 | “JS 原生的定时功能”。 |
| Event Loop | HTML 规范（定义了浏览器如何循环）。 | Libuv (Node) / Blink 调度器 (Chrome)。 | “JS 的核心运行机制”。 |

### 内存管理 (Memory)

| 概念 | 规范定义 (Spec) | 引擎实现 (V8/Engine) | 教学/误区 (Mental Model) |
| --- | --- | --- | --- |
| 垃圾回收 (GC) | 规范几乎不定义 GC，只说对象不可达时会被回收。 | Scavenger / Mark-Sweep：分代回收（新生代/老生代）。 | “变量不用了就会消失”。 |
| 引用计数 | 规范不要求。 | 早期引擎实现（现代引擎多用标记清除）。 | “计数为 0 就回收”。 |
| 内存泄露 | 逻辑错误，导致对象在规范意义上仍“可达”。 | Heap Snapshot：引擎通过快照工具展示未回收的内存。 | “内存满了，程序崩了”。 |

### 理解很重要

- **应对面试**：面试官问“闭包”，你回答“函数+变量”只能算 60 分；回答“函数持有 `[[Environment]]` 引用导致 Lexical Environment 无法释放”是 100 分。
- **性能优化**：如果你觉得“作用域是对象”，你会写出很烂的代码；如果你知道“V8 会通过 Hidden Class 优化属性访问”，你会写出更高性能的代码。
- **Debug**：如果你分不清 JS 报错是 `SyntaxError`（规范解析失败）还是 `RuntimeError`（运行时逻辑），你就找不到错误根源。

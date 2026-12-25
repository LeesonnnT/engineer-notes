---
title: "作用域、作用域链与词法环境"
date: 2026-05-08
order: 3
group: ["规范层"]
---

## 作用域、词法环境

作用域（scope）：是一种规则约束，规定变量的访问范围（语言规则，描述能不能访问）变量在 {} 内有效。

词法环境（Lexical Environment）：js 运行时的“变量存储对象”（引擎实现，描述到底访问的是哪一个变量），

用来存变量的“对象 + 外部引用”，引擎在执行代码时创建的一个数据结构

```text
LexicalEnvironment = {
  EnvironmentRecord: {
    a: 1,
    b: 2
  },
  outer: 外层词法环境引用
}
```

```text
{
  let a = 1;
}
```

引擎实际做的事情是：

1.  进入 `{}` 块 
2.  创建一个新的 **词法环境**
3.  把 `a` 存进去 
4.  退出块 → 这个环境可以被销毁（如果没有被引用）

## 作用域类型

1. **全局作用域**

   - 在代码任何地方都可以访问的变量（非严格模式下 `this` → 全局对象）

   ```js
   var a = 10;
   console.log(a); // 全局可访问
   ```
2. **函数作用域**

   - 每个函数都会创建一个私有作用域

   ```js
   function fn() {
     var b = 20;
     console.log(b); // 函数内部可访问
   }
   console.log(b); // ❌ 不能访问
   ```
3. **块级作用域**

   - ES6 引入 `let`、`const` 创建块级作用域

   ```js
   {
     let c = 30;
   }
   console.log(c); // ❌ 不能访问
   ```

## 作用域与词法环境关系

每一个块级作用域，运行时都会对应一个词法环境（不一定是新的，一个块 {} 中 var 声明的变量不会创建新的词法环境，而是对应外部的词法环境）

一个块中，使用 let/const/class 声明会创建一个新的词法环境

```text
let a = 0
{
    let b = 1
    
    {
        let c = 2
        console.log(a, b, c)
    }
}
```

### 作用域

这段代码形成了 **3 层作用域**：

```text
全局作用域
  └── 块作用域1（b）
        └── 块作用域2（c）
```

访问规则是：内层可以访问外层，外层不能访问内层

这就是**作用域做的事：定义访问规则**

### 词法环境

当这段代码运行时，引擎会创建一条**词法环境链**

可以理解成这样一层层对象：

```text
环境3（最内层）
  { c: 2 }
   ↓ outer

环境2
  { b: 1 }
   ↓ outer

环境1（全局）
  { a: 0 }
   ↓ outer

null
```

每个 `{}` + `let/const` → 创建一个词法环境

执行 `console.log(a, b, c)`引擎查找变量的过程是：

**查找 c：当前环境（环境3）找 → 找到 `c = 2`**

**查找 b：当前环境（环境3）找，找不到，去 outer（环境2）找 → 找到 `b = 1`**

**查找 a：环境3，找不到 → 环境2，找不到 → 环境1 → 找到 `a = 0`**

这就是经典的：**作用域链 = 词法环境链**

## 技术交流，分析问题的时候应该使用作用域还是词法环境

日常讨论使用作用域够了  
需要分析，精准定位问题是需要用到词法环境，作用域的概念太粗，在实现层作为分析依据可能支撑点不够

- 作用域（规则层面的限制，简单描述）

  - 日常沟通
  - 教学入门
  - 描述变量可见性
  - 解释 let/const/var 区别（初级）
- 词法环境（底层遵循规则的精确实现）

  - 分析闭包问题
  - 解释 for + let
  - 解释异步回调为什么拿到不同值
  - 深入执行上下文

### 例子

必须使用“词法环境”才能说清

```js
var i= 0;

function foo() {
    console.log(i);
}

function bar() {
    var i = 1;
    foo();
}

bar();

// 输出 0
```

如果说 foo 在全局作用域，能勉强说清，但是不够精确，存在模糊的地方

严谨的说法是：**foo的[[Environment]]指向全局词法环境**

1. 普通沟通

```text
{
    let a = 1;
}
```

说 a 在块级作用域内，外面访问不到。完全够用，是很清晰的

1. 分析 bug/面试/深入理解

```text
for(let i = 0; i < 3; i++){
    setTimeout(() => console.log(i))
}
```

在这个例子中，用块级作用域解释是完全不够的

如果这样说：因为是块级作用域，所以输出 0 1 2。这个**说法不够准确，甚至是错的**

专业的说法是：**每一轮循环创建了新的词法环境，回调函数分别绑定到不同的环境实例**

## 作用域与执行上下文

规范里面的真实结构

执行上下文

```text
Execution Context
 ├── Function
 ├── Realm
 ├── ScriptOrModule
 ├── LexicalEnvironment
 ├── VariableEnvironment
 └── PrivateEnvironment
```

为什么没有 ThisBinding？因为已经不直接放在最外层了，而是放在了 LexicalEnvironment 的 Environment Record 中

```text
 │   Environment Record
 │        ├── bindings
 │        ├── this binding
 │        ├── super
 │        └── new.target
```

```text
[[ThisValue]]
[[ThisBindingStatus]]
[[HomeObject]]
[[NewTarget]]
```

**现代 ECMAScript 规范里，this** 并不是简单写成一个固定字段：`ThisBinding`。而是通过对应的 Environment Record 管理。

早期资料、教程里，经常写：

```text
Execution Context
 ├── LexicalEnvironment
 ├── VariableEnvironment
 └── ThisBinding
```

但现代 ECMAScript（ES2015+）规范里：

`this` 的绑定逻辑被进一步细化。

因为：

-  箭头函数没有自己的 this (this binding)
-  module 的 this 不同 
-  class 的 this 有 TDZ 
-  super 依赖 thisEnvironment 
-  private field 又引入 PrivateEnvironment

于是：**this 不再是简单一个统一字段。**

箭头函数为什么特殊，因为没有自己的 [[ThisValue]]。会向外层 Function Environment Record 查找。所以箭头函数的 this 本质上也是**一种环境链查找。**这也是很多规范算法里会有 `GetThisEnvironment()`，它会沿着 Environment 链找。

LexicalEnvironment

```text
Lexical Environment
 ├── Environment Record
 └── Outer Lexical Environment Reference
```

作用域（Scope）、词法环境（Lexical Environment）、执行上下文（Execution Context）、作用域链（Scope Chain）  
这几个概念放在一起非常容易混淆。他们不是平级关系，应该这样理解--**执行上下文在“运行”代码时，会持有作用域相关的信息。**

也就是说：**作用域决定“能访问谁”，执行上下文决定“当前正在执行谁”**

作用域：变量的可访问范围

```text
function outer() {
  const a = 1

  function inner() {
    console.log(a)
  }
}
```

这段代码中，根据 JS 的词法作用域规则

- `a` 属于 `outer` 的作用域
- `inner` 可以访问 `a`

本质上，**作用域是代码在“定义时”形成的静态结构。**在写代码时就决定了，这叫**词法作用域（Lexical Scope）**

执行上下文：JS 引擎在“执行代码时”创建的运行时环境

包含：

```text
Execution Context
 ├── LexicalEnvironment
 │      ├── EnvironmentRecord
 │      └── Outer
 │
 ├── VariableEnvironment
 │
 └── ThisBinding
```

形成作用域链的结构

```text
LexicalEnvironment
    ↓ Outer
LexicalEnvironment
    ↓ Outer
LexicalEnvironment
```

### 关系、关系图

执行上下文内部持有词法环境

词法环境通过 Outer 形成作用域链

```text
代码定义阶段
─────────────

函数定义
  ↓
确定外层词法作用域
（[[Environment]]）


代码执行阶段
─────────────

函数调用
  ↓
创建执行上下文
  ↓
创建词法环境
  ↓
通过 Outer 形成作用域链
  ↓
变量查找
```

### 代码示例

```text
const globalVar = 'global'

function outer() {
  const outerVar = 'outer'

  function inner() {
    const innerVar = 'inner'

    console.log(globalVar)
    console.log(outerVar)
    console.log(innerVar)
  }

  inner()
}

outer()
```

运行时：

1. 全局执行上下文

创建：

```text
Global Execution Context
```

里面：

```text
LexicalEnvironment:
  globalVar
  outer
```

1. 调用 outer()

创建：

```text
Outer Function Execution Context
```

其中：

```text
LexicalEnvironment:
  outerVar

Outer:
  指向全局词法环境
```

1. 调用 inner()

创建：

```text
Inner Function Execution Context
```

其中：

```text
LexicalEnvironment:
  innerVar

Outer:
  指向 outer 的词法环境
```

于是形成：

```text
inner LE
   ↓
outer LE
   ↓
global LE
```

变量查找：

```text
找 innerVar
→ 当前环境找到

找 outerVar
→ Outer 找到

找 globalVar
→ 再 Outer 找到
```

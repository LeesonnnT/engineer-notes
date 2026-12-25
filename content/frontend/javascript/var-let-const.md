---
title: "var 和 let、const"
date: 2026-05-13
order: 7
group: ["规范层"]
---

let / const 创建块级作用域 ≠ 单纯的别人访问不了

**变量的“可访问范围（作用域边界）被限制在当前代码块 `{}` 内**

## 块级作用域具象化

```js
{
  let a = 10;
  const b = 20;
  var c = 30;
}

console.log(a); // ❌ 报错
console.log(b); // ❌ 报错
console.log(c); // ✅ 30
```

#### 这里发生了什么？

- `{}` 就是一个 **块（block）**
- `let / const` 声明的变量： 

  -  **只存在于这个块内部**
- `var`： 

  -  **无视块，只受函数作用域控制**

## 如何控制

不是“别人不能访问”，而是：**变量根本不在当前作用域链上**

比如：

```text
{
  let a = 10;
}

console.log(a);
```

执行 `console.log(a)` 时：

JS 引擎会沿着**作用域链**找：

```text
当前作用域（全局）
  ↓
没有 a ❌
```

因为 `a` 在另一个块里，它的作用域已经结束了，所以**根本找不到**

## 本质

可以这样理解：**`let / const` = “在当前块里开辟一个独立的小空间”**

```text
if (true) {
  let x = 100;
}
```

这个 `x`：

-  只在 `if {}` 这个“空间”里存在 
-  出了这个块 → **直接销毁（不可访问）**

**作用域 = 变量“在哪些代码中可以被访问”的规则**

不是“别人不能访问”。而是： 

- **哪些代码有资格访问它**
- **哪些代码连“看见它”的机会都没有**

## 关键理解（和 var 的区别）

```js
if (true) {
  var a = 1;
  let b = 2;
}

console.log(a); //  1
console.log(b); //  undefined
```

| 变量类型 | 作用域 |
|-|-|
| var | 函数作用域 |
| let/const | 块级作用域 |

`var` 不认 `{}`，只认函数

## 常见的坑

```text
for (let i = 0; i < 3; i++) {
  setTimeout(() => {
    console.log(i);
  }, 0);
}
// 输出
// 0
// 1
// 2
```

因为每一次循环：

-  都创建了一个新的块作用域 
-  每个 `i` 都是独立的 

如果是 `var`：

```text
for (var i = 0; i < 3; i++) {
  setTimeout(() => {
    console.log(i);
  }, 0);
}
// 输出
// 3
// 3
// 3
```

因为所有回调共享同一个 `i`

## 误区

“var 一定会污染全局作用域”是不准确的

更准确的说法是：**“var 的作用域太宽，容易意外泄露到不该出现的地方”**

### 例子

```text
function test() {
  var a = 10;
}

test();
console.log(a); // 报错
```

这里确实**没有污染全局。**因为 **var 的作用域是“函数作用域”**

也就是说：

- `var a` 属于 `test` 这个函数 
-  函数执行完，外面根本访问不到

### “污染全局”到底是怎么发生的

真正的问题出在这两种情况

#### 在全局直接用 var

```text
var a = 10;
```

这会做两件事：

```text
window.a = 10; // 浏览器环境
```

也就是说：**成为全局对象的属性（window.xxx）**

这才叫“污染全局”

#### var 不认块作用域（核心问题）

```text
if (true) {
  var a = 10;
}

console.log(a); // 10
```

你以为 `a` 在 `{}` 里？

其实不是！等价于：

```text
var a;
if (true) {
  a = 10;
}
```

#### 这才是最危险的点：变量“泄露”出了你以为的作用域

比如：

```text
for (var i = 0; i < 3; i++) {}

console.log(i); // 3
```

你本来只想在循环里用 `i`  
 结果它跑到外面来了

#### let / const 为什么不会这样？

因为它们有一个关键特性：**块级作用域**

```text
if (true) {
  let a = 10;
}

console.log(a); // 报错
```

`a` **被锁死在 {} 内部**

#### let / const 是如何“避免污染”的？

本质是两点：

##### 作用域更小（限制更严格）

- var：函数级（范围大） 
- let/const：块级（范围小） 

范围越小，越不容易“误伤”

##### 不挂到全局对象上（重要但常被忽略）

```js
var a = 1;
let b = 2;

console.log(window.a); // 1
console.log(window.b); // undefined
```

`let / const`：不会成为 `window` 的属性

#### 变量提升对比（核心差异）

var：

```text
console.log(a); // undefined
var a = 10;
```

相当于：

```text
var a;
console.log(a);
a = 10;
```

let / const：

```text
console.log(a); // 报错
let a = 10;
```

存在 **暂时性死区（TDZ）：**声明之前，完全不能用

#### 为什么强烈推荐 let / const？

不是“新语法更高级”，而是它们解决了真实问题

##### 防止变量泄露

```text
if (true) {
  let a = 10;
}
// 外面用不了
```

##### 防止重复声明

```text
let a = 1;
let a = 2; // 报错
```

var：

```text
var a = 1;
var a = 2; // 允许
```

##### 更安全（const）

```text
const PI = 3.14;
// PI = 3; 报错
```

防止误修改

##### 避免经典 bug（循环 + 闭包）

```text
for (let i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0);
}
```

每次一个独立作用域

##### 总结

> **var 的问题不是“污染全局”，而是“作用域太宽 + 行为太宽松”**

> **let / const = 更严格的作用域控制 + 更安全的变量管理**

| 变量 | 本质 |
| --- | --- |
| var | “变量属于函数” |
| let | “变量属于代码块” |
| const | “变量属于代码块 + 不可重新赋值” |

## for (let ...) 会触发一个机制

这是 JS 引擎遵循规范实现的

规范只规定“行为效果”。具体是不是“真的创建对象”，是引擎实现细节（比如 V8 优化可能不会真的创建那么多对象）

也就是说：

-  规范：必须表现出“每次有独立 i” 
-  V8：可能用优化手段（如复用结构、寄存器等）

```text
for(let i = 0; i < 3; i++)
```

每一轮循环会创建一个新的“绑定环境（per-iteration environment）”，专门用于 `let i` 这种变量

### 规范

在 ES 规范里，`for (let ...)` 会触发一个机制：**Per-Iteration Lexical Environment（每次迭代的词法环境）**

```text
for (let i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0);
}
```

在引擎内部接近这样：

```js
// 初始化
let i = 0;

while (i < 3) {
  // 👇 关键点：创建一个新的环境
  let i_copy = i;

  setTimeout(() => console.log(i_copy), 0);

  i++;
}
```

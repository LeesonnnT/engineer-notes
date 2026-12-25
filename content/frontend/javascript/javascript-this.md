---
title: "JS 中的 this"
date: 2026-04-20
order: 6
group: ["规范层"]
---

## JavaScript `this` 与 call/apply/bind 全面总结

## 一、JS 中 `this` 是什么？

1. **本质**

   - `this` 不是普通变量，也不是对象属性。 
   -  它是 **函数调用时自动传入的“隐式参数”**，代表函数的执行上下文。 
   -  可以理解为： 

```text
function fn(this, arg1, arg2) { /* ... */ }
// 只是语法上没有显式写出。
```

1. **存在的历史**

   -  从 JavaScript 诞生（1995，Brendan Eich）就有 `this`。 
   -  设计初衷是为了 **函数可以作为对象的方法运行**，同时又保持函数的独立性。 
2. **作用**

   -  表示函数执行时的“当前对象”或“执行上下文”。 
   -  允许函数访问和操作“调用它的对象”。 
   -  解决函数复用的问题，如果没有 `this`，函数只能绑定固定对象，无法通用。 
3. **特性**

   -  动态绑定：`this` 的值取决于函数调用方式。 
   -  可以被手动控制（call/apply/bind）或通过箭头函数捕获。 
4. **跨语言对比**

| 语言 | this 特性 |
| --- | --- |
| JS | 动态绑定（最灵活，但容易丢） |
| Java | 静态绑定，永远指向当前实例 |
| Python | 没有 this，用显式 self 传参 |
| C++ | 指针类型 this |

## 二、`this` 的动态绑定问题

1. **问题描述**

   -  函数的 `this` 取决于调用方式。 
   -  函数被传递或回调时，原本的调用对象可能丢失。 

```js
const obj = { name: "Alice", say() { console.log(this.name); } };
const f = obj.say;
f(); // this → globalThis，丢失 obj
```

1. **原因**

   -  JS 函数是独立的对象，调用它时没有强绑定对象。 
   -  这种设计保证了函数复用和灵活性，但会导致上下文丢失。 

## 三、`call`、`apply`、`bind` 的存在与作用

1. **出现历史**

   - `call`：JS 1.2\~1.3（1997-1998） 
   - `apply`：稍后引入，解决参数传递数组问题 
   - `bind`：ES5（2009），返回绑定函数 
2. **解决的问题**

   -  提供手段控制 `this`，应对动态绑定带来的上下文丢失。 
   -  使函数复用更灵活。 
3. **使用方式与区别**

| 方法 | 参数方式 | 调用方式 | 特点 | 适用场景 |
| --- | --- | --- | --- | --- |
| call | arg1, arg2... | 立即调用 | 手动指定 this | 借用函数、立即执行 |
| apply | \[arg1, arg2...\] | 立即调用 | 方便传数组 | 处理 arguments 或数组转发 |
| bind | arg1, arg2... | 返回新函数 | 永久绑定 this，不立即执行 | 回调、定时器、函数传递 |

1. **缺点**

   - `bind` 会创建新函数，增加内存占用。 
   - `bind` 绑定不可撤销。 
   -  老旧浏览器不支持 `bind`。 
   -  语法相对繁琐，现代场景中可用箭头函数简化。 

## 四、箭头函数对 this 的改进

1. **特性**

   -  没有自己的 `this`。 
   - `this` 从定义时的外层作用域捕获。 
   -  避免了回调函数中 `this` 丢失的问题。 
2. **示例**

```js
const obj = {
  name: "Alice",
  say() {
    setTimeout(() => {
      console.log(this.name); // 永远是 Alice
    }, 1000);
  }
};
```

1. **替代作用**

   -  很多场景下不再需要 `bind`。 
   -  简化回调和闭包处理 `this` 的问题。 

## 五、JS this 的理解与思考方式

1. **核心思路**

   - **谁调用函数，this 就指向谁**
   -  这句话能帮你理解大部分 this 场景。 
2. **调用方式与 this 对应关系**

| 调用方式 | this 值 |
| --- | --- |
| 普通函数 | 全局对象 / undefined（严格模式） |
| 对象方法 | 当前对象 |
| call/apply | 手动指定对象 |
| bind | 创建时绑定对象 |
| 箭头函数 | 定义时外层作用域的 this |
| 构造函数 new | 新创建实例对象 |

## 六、总结

1. **`this` 的设计目的**

   -  让函数在执行时知道它是为谁服务，支持复用。 
2. **动态绑定问题**

   -  灵活性带来的代价：函数上下文容易丢失。 
3. **解决手段**

   - **call/apply**：立即调用，手动指定。 
   - **bind**：返回绑定函数，适合回调。 
   - **箭头函数**：词法捕获，现代替代方案。 
4. **跨语言对比**

   -  JS 动态绑定，其他语言大多静态或显式。 
5. **思考方式**

   - **每次遇到 this，先问：“谁在调用函数？”**

## 思考

### this上下文是如何丢失的

#### 核心原因

-  JS 中 **this 是函数调用时动态绑定的**，并不是定义时固定。 
-  当函数脱离原本对象去调用时，this 的绑定对象就“丢失”。 

##### 举例 1：函数赋值导致丢失

```js
const obj = {
  name: "Alice",
  say() { console.log(this.name); }
};

const f = obj.say; // 函数脱离对象
f(); // this → globalThis（或 undefined 严格模式）
```

解释：

-  原来 `obj.say()` 时，this → `obj`
-  赋值给 `f` 后，调用 `f()` 时，调用者是全局环境，this → 全局对象 
- **上下文丢失**：原来的 obj 不再是 this 

##### 举例 2：回调函数导致丢失

```text
setTimeout(obj.say, 1000); 
```

-  setTimeout 内部只执行一个函数引用，没有原对象信息 
-  this → 全局对象 
-  原上下文 `obj` 丢失 

##### 举例 3：传入事件回调

```text
button.addEventListener("click", obj.say);
```

-  浏览器在调用回调时，this 默认指向触发事件的元素 
-  原来的 obj 上下文丢失 

#### 本质

> **this 丢失就是“函数原来的调用对象信息没传递”**

-  call / apply / bind / 箭头函数都是 JS 提供的应对手段 
-  bind 可以预先锁定 this 
-  箭头函数捕获外层 this

### 什么时候会用到 this

问题：this 只在函数中存在吗？

**this 的存在范围主要在函数执行上下文中**。 

**全局环境 / 对象方法 / 构造函数 / 箭头函数** 都会用到 this。

#### 函数内部

```text
function fn() {
  console.log(this); 
}
```

this 表示函数执行的上下文对象

#### 对象方法

```js
const obj = { name: "Alice", say() { console.log(this.name); } };
obj.say(); // this → obj
```

#### 构造函数 / 类

```js
function User(name) {
  this.name = name; 
}
const u = new User("Bob");
```

this 指向新创建的实例

#### 箭头函数

```text
const arrow = () => console.log(this);
```

**全局作用域**：

-  严格模式：`this` → undefined 
-  非严格模式：`this` → 全局对象（window / global）

#### 总结

1. **this 丢失的本质**

   -  函数脱离原对象调用 → 原调用者信息丢失 → this 指向全局对象或 undefined。 
2. **this 不只在函数中存在**

   -  对象方法、构造函数、类方法、箭头函数、回调中都会用到。 
   -  箭头函数提供了词法捕获，减少 this 丢失问题。

## 误区

js 的 this 动态绑定是一种语言设计，这种设计带来了一些优点，但是也带来了一些问题，比如说 this 指向混乱，丢失等。call/apply/bind，箭头函数提供了更多的 **控制 this 的手段。**this 指向本来是没有问题的，这是语言设计的特色，只是这种动态绑定的设计可能会导致一些问题。为了解决这些问题，从而引进了更多的特性

### this 为什么是“动态绑定”

JS 的设计是：**this 不是函数的属性，而是“调用时”决定的**

也就是说：

```text
function fn() {
  console.log(this);
}
```

这里的 `this` 在定义时是“未确定的”，只有在调用时才决定

### 本质

你可以把 JS 的函数调用理解成两种底层形式：

#### 普通调用

```text
fn()
// 等价于：
fn.call(globalThis)
```

#### 对象调用

```text
obj.fn()
// 等价于：
fn.call(obj)
```

可以理解为：**所有函数调用，本质都是 call。**语法上只是省略了 call 和 this 的传入（有一套**默认绑定关系**）

### 问题

JS 中函数作为一等公民，可以作为值随意传递，但是 this 不能，在函数传递的过程当中，可能会发生丢失

怎么应对：call/apply/bind，箭头函数

#### 经典的坑

```js
const obj = {
  name: "Alice",
  say() {
    console.log(this.name);
  }
};

setTimeout(obj.say, 1000);
```

输出：`undefined`

因为

```text
setTimeout(obj.say, 1000);
// 本质上在运行时是
const fn = obj.say;
fn(); // this → globalThis 
// 调用者丢了 → this 变了
```

### this 动态绑定导致丢失问题的应对过程

#### 阶段 1：完全动态（原始 JS）

this = 调用时决定

问题：容易丢失

#### 阶段 2：手动控制（call/apply/bind）

给你“控制权”

但成本高

#### 阶段 3：词法 this（箭头函数）

不再动态

直接“继承作用域”

---
title: "编程范式"
date: 2025-07-07
order: 2
---

编程语言js

## 函数式编程(FP)

[网课链接1](https://www.bilibili.com/list/watchlater?oid=356420885&bvid=BV1TX4y1y7Lq&p=4)

[网课链接2](https://www.bilibili.com/video/BV1rC4y1C7z2)

函数式编程把现实世界中的事物和事物之间的联系抽象到程序世界

1. 程序的本质根据输入通过某种运算得到相应的输出
2. 函数式编程中的函数指的不是程序中的函数（方法），而是数学中的映射关系
3. 纯函数（相同的输入始终要得到相同的输出）

   1. 不具备副作用
4. 函数式编程用来描述数据（函数）之间的映射

```bash
//非函数式
let num1 =2
let num2 = 3
let sumsnum1 +num2console.log(sum)I
// 函数式
function add(n1, n2){
  return nl+n2
let sum= add(2,3)
console.log(sum)
```

- 函数式编程不会保留计算中间的结果，所以变量是不可变的(无状态的)
- 可以把一个函数的执行结果交给另一个函数去处理

### 函数是一等公民

1. 函数可以存储在变量中
2. 函数作为参数
3. 函数作为返回值

在 JavaScript 中函数就是一个普通的对象(可以通过 new Function())，我们可以把函数存储到变量/数组中，它还可以作为另一个函数的参数和返回值，甚至我们可以在程序运行的时候通过 new Function('alert(1)')来构造一个新的函数。

### 高阶函数（higher-order function）

高阶函数满足以下任一条件的函数

1. 接收函数作为参数
2. 返回一个新函数

#### 接收函数作为参数

1. forEach
2. map
3. filter
4. every
5. some
6. find/findIndx
7. reduce
8. sort
9. ...

尝试手写这些函数

#### 函数作为返回值的高阶函数

1. jquery中的once函数，给dom元素注册一个事件，事件只执行一次
2. lodash中的once函数，回调函数只执行一次
3. ...

尝试手写这些函数

为什么使用高阶函数

1. 抽象通用问题
2. 屏蔽细节，使编码关注要实现目标

### [回调函数(callback)](https://www.bilibili.com/video/BV1vC411z7rX/)

回调函数是作为参数传递的函数，由接收它的函数（高阶函数）在适当时机调用

```js
function processInput(callback) {
  const input = "Hello";
  callback(input); // 在函数内部调用回调
}
processInput((data) => console.log(data)); // 输出 "Hello"
```

#### 回调函数作用域

回调函数保留定义时的作用域链，这在函数定义时确定

- 如果定义在全局，那么回调函数的只能访问全局变量

```js
const globalVar = "全局变量";
function callback() { 
    console.log(globalVar); // 可访问全局变量
}
function caller(fn) {
    const localVar = "局部变量";
    fn(); // 回调执行时无法访问localVar
}
caller(callback); // 输出"全局变量" ✅
```

- 如果定义在函数内部，那么回调函数可以访问闭包变量，在闭包中找不到则沿着作用域链往上找

```js
function processInput(callback) {
  const input = "Hello";
  callback(input); // 在函数内部调用回调
}
processInput((data) => console.log(data)); // 输出 "Hello"
```

#### 回调函数的this

js中`this`动态绑定，即`this`的值在函数被调用时动态确定，而非函数定义时

##### `this`四大默认绑定规则

###### 默认绑定（独立函数调用）

- 非严格模式：`this`指向全局对象（`window`或`global`）
- 严格模式：`this`为`undefined`

###### 隐式绑定（方法调用）

- 函数作为对象方法调用时，`this`指向该对象
- 隐式丢失：方法赋值给变量后调用，`this`指向全局

###### 显式绑定（强制指定）

- `call()`/`apply()`：立即执行函数并绑定`this`
- `bind()`：返回永久绑定`this`的新函数

###### `new`绑定（构造函数）

使用`new`调用函数时，`this`指向新创建的实例对象

##### 特殊场景与避坑指南

###### 箭头函数的`this`（词法绑定）

- 箭头函数无独立`this`，继承定义时的外层作用域
- 不可修改：`call`/`bind`无法改变箭头函数的`this`

###### 回调函数中的`this`丢失

- 回调函数作为参数传递时，易发生隐式丢失
- 解决方案

  - 箭头函数：继承外层`this`
  - `bind`显式绑定

###### 嵌套函数中的`this`

- 普通函数嵌套时，内层函数`this`默认指向全局
- 解决：内层使用箭头函数或`self = this`

#### 回调函数传参

1. 无闭包

```js
function fn1(f, b) {
    f(b); // 直接调用回调函数f并传递参数b
}

function fn2(a) {
    console.log(a);
}

// 调用方式1：显式传递回调函数和参数
fn1(fn2, 1); // 输出: 1 ✅

// 调用方式2：匿名函数作为回调
fn1(function(a) {
    alert(a);
}, 2); // 弹窗: 2 ✅
```

1. 有闭包

```js
// 定义高阶函数 fn1，接收函数 f 作为参数
function fn1(f) {
    // 返回闭包函数（匿名函数）
    return function(b) {
        f(b);  // 内部函数调用外部传入的 f，并传递参数 b
    };
}

// 定义回调函数 fn2
function fn2(a) {
    console.log(a);  // 打印参数 a
}

// 执行过程：fn1(fn2) 返回闭包函数，闭包函数再调用 (1)
fn1(fn2)(1);  // 输出：1 ✅
```

```js
// 创建日志工具：固化前缀，动态添加日志内容
function createLogger(prefix) {
  return function(...messages) {
    console.log(`[${prefix}]`, ...messages); // 闭包固定prefix，剩余参数传递日志
  };
}
const infoLog = createLogger("INFO");
infoLog("Server started", "Port: 8080"); // 输出: [INFO] Server started Port: 8080
```

```js
function higherOrder(callback) {
  return function(...args) {  // 剩余参数捕获动态参数
    return callback(...args); // 闭包固化callback并传递参数
  };
}
```

### 闭包（Closure）

JavaScript 中的闭包（Closure）是函数与其定义时的词法作用域（lexical environment）的组合，允许内部函数访问外部函数的变量，即使外部函数已执行完毕

> ⚽ 一般来说，在一个函数中定义一个函数，就形成了闭包，内部函数可以访问外部函数的作用域，这时候即使外部函数执行完毕，被闭包引用的变量不会被垃圾回收机制释放

#### 在浏览器环境中理解

```js
function makePower(power) {
  return function (number) {
    return Math.pow(number, power);
  };
}
let power2 = makePower(2);
let power3 = makePower(3);
console.log(power2(4));
console.log(power2(5));
console.log(power3(4));
```

```js
/**
 * 计算不同级别员工的工资
 * 计算公式为：基本工资 + 绩效工资
 */
function makeSalary(base) {
  return function (performance) {
    return base + performance
  }
}
let salaryLevel1 = makeSalary(12000)
let salaryLevel2 = makeSalary(15000)
console.log(salaryLevel1(2000))
console.log(salaryLevel2(3000));
```

### 纯函数

1. 纯函数

   1. 数学中的映射关系
   2. 相同的输入始终要得到相同的输出
   3. lodash 是一个纯函数的功能库，提供了对数组、数字、对象、字符串、函数等操作的一些方法 

   ```js
   let array = [1, 2, 3, 4, 5];
   // 纯函数
   console.log(array.slice(0, 3));
   console.log(array.slice(0, 3));
   console.log(array.slice(0, 3));
   //不纯的函数
   console.log(array.splice(0, 3));
   console.log(array.splice(0, 3));
   console.log(array.splice(0, 3));
   ```
2. 使用纯函数的好处

   1. 可缓存

   ```js
   // 记忆函数
   // const _ = require('lodash')
   function getArea(r) {
       console.log(r)
       return Math.PI * r * r
   }
   // let getAreaWithMemory =getAreamemoize(getArea)
   // console.log(getAreawithMemory(4))
   // console.log(getAreaWithMemory(4))
   // console.log(getAreaWithMemory(4))
   //模拟 memoize 方法的实现
   function memoize(f) {
     let cache = {};
     return function () {
       let key = JSON.stringify(arguments);
       cache[key] = cache[key] || f.apply(f, arguments);
       return cache[key];
     };
   }
   let getAreaWithMemory = memoize(getArea);
   console.log(getAreaWithMemory(4));
   console.log(getAreaWithMemory(4));
   console.log(getAreaWithMemory(4));
   ```

   1. 方便测试
   2. 并行处理
   
      - 在多线程环境下并行操作共享的内存数据很可能会出现意外情况
      - 纯函数不需要访问共享的内存数据，所以在并行环境下可以任意运行纯函数(Web Worker)
3. 副作用

   - 副作用让一个函数变的不纯(如上例)，纯函数的根据相同的输入返回相同的输出，如果函数依赖于外部的状态就无法保证输出相同，就会带来副作用

   ```js
   // 不纯的
   let mini = 18;
   function checkAge(age) {
     return age >= mini;
   }
   //纯的(有硬编码，后续可以通过柯里化解决)
   function checkAge(age) {
     let mini = 18;
     return age >= mini;
   }    
   ```

   - 副作用来源
   
     - 所有的外部交互都有可能代理副作用，副作用也使得方法通用性下降不适合扩展和可重用性，同时副作用会给程序中带来安全隐患给程序带来不确定性，但是副作用不可能完全禁止，尽可能控制它们在可控范围内发生。

### 柯里化（Haskell Brooks Curry）

- 当一个函数有多个参数的时候先传递一部分参数调用它(这部分参数以后永远不变)
- 然后返回一个新的函数接收剩余的参数，返回结果

```js
// // 不纯的
// let mini = 18;
// function checkAge(age) {
//   return age >= mini;
// }
// //纯的(有硬编码,后续可以通过柯里化解决)
// function checkAge(age) {
//   let mini = 18;
//   return age >= mini;
// }

// 硬编码优化为普通的纯函数
// function checkAge(min, age) {
//   return age >= min;
// }
// console.log(checkAge(18, 20));
// console.log(checkAge(18, 24));
// console.log(checkAge(22, 24));

// 硬编码优化为柯里化
function checkAge(min) {
  return function (age) {
    return age >= min;
  };
}
let checkAge18 = checkAge(18);
let checkAge20 = checkAge(20);
console.log(checkAge18(10));
console.log(checkAge18(24));
```

#### 柯里化函数的使用与组合

### 管道

### 函数组合

### 函子

#### Functor

#### MayBe

#### Either

#### IO

#### Task

folktale

#### Monad

### 面试题

1. [柯里化函数变种](https://www.bilibili.com/video/BV11Y41157qK/)（满足柯里化性质的函数）

   ```js
   // 字节
   var foo = function (...args) {
   };
   // 要求实现函数体
   var f1 = foo(1, 2, 3);
   f1.getValue(); // 6
   var f2 = foo(1)(2, 3);
   f2.getValue(); // 6
   var f3 = foo(1)(2)(3)(4);
   f3.getValue(); // 10
   ```
2. 手写函数柯里化（将普通函数柯里化为柯里化函数）

## 面向对象编程(OOP)

### 核心思想

| 核心思想 | 关键概念 | 核心目的 | 典型实现方式 |
| --- | --- | --- | --- |
| 封装 (Encapsulation) | 将数据和操作数据的方法绑定为独立对象<br>隐藏内部实现细节 | 提高安全性、降低模块耦合度<br>增强可维护性 | private/protected修饰属性<br>公共getter/setter方法 |
| 继承 (Inheritance) | 子类复用父类属性和方法<br>建立"is-a"关系（如Dog是Animal） | 代码复用、层次化建模<br>支持功能扩展 | extends关键字继承<br>方法重写(@Override) |
| 多态 (Polymorphism) | 同一接口具有多种实现方式<br>运行时根据对象类型动态调用方法 | 增强系统灵活性<br>简化客户端调用逻辑 | 父类引用指向子类对象<br>接口实现类 |
| 抽象 (Abstraction) | 提取实体核心特征<br>定义行为规范忽略实现细节 | 降低系统复杂度<br>强制实现一致性 | abstract抽象类<br>interface接口 |

### solid 原则

| 设计原则 | 核心思想 |
| --- | --- |
| 单一职责原则 (SRP) | 一个类只负责一个功能领域 |
| 开闭原则 (OCP) | 对扩展开放，对修改关闭 |
| 里氏替换原则 (LSP) | 子类必须能完全替代父类 |
| 接口隔离原则 (ISP) | 客户端不应依赖不需要的接口 |
| 依赖倒置原则 (DIP) | 高层模块依赖抽象而非具体实现 |

## 面向过程编程

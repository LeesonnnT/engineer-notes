---
title: "执行上下文"
date: 2026-05-01
order: 2
group: ["规范层"]
---

**JS 变量如何被创建、查找、访问、保活”的机制链路**

## 执行上下文

Execution Context 代码运行的环境容器

代码执行时不是直接跑，而是要先进入一个执行上下文

执行上下文包含三个核心：

1. 词法环境（Lexical Environment）

   - 存变量、函数声明、块级作用域（let/const）
2. 变量环境（Variable Environment）

   - 主要存 var 声明变量（历史遗留结构）
3. this 绑定

### 执行上下文类型

1. 全局执行上下文（只有一个）
2. 函数执行上下文（每调用一次函数就创建一个）
3. eval（基本不用）

## 作用域（Scope） & 作用域链（Scope Chain）

变量的查找过程

### 作用域：

当前代码可以访问哪些变量的规则集合

一个作用域约等于 JS 引擎实现中的一个词法环境

JS 作用域时 **词法作用域（静态作用域）**：在代码写出来那一刻就决定了，而不是运行时决定

### 作用域链:

访问一个变量时

```text
function A() {
  let x = 1;
  function B() {
    console.log(x);
  }
  B();
}
```

查找路径是

```text
B 的词法环境
   ↓
A 的词法环境
   ↓
全局词法环境
   ↓
undefined / ReferenceError
```

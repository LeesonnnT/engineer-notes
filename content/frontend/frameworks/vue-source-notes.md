---
title: "学习笔记"
date: 2025-07-14
order: 3
group: ["vue","vue源码"]
---

## 响应式

### effect

1. 在 effect 中多次访问 ref 建立多个关联关系

### reactive

1. 同一个对象创建多个响应式的处理
2. 响应式对象再创建响应式对象
3. 两次 set 的值一样的情况的处理
4. ref 响应式放到 reactive 中, 不需要 .value 就能访问值的处理
5. 如果更新 reactive 中的 ref, 修改原始的 ref.value, 如果 newValue 是一个 ref, 那就算了
6. 嵌套对象属性更新的处理

### computed 计算属性

1. computed 比较特殊。既是 sub，也是 dep

![](./images/vue-source-notes-1.png)

1. 过程与 ref 的过程相似
2. 更新计算属性
3. computed 缓存, dirty 标记
4. 访问 computed 时才去更新数据
5. 值不变不通知 effect 更新
6. 

### watch

1. watch 利用调度器实现

   1. 针对 ref 实现
   2. 增加对 reactive 的实现
   3. 针对传入函数
2. 返回 stop 函数
3. 第三个参数 options

   1. immediate, 直接执行 job
   2. once, 只执行一次, 执行一次后调用 stop
   3. deep
   
      1. 递归 getter
      2. 循环引用问题栈溢出, 使用 set 缓存访问过的 value 防止循环引用
      3. 层级 depth
      4. 如果 监听 reactive, 默认为 true, 否则以传入的为主
4. watch 的清理操作

   1. 一般用在取消请求的时候
   2. 数据变了，要发请求，但是数据一直变，频繁发起请求，要把上一次的取消掉
   3. 回调函数的第三个参数 onCleanup

### 数组的响应式

1. length 更新

   1. 通知元素更新
   2. 显式更新 length
   3. 隐式更新 length
   
      1. 如何知道是否隐式更新了 length - 对比前后的 length

## toRef, toRefs, unref, proxyRefs

toRef, toRefs 适用于把响应式对象的属性转换为 ref，比如 vue.use很多地方要求使用 ref。在组合式函数中用的比较多

在setup里面返回响应式对象的属性

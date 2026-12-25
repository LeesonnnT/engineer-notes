---
title: "js 基础及其语言特性"
date: 2026-04-16
order: 9
group: ["规范层"]
---

1. 单线程
2. 异步编程
3. 原型和原型链js 实现继承的核心机制

   1. 原型关系图
   
      - prototype 原型对象，存储构造函数创建的实例共享的方法和属性
      - \_\_proto\_\_ 实例的原型对象，继承原型链上的属性和方法
   
      ![画板](./images/javascript-basics-1.jpg)
   2. 原型链的工作机制
   
      - 最开始在实例自身找
      - 找不到沿着 \_\_proto\_\_ 找到构造函数的原型对象 prototype 上
      - 继续沿着构造函数原型对象的 \_\_proto\_\_ 找到 Obeject.prototype
      - 最后找到 null ，返回 undefined
   3. 操作原型的方式
   
      - 获取原型 Object.getPrototypeof(obj) - obj.\_\_proto\_\_ 已弃用
      - 设置原型
      
        - 动态修改 Object.setPrototypeof(child, parent) // 动态修改
        - const child = Object.create(parent) // 创建时指定
      - 检测原型关系
      
        - parent.isPrototypeof(child) // true
        - child instanceof parent // true
4. 作用域
5. 顺序结构，分支结构，循环遍历
6. 函数二义性
7. 面向对象编程
8. 数据类型
9. 数组

   1. 数组常见操作方法
   

      | 方法 | 修改原数组 | 返回值 | 典型场景 |
      | --- | --- | --- | --- |
      | push/pop | ✅ | 新长度/删除元素 | 栈操作（尾部增删） |
      | unshift/shift | ✅ | 新长度/删除元素 | 队列操作（头部增删） |
      | splice | ✅ | 被删除元素数组 | 任意位置增删改 |
      | map/filter | ❌ | 新数组 | 数据转换与过滤 |
      | reduce | ❌ | 累计值 | 聚合计算（如求和） |
      | slice | ❌ | 新数组（浅拷贝） | 截取子数组 |
      | find/includes | ❌ | 元素/布尔值 | 条件查找 |

   2. 分类整理
   
      - 修改原数组的方法
      

        | 方法 | 功能 | 返回值 | 示例 |
        | --- | --- | --- | --- |
        | push(...items) | 末尾添加元素 | 新数组长度 | \[1,2\].push(3) → \[1,2,3\] 返回 3 |
        | pop() | 删除末尾元素 | 被删除元素 | \[1,2,3\].pop() → \[1,2\] 返回 3 |
        | unshift(...items) | 开头添加元素 | 新数组长度 | \[2,3\].unshift(1) → \[1,2,3\] 返回 3 |
        | shift() | 删除开头元素 | 被删除元素 | \[1,2,3\].shift() → \[2,3\] 返回 1 |
        | splice(start, deleteCount, ...items) | 删除/替换元素 | 被删除元素组成的数组 | \[1,2,3,4\].splice(1,2,'a') → \[1,'a',4\] 返回 \[2,3\] |
        | reverse() | 反转数组顺序 | 反转后的原数组 | \[1,2,3\].reverse() → \[3,2,1\] |
        | sort(\[compareFunction\]) | 排序（默认按Unicode） | 排序后的原数组 | \[3,1,2\].sort((a,b)=>a-b) → \[1,2,3\] |
        | fill(value, start, end) | 填充固定值 | 修改后的原数组 | new Array(3).fill(0) → \[0,0,0\] |

      - 访问与查询方法（不修改原数组）
      

        | 方法 | 功能 | 返回值 | 示例 |
        | --- | --- | --- | --- |
        | concat(...items) | 合并数组 | 新数组 | \[1,2\].concat(\[3,4\]) → \[1,2,3,4\] |
        | slice(start, end) | 截取子数组（浅拷贝） | 新数组 | \[1,2,3\].slice(1) → \[2,3\] |
        | join(separator) | 数组转字符串 | 字符串 | \[1,2,3\].join('-') → "1-2-3" |
        | indexOf(item) | 查找元素首次索引 | 索引或 -1 | \[1,2,2\].indexOf(2) → 1 |
        | lastIndexOf(item) | 查找元素最后一次索引 | 索引或 -1 | \[1,2,2\].lastIndexOf(2) → 2 |
        | includes(item) | 判断是否包含元素 | 布尔值 | \[1,2,3\].includes(2) → true |
        | toString() | 转逗号分隔字符串 | 字符串 | \[1,2,3\].toString() → "1,2,3" |

      - 迭代与转换方法
      

        | 方法 | 功能 | 返回值 | 示例 |
        | --- | --- | --- | --- |
        | forEach(callback) | 遍历元素（无返回值） | undefined | \[1,2,3\].forEach(v => console.log(v)) |
        | map(callback) | 映射新数组 | 新数组 | \[1,2,3\].map(v => v\*2) → \[2,4,6\] |
        | filter(callback) | 过滤符合条件的元素 | 新数组 | \[1,2,3\].filter(v => v>1) → \[2,3\] |
        | reduce(callback, initialValue) | 累计计算为单个值 | 累计结果 | \[1,2,3\].reduce((sum,v) => sum+v, 0) → 6 |
        | flat(depth) | 扁平化嵌套数组 | 新数组 | \[1,\[2\]\].flat() → \[1,2\] |
        | flatMap(callback) | 映射后扁平化 | 新数组 | \[1,2\].flatMap(v => \[v, v\*2\]) → \[1,2,2,4\] |

      - 查找方法
      

        | 方法 | 功能 | 返回值 | 示例 |
        | --- | --- | --- | --- |
        | find(callback) | 返回首个符合条件的元素 | 元素或 undefined | \[1,2,3\].find(v => v>1) → 2 |
        | findIndex(callback) | 返回首个符合条件的索引 | 索引或 -1 | \[1,2,3\].findIndex(v => v>1) → 1 |
        | findLast(callback) | 返回最后一个符合条件的元素（ES2023） | 元素或 undefined | \[1,2,3\].findLast(v => v>1) → 3 |
        | every(callback) | 检查所有元素是否满足条件 | 布尔值 | \[1,2,3\].every(v => v>0) → true |
        | some(callback) | 检查是否有元素满足条件 | 布尔值 | \[1,2,3\].some(v => v>2) → true |

   3. 用例
   
      - [🟠, 🟠, 🟠].push(🟢) → [🟠, 🟠, 🟠, 🟢] \[2,7\](@ref)
      - [🟠, 🟣, 🔴, 🟢].pop() → [🟠, 🟣, 🔴] \[2,7\](@ref)
      - [🟠, 🟠, 🟠].unshift(🟢) → [🟢, 🟠, 🟠, 🟠] \[7\](@ref)
      - [🟠, 🟣, 🔴, 🟢].shift() → [🟣, 🔴, 🟢] \[7\](@ref)
      - splice
      
        ```md
        // 删除：从索引1删除2个元素
        [🐱, 🐶, 🐦, 🐟].splice(1, 2) → [🐱, 🐟] [4](@ref)
        // 插入：索引1处插入🐯和🦁
        [🐱, 🐟].splice(1, 0, '🐯', '🦁') → [🐱, 🐯, 🦁, 🐟] [4](@ref)
        ```
      - [1, 2, 3].map(x => x \* 2) → [2, 4, 6] \[3\](@ref) // 映射新数组
      - [🟠, 🟢, 🟢, 🟠].filter(item => item === 🟢) → [🟢, 🟢] \[7\](@ref) // 过滤符合条件的数组
      - [1, 2, 3].reduce((acc, cur) => acc + cur, 0) → 6 \[3\](@ref)
      - [🟠, 🟣, [🔴, 🟢]].flat() → [🟠, 🟣, 🔴, 🟢] \[7\](@ref) // 扁平化嵌套数组
      - ['a', 'b', 'c'].join('-') → "a-b-c" \[3\](@ref) // 数组转字符串
      - [{id:1}, {id:2}].find(item => item.id === 2) → {id:2} \[3\](@ref) // 返回首个符合条件的元素
      - [🟠, 🟣, 🔴, 🟢].includes(🟣) → true \[7\](@ref) // 检查是否包含元素
      - [1, -2, 3].some(x => x < 0) → true \[3\](@ref) // 是否存在至少一个满足条件的元素
      - [1, 2, 3].every(x => x > 0) → true \[3\](@ref) // 是否所有元素都满足条件
      - [🟠, 🟣, 🔴, 🟢].slice(1, 3) → [🟣, 🔴] \[2,7\](@ref) // 截取子数组 - 浅拷贝
      - [10, 2, 1].sort((a, b) => a - b) → [1, 2, 10] \[4\](@ref) // 排序
      - [1, 2, 3, 4].fill(0, 1, 3) → [1, 0, 0, 4] \[7\](@ref) // 填充数组
10. 对象
11. ESM
12. CJS
13. 闭包
14. 定时器
15. 事件循环

---
title: "前端工程化概览"
date: 2025-07-15
order: 1
---

## 模块化

1. commonjs(cjs服务端)
2. es module(esm浏览器)
3. 其他

## 包管理

1. Npm
2. Pnpm
3. Yarm

## 构建工具

## 脚手架

## 依赖管理

dependencies 和 devDependencies 的区别

| 特性 | dependencies | devDependencies |
| --- | --- | --- |
| 作用环境 | 生产环境（项目运行时必需） | 开发环境（仅开发、测试、构建阶段使用） |
| 安装命令 | npm install &lt;包名> --save | npm install &lt;包名> --save-dev |
| 简写命令 | npm i -S &lt;包名> | npm i -D &lt;包名> |
| 是否打包到生产环境 | ✅ 是 | ❌ 否 |
| 典型示例 | Vue、React、Axios、Express | Webpack、Babel、ESLint、Jest |

dependencies 包含项目在生产环境中运行所必需的依赖。devDependencies 仅用于开发、测试、构建等阶段，与生产代码无关

---
title: "TS"
date: 2026-04-20
order: 1
---

在 node 环境下运行 .ts 文件，方便学习 ts

1. npm install -g typescript ts-node @types/node

   1. `typescript`：提供编译器和类型检查
   2. `ts-node`：动态编译并执行 `.ts` 文件，无需手动编译
   3. `@types/node`：为 Node.js 内置模块（如 `fs`、`path`）提供类型定义，避免 `require is not defined` 等错误
2. `tsconfig.json`（项目根目录）

```json
{
  "compilerOptions": {
    "target": "ESNext",       // 编译目标版本
    "module": "CommonJS",     // 模块系统（Node.js 推荐 CommonJS）
    "esModuleInterop": true,  // 解决 ESM 与 CJS 的互操作
    "strict": true,           // 启用严格类型检查
    "moduleResolution": "node" // 模块解析策略
  },
  "include": ["src/**/*.ts"]  // 指定编译目录
}
```

1. 运行

   1. npx ts-node src/index.ts

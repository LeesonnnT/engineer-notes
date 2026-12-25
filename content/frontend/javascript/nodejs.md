---
title: "nodejs"
date: 2026-05-07
order: 16
group: ["js 运行时"]
---

## path 模块

专门用于处理文件与目录路径的操作，通过标准化方法解决了跨平台兼容性、路径安全和开发效率问题

| 方法 | 解析逻辑 | 示例输入 | 输出 |
| --- | --- | --- | --- |
| path.join() | 从左到右拼接所有片段，保留相对符号（如 ..和 .） | ('a', '../b', 'c') | a/../b/c（相对路径） |
| path.resolve() | 从右向左扫描，遇到绝对路径（如 /或 \`C:\`）时覆盖左侧路径，未遇绝对路径则添加当前目录 | ('a', '/b', 'c') | /b/c（绝对路径） |

## process

nodejs 的一个全局对象，提供与当前进程交互的接口，是 nodejs 与操作系统交互的桥梁

#### 核心功能与属性

1. 进程信息

   - `process.pid`：当前进程的 PID（进程 ID）
   - `process.ppid`：父进程的 PID（Node.js v10+）
   - `process.platform`：操作系统平台（如 `win32`、`linux`、`darwin`）
   - `process.arch`：CPU 架构（如 `x64`、`arm`）
   - `process.uptime()`：进程已运行时间（秒）
2. 环境变量

   - `process.env`：包含环境变量的对象，支持读写（仅影响当前进程）
3. 命令行参数

   - `rocess.argv`：命令行参数数组，索引含义：
   
     - `[0]`：Node.js 可执行文件路径。
     - `[1]`：当前脚本路径。
     - `[2+]`：用户传入参数
4. 工作目录

   - `process.cwd()`：返回当前工作目录。
   - `process.chdir(path)`：切换工作目录（失败则抛出异常）

### 进程控制与信号处理

1. 进程退出

   - `process.exit([code])`：立即退出进程（`0`为正常，非 `0`为异常）
   - `process.exitCode`：设置退出码（进程正常退出时生效）
2. 信号监听

   - `SIGINT`：用户按下 `Ctrl+C`时触发。
   - `SIGTERM`：系统终止请求（如 `kill`命令）
3. 事件处理

   | 事件 | 触发场景 | 用途 |
   | --- | --- | --- |
   | exit | 进程即将退出 | 执行同步清理操作 |
   | uncaughtException | 未捕获异常 | 记录错误并安全退出 |
   | unhandledRejection | 未处理的 Promise 拒绝 | 避免静默失败 |

### 资源监控与性能

1. 内存使用

   - `process.memoryUsage()`：返回内存使用对象：
   
     - `rss`：常驻内存大小。
     - `heapTotal`：V8 堆内存总量。
     - `heapUsed`：V8 堆已用内存
2. CPU 与时间

   - `process.cpuUsage()`：返回 `{ user, system }`（微秒）
   - `process.hrtime()`：高精度计时（用于性能基准测试）

### 输入输出流

- `process.stdin`：标准输入流（可读流）
- `process.stdout`：标准输出流（可写流，比 `console.log`更底层）
- `process.stderr`：标准错误流

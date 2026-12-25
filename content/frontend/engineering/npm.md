---
title: "npm"
date: 2025-07-01
order: 8
---

### npm 命令行参数分类表

| 分类 | 参数 | 简写 | 功能描述 | 示例 |
| --- | --- | --- | --- | --- |
| 依赖管理 | --save | -S | 安装生产依赖（保存到 dependencies） | npm install axios -S |
|  | --save-dev | -D | 安装开发依赖（保存到 devDependencies） | npm install eslint -D |
|  | --save-optional | -O | 安装可选依赖（保存到 optionalDependencies） | npm install fsevents -O |
|  | --save-exact | -E | 精确锁定版本号（禁用 ^ 范围符） | npm install lodash@4.17.21 -E |
|  | --global | -g | 全局安装（常用于命令行工具） | npm install typescript -g |
|  | --force | - | 强制重新安装（覆盖缓存） | npm install --force |
| 项目配置 | --yes | -y | 跳过交互式问答，快速生成 package.json | npm init -y |
|  | --registry | - | 临时切换安装源（默认官方源） | npm install --registry=[https://registry.npmmirror.com](https://registry.npmmirror.com) |
|  | --production | - | 仅安装生产依赖（忽略 devDependencies） | npm install --production |
| 包信息操作 | --depth | - | 控制依赖树显示层级（0 仅显示顶层） | npm list --depth=0 |
|  | --json | - | 以 JSON 格式输出结果（便于脚本解析） | npm outdated --json |
|  | --tag | - | 安装或发布带标签的版本（如测试版 beta） | npm install vue@beta |
| 维护与优化 | --audit | - | 检查依赖的安全漏洞 | npm audit |
|  | --fix | - | 自动修复可解决的安全漏洞（需配合 audit） | npm audit fix |
|  | --ignore-scripts | - | 跳过包中的安装脚本（避免恶意代码） | npm install --ignore-scripts |
|  | --package-lock-only | - | 仅生成/更新 package-lock.json（不实际安装依赖） | npm install --package-lock-only |
| 高级控制 | --dry-run | - | 模拟操作过程（不实际执行） | npm publish --dry-run |
|  | --legacy-peer-deps | - | 绕过 peerDependencies 自动安装（解决版本冲突） | npm install eslint@7 --legacy-peer-deps |

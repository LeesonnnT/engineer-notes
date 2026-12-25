---
title: "IntelliJ-IDEA-快捷键整理"
date: 2026-11-02
order: 3
---

## IntelliJ IDEA 快捷键整理（Windows / macOS）

> 根据[《IntelliJ IDEA 最新、最全快捷键指南（Windows + MacOS 完整版）》](https://blog.csdn.net/qq_45914609/article/details/159418231)整理。
>
> 原文说明：内容基于 IDEA 2024.3.7 和 2025.1.7。实际快捷键可能因 IDEA 版本、Keymap、操作系统及插件配置而不同，可在 **Settings / Preferences → Keymap** 中查询或修改。

### 目录

- [1. 基础编辑](#1-%E5%9F%BA%E7%A1%80%E7%BC%96%E8%BE%91)
- [2. 文本光标导航](#2-%E6%96%87%E6%9C%AC%E5%85%89%E6%A0%87%E5%AF%BC%E8%88%AA)
- [3. 代码折叠](#3-%E4%BB%A3%E7%A0%81%E6%8A%98%E5%8F%A0)
- [4. 文本选择](#4-%E6%96%87%E6%9C%AC%E9%80%89%E6%8B%A9)
- [5. 查找与替换](#5-%E6%9F%A5%E6%89%BE%E4%B8%8E%E6%9B%BF%E6%8D%A2)
- [6. 编码辅助](#6-%E7%BC%96%E7%A0%81%E8%BE%85%E5%8A%A9)

    - [6.1 代码补全](#61-%E4%BB%A3%E7%A0%81%E8%A1%A5%E5%85%A8)
    - [6.2 代码生成与辅助](#62-%E4%BB%A3%E7%A0%81%E7%94%9F%E6%88%90%E4%B8%8E%E8%BE%85%E5%8A%A9)
    - [6.3 代码注释](#63-%E4%BB%A3%E7%A0%81%E6%B3%A8%E9%87%8A)
    - [6.4 代码导航](#64-%E4%BB%A3%E7%A0%81%E5%AF%BC%E8%88%AA)

- [7. 调试](#7-%E8%B0%83%E8%AF%95)
- [8. 重构](#8-%E9%87%8D%E6%9E%84)
- [9. 版本控制（VCS / Git）](#9-%E7%89%88%E6%9C%AC%E6%8E%A7%E5%88%B6vcs--git)
- [10. 工具窗口](#10-%E5%B7%A5%E5%85%B7%E7%AA%97%E5%8F%A3)
- [11. Maven 插件](#11-maven-%E6%8F%92%E4%BB%B6)
- [12. Spring 插件](#12-spring-%E6%8F%92%E4%BB%B6)
- [13. Lombok 插件](#13-lombok-%E6%8F%92%E4%BB%B6)
- [14. 数据库工具](#14-%E6%95%B0%E6%8D%AE%E5%BA%93%E5%B7%A5%E5%85%B7)
- [15. 高级功能](#15-%E9%AB%98%E7%BA%A7%E5%8A%9F%E8%83%BD)
- [16. 系统与 IDE 设置](#16-%E7%B3%BB%E7%BB%9F%E4%B8%8E-ide-%E8%AE%BE%E7%BD%AE)
- [17. 学习与使用建议](#17-%E5%AD%A6%E4%B9%A0%E4%B8%8E%E4%BD%BF%E7%94%A8%E5%BB%BA%E8%AE%AE)

### 1. 基础编辑

| 操作 | Windows | macOS | 说明 |
| --- | --- | --- | --- |
| 剪切 | `Ctrl + X` | `Cmd + X` | 剪切选中内容；无选区时剪切当前行 |
| 复制 | `Ctrl + C` | `Cmd + C` | 复制选中内容；无选区时复制当前行 |
| 粘贴 | `Ctrl + V` | `Cmd + V` | 粘贴剪贴板内容 |
| 粘贴为纯文本 | `Ctrl + Alt + Shift + V` | `Cmd + Option + Shift + V` | 去除格式后粘贴 |
| **从历史记录粘贴** | **Ctrl + Shift + V** | **Cmd + Shift + V** | **选择历史剪贴内容** |
| **复制路径** | **`Ctrl + Shift + C`** | **`Cmd + Shift + C`** | **复制文件或目录路径** |
| 复制引用 | `Ctrl + Alt + Shift + C` | `Cmd + Option + Shift + C` | 复制代码元素引用 |
| 保存所有文件 | `Ctrl + S` | `Cmd + S` | 保存当前所有修改 |
| 撤销 | `Ctrl + Z` | `Cmd + Z` | 撤销最近操作 |
| 重做 | `Ctrl + Shift + Z` | `Cmd + Shift + Z` | 恢复已撤销的操作 |
| 缩进选区 | `Tab` | `Tab` | 增加缩进 |
| 取消缩进 | `Shift + Tab` | `Shift + Tab` | 减少缩进 |
| 自动缩进行 | `Ctrl + Alt + I` | `Cmd + I` | 自动调整代码缩进 |
| **在当前行后开始新行** | **`Shift + Enter`** | **`Shift + Enter`** | **在当前行后创建新行** |
| **在当前行前开始新行** | **`Ctrl + Alt + Enter`** | **`Cmd + Option + Enter`** | **在当前行前插入空行** |
| **删除行** | **`Ctrl + Y`** | **`Cmd + Backspace`** | **删除当前行或选中行** |
| 合并行 | `Ctrl + Shift + J` | `Ctrl + Shift + J` | 合并相邻行 |
| **复制行或选中内容** | **`Ctrl + D`** | **`Cmd + D`** | **快速复制代码行或选区** |
| **切换大小写** | **`Ctrl + Shift + U`** | **`Cmd + Shift + U`** | **转换选中内容的大小写** |

### 2. 文本光标导航

| 操作 | Windows | macOS |
| --- | --- | --- |
| 移动到前一个单词 | `Ctrl + ←` | `Option + ←` |
| 移动到下一个单词 | `Ctrl + →` | `Option + →` |
| 移动到行首 | `Home` | `Cmd + ←` |
| 移动到行尾 | `End` | `Cmd + →` |
| **移动到匹配的大括号** | **`Ctrl + Shift + M`** | **`Ctrl + M`** |
| 移动到代码块起始位置 | `Ctrl + [` | `Cmd + Option + [` |
| 移动到代码块末尾 | `Ctrl + ]` | `Cmd + Option + ]` |
| **移动到下一个方法** | **`Alt + ↓`** | **`Alt + ↓`** |
| **移动到上一个方法** | **`Alt + ↑`** | **`Alt + ↑`** |
| 移动到页面顶部 | `Ctrl + PgUp` | `Cmd + PgUp` |
| 移动到页面底部 | `Ctrl + PgDn` | `Cmd + PgDn` |
| 向上翻页 | `PgUp` | `PgUp` |
| 向下翻页 | `PgDn` | `PgDn` |
| 移动到文件开头 | `Ctrl + Home` | `Cmd + Home` |
| 移动到文件末尾 | `Ctrl + End` | `Cmd + End` |

### 3. 代码折叠

| 操作 | Windows | macOS | 说明 |
| --- | --- | --- | --- |
| 展开 | `Ctrl + NumPad +` | `Cmd + NumPad +` | 展开折叠的代码块 |
| 折叠 | `Ctrl + NumPad -` | `Cmd + NumPad -` | 折叠代码块 |
| 递归展开 | `Ctrl + Alt + NumPad +` | `Cmd + Option + NumPad +` | 展开所有子代码块 |
| 递归折叠 | `Ctrl + Alt + NumPad -` | `Cmd + Option + NumPad -` | 折叠所有子代码块 |
| 全部展开 | `Ctrl + Shift + NumPad +` | `Cmd + Shift + NumPad +` | 展开所有折叠代码 |
| 全部折叠 | `Ctrl + Shift + NumPad -` | `Cmd + Shift + NumPad -` | 折叠所有可折叠代码 |
| 折叠选区 | `Ctrl + .` | `Cmd + .` | 折叠选中的代码块 |

> `NumPad` 表示数字小键盘。

### 4. 文本选择

#### 4.1 基础选择

| 操作 | Windows | macOS | 说明 |
| --- | --- | --- | --- |
| 全选 | `Ctrl + A` | `Cmd + A` | 选择全部内容 |
| 扩展选择 | `Ctrl + W` | `Option + ↑` | 逐步扩大选择范围 |
| 缩小选择 | `Ctrl + Shift + W` | `Option + ↓` | 逐步缩小选择范围 |

#### 4.2 高级选择

| 操作 | Windows | macOS |
| --- | --- | --- |
| 移动到前一个单词并选择 | `Ctrl + Shift + ←` | `Option + Shift + ←` |
| 移动到下一个单词并选择 | `Ctrl + Shift + →` | `Option + Shift + →` |
| 移动到行首并选择 | `Shift + Home` | `Cmd + Shift + ←` |
| 移动到行尾并选择 | `Shift + End` | `Cmd + Shift + →` |
| **移动到代码块开头并选中** | **`Ctrl + Shift + [`** | **`Cmd + Option + Shift + [`** |
| **移动到代码块末尾并选中** | **`Ctrl + Shift + ]`** | **`Cmd + Option + Shift + ]`** |
| 向上选择 | `Shift + ↑` | `Shift + ↑` |
| 向下选择 | `Shift + ↓` | `Shift + ↓` |

### 5. 查找与替换

#### 5.1 基础查找与替换

| 操作 | Windows | macOS | 说明 |
| --- | --- | --- | --- |
| **查找** | **`Ctrl + F`** | **`Cmd + F`** | **在当前文件中查找** |
| **替换** | **`Ctrl + R`** | **`Cmd + R`** | **在当前文件中替换** |
| **全局查找** | **`Ctrl + Shift + F`** | **`Cmd + Shift + F`** | **在整个项目中查找** |
| **全局替换** | **`Ctrl + Shift + R`** | **`Cmd + Shift + R`** | **在整个项目中替换** |
| **查找下一个** | **`F3`** | **`F3`** | **查找下一个匹配项** |
| **查找上一个** | **`Shift + F3`** | **`Shift + F3`** | **查找上一个匹配项** |
| **全局搜索（万能搜索）** | **双击 `Shift`** | **双击 `Shift`** | **搜索文件、操作、设置等内容** |

#### 5.2 高级查找

| 操作 | Windows | macOS | 说明 |
| --- | --- | --- | --- |
| **查找操作** | **`Ctrl + Shift + A`** | **`Cmd + Shift + A`** | **搜索 IDE 操作** |
| **查找类** | **`Ctrl + N`** | **原文未列出** | **按类名查找** |
| **查找文件** | **`Ctrl + Shift + N`** | **`Cmd + Shift + O`** | **按文件名查找** |
| **查找符号** | **`Ctrl + Alt + Shift + N`** | **`Cmd + Option + O`** | **按符号名查找** |
| **跳转到行** | **`Ctrl + G`** | **`Cmd + G`** | **跳转到指定行号** |

### 6. 编码辅助

#### 6.1 代码补全

| 操作 | Windows | macOS | 说明 |
| --- | --- | --- | --- |
| 基本补全 | `Ctrl + Space` | `Ctrl + Space` | 显示基础代码补全建议 |
| 智能／类型匹配补全 | `Ctrl + Shift + Space` | `Ctrl + Shift + Space` | 根据上下文及匹配类型补全 |
| 第二基本补全 | `Ctrl + Alt + Space` | `Ctrl + Alt + Space` | 显示更多补全选项 |
| 完成当前语句 | `Ctrl + Shift + Enter` | `Cmd + Shift + Enter` | 自动补全语句结尾 |
| AI 助手代码补全 | `Alt + \` | `Option + \` | 使用 AI 助手完成代码 |
| AI 助手生成代码 | `Ctrl + \` | `Cmd + \` | 使用 AI 助手生成代码 |

#### 6.2 代码生成与辅助

| 操作 | Windows | macOS | 说明 |
| --- | --- | --- | --- |
| 生成代码 | `Alt + Insert` | `Cmd + N` | 生成构造方法、Getter、Setter 等代码结构 |
| 用代码结构包围 | `Ctrl + Alt + T` | `Ctrl + Alt + T` | 用 `if-else`、`try-catch` 等包围代码 |
| 参数信息 | `Ctrl + P` | `Ctrl + P` | 显示方法参数信息 |
| 快速文档 | `Ctrl + Q` | `Ctrl + Q` | 显示代码元素文档 |
| 格式化代码 | `Ctrl + Alt + L` | `Cmd + Option + L` | 格式化当前代码 |

#### 6.3 代码注释

| 操作 | Windows | macOS |
| --- | --- | --- |
| 行注释 | `Ctrl + /` | `Cmd + /` |
| 块注释 | `Ctrl + Shift + /` | `Cmd + Option + /` |

#### 6.4 代码导航

| 操作 | Windows | macOS | 说明 |
| --- | --- | --- | --- |
| **下一个方法** | **`Alt + ↓`** | **`Alt + ↓`** | **移动到下一个方法** |
| **上一个方法** | **`Alt + ↑`** | **`Alt + ↑`** | **移动到上一个方法** |
| 最近文件 | `Ctrl + E` | `Cmd + E` | 显示最近打开的文件列表 |
| **最近更改** | **`Alt + Shift + C`** | **`Cmd + Option + C`** | **显示最近更改的文件** |
| **最后编辑位置** | **`Ctrl + Shift + Backspace`** | **`Cmd + Shift + Backspace`** | **跳转到最后编辑位置** |
| 后退 | `Ctrl + Alt + ←` | `Cmd + Option + ←` | 导航历史后退 |
| 前进 | `Ctrl + Alt + →` | `Cmd + Option + →` | 导航历史前进 |

### 7. 调试

#### 7.1 断点操作

| 操作 | Windows | macOS | 说明 |
| --- | --- | --- | --- |
| **切换行断点** | **`Ctrl + F8`** | **`Cmd + F8`** | **设置或取消行断点** |
| **切换临时断点** | **`Ctrl + Alt + Shift + F8`** | **`Cmd + Option + Shift + F8`** | **设置临时断点** |
| **查看断点** | **`Ctrl + Shift + F8`** | **`Cmd + Shift + F8`** | **打开断点管理窗口** |
| 编辑断点 | `Ctrl + Shift + F8` | `Cmd + Shift + F8` | 编辑断点属性 |

#### 7.2 调试控制

| **操作** | **Windows** | **macOS** | **说明** |
| --- | --- | --- | --- |
| **单步跳过** | **`F8`** | **`F8`** | **执行当前行，不进入方法** |
| **强制步过** | **`Alt + Shift + F8`** | **`Option + Shift + F8`** | **强制单步跳过** |
| **单步跳入** | **`F7`** | **`F7`** | **进入方法内部** |
| **智能步入** | **`Shift + F7`** | **`Shift + F7`** | **智能选择要进入的方法** |
| **强制步入** | **`Alt + Shift + F7`** | **`Option + Shift + F7`** | **强制进入方法** |
| **步出** | **`Shift + F8`** | **`Shift + F8`** | **从当前方法中跳出** |
| **运行到光标处** | **`Alt + F9`** | **`Option + F9`** | **运行到光标位置** |
| **强制运行到光标处** | **`Ctrl + Alt + F9`** | **`Cmd + Option + F9`** | **强制运行到光标位置** |
| **显示执行点** | **`Alt + F10`** | **`Option + F10`** | **显示当前执行位置** |

#### 7.3 调试相关窗口

| 操作 | Windows | macOS |
| --- | --- | --- |
| 显示运行窗口 | `Alt + 4` | `Option + 4` |
| 显示调试窗口 | `Alt + 5` | `Option + 5` |
| 显示服务窗口 | `Alt + 8` | `Option + 8` |

#### 7.4 表达式求值

| 操作 | 快捷键 | 说明 |
| --- | --- | --- |
| 求值表达式 | `Alt + F8` | 计算表达式值 |
| 快速求值表达式 | `Ctrl + Alt + F8` | 快速计算表达式 |

### 8. 重构

#### 8.1 通用重构

| 操作 | Windows | macOS | 说明 |
| --- | --- | --- | --- |
| 重构菜单 | `Ctrl + Alt + Shift + T` | `Ctrl + Alt + Shift + T` | 显示重构菜单 |
| **重命名** | **`Shift + F6`** | **`Shift + F6`** | **重命名变量、方法、类等** |
| **更改签名** | **`Ctrl + F6`** | **`Cmd + F6`** | **修改方法签名** |
| **内联** | **`Ctrl + Alt + N`** | **`Cmd + Option + N`** | **内联变量或方法** |
| 移动 | `F6` | `F6` | 移动代码元素 |

#### 8.2 提取重构

| **操作** | **Windows** | **macOS** | **说明** |
| --- | --- | --- | --- |
| **提取方法** | **`Ctrl + Alt + M`** | **`Cmd + Option + M`** | **将代码提取为方法** |
| **引入字段** | **`Ctrl + Alt + F`** | **`Cmd + Option + F`** | **引入类字段** |
| **引入参数** | **`Ctrl + Alt + P`** | **`Cmd + Option + P`** | **引入方法参数** |
| **引入变量** | **`Ctrl + Alt + V`** | **`Cmd + Option + V`** | **引入局部变量** |
| **提取常量** | **`Ctrl + Alt + C`** | **`Cmd + Option + C`** | **将表达式提取为常量** |

#### 8.3 其他重构

| 操作 | 快捷键 | 说明 |
| --- | --- | --- |
| 安全删除 | `Alt + Delete` | 安全删除代码元素 |

### 9. 版本控制（VCS / Git）

#### 9.1 Git 基础操作

| 操作 | Windows | macOS | 说明 |
| --- | --- | --- | --- |
| 提交 | `Ctrl + K` | `Cmd + K` | 打开提交对话框 |
| 推送 | `Ctrl + Shift + K` | `Cmd + Shift + K` | 推送代码到远程仓库 |
| 更新项目 | `Ctrl + T` | `Cmd + T` | 拉取更新 |
| 显示版本控制窗口 | `Alt + 9` | `Cmd + 9` | 打开 Git 工具窗口 |
| 显示提交窗口 | `Alt + 0` | `Cmd + 0` | 打开提交历史窗口 |
| 版本控制操作菜单 | ``Alt + ` `` | ``Cmd + ` `` | 显示 VCS 操作菜单 |

#### 9.2 更改导航

| 操作 | Windows | macOS |
| --- | --- | --- |
| 下一个更改 | `Ctrl + Alt + Shift + ↓` | `Ctrl + Option + Shift + ↓` |
| 上一个更改 | `Ctrl + Alt + Shift + ↑` | `Ctrl + Option + Shift + ↑` |

#### 9.3 差异查看

| **操作** | **Windows** | **macOS** | **说明** |
| --- | --- | --- | --- |
| **显示差异** | **`Ctrl + D`** | **`Cmd + D`** | **查看文件差异** |
| **下一个差异** | **`F7`** | **`F7`** | **跳转到下一个差异** |
| **上一个差异** | **`Shift + F7`** | **`Shift + F7`** | **跳转到上一个差异** |
| **接受左侧** | **`Ctrl + Alt + R`** | **`Cmd + Ctrl + →`** | **接受左侧更改** |
| **接受右侧** | **`Ctrl + Alt + A`** | **`Cmd + Ctrl + ←`** | **接受右侧更改** |

> `Ctrl + D`、`F7` 等快捷键在不同上下文中可能执行不同操作。

### 10. 工具窗口

#### 10.1 显示工具窗口

| 工具窗口 | Windows | macOS | 说明 |
| --- | --- | --- | --- |
| 项目 | `Alt + 1` | `Cmd + 1` | 显示项目结构 |
| 书签 | `Alt + 2` | `Cmd + 2` | 显示书签列表 |
| 收藏栏切换 | 原文未列出 | `Cmd + Option + D` | 显示或隐藏收藏栏 |
| 查找 | `Alt + 3` | `Cmd + 3` | 显示查找结果 |
| 运行 | `Alt + 4` | `Cmd + 4` | 显示运行结果 |
| 调试 | `Alt + 5` | `Cmd + 5` | 显示调试信息 |
| 问题 | `Alt + 6` | `Cmd + 6` | 显示代码问题 |
| 结构 | `Alt + 7` | `Cmd + 7` | 显示代码结构 |
| 服务 | `Alt + 8` | `Cmd + 8` | 显示服务工具 |
| 版本控制 | `Alt + 9` | `Cmd + 9` | 显示 Git 操作 |
| 提交 | `Alt + 0` | `Cmd + 0` | 显示提交历史 |
| 终端 | `Alt + F12` | `Option + F12` | 打开终端 |

#### 10.2 窗口操作

| 操作 | Windows | macOS | 说明 |
| --- | --- | --- | --- |
| 隐藏活动工具窗口 | `Shift + Esc` | `Shift + Esc` | 隐藏当前工具窗口 |
| 隐藏所有工具窗口 | `Ctrl + Shift + F12` | `Cmd + Shift + F12` | 隐藏所有工具窗口 |
| 跳转到最后一个工具窗口 | `F12` | `F12` | 切换到最近使用的工具窗口 |

### 11. Maven 插件

| 操作 | Windows | macOS | 说明 |
| --- | --- | --- | --- |
| **加载 Maven 更改** | **`Ctrl + Shift + O`** | **`Cmd + Shift + O`** | **重新加载 Maven 配置** |
| **添加依赖（在 `pom.xml` 中）** | **`Alt + Insert`** | **`Cmd + N`** | **快速添加 Maven 依赖** |
| 运行 Maven 命令 | 双击 `Ctrl` | 双击 `Cmd` | 通过 Run Anything 运行 |
| 查看依赖图谱 | `Ctrl + Alt + Shift + U` | `Cmd + Option + Shift + U` | 显示项目依赖关系图 |

### 12. Spring 插件

| 操作 | 快捷键 | 说明 |
| --- | --- | --- |
| 打开 Spring 助手 | `Alt + Insert` | 在 `pom.xml` 中添加 Spring Boot 启动器 |
| 热部署更新 | `Ctrl + F10` | 快速重新部署应用 |

### 13. Lombok 插件

Lombok 主要通过注解自动生成代码，无需额外快捷键。

| **注解** | **功能** |
| --- | --- |
| **`@Data`** | **自动生成 Getter、Setter、`equals()`、`hashCode()`、`toString()` 等方法** |
| **`@Getter`** | **生成属性的 Getter 方法** |
| **`@Setter`** | **生成属性的 Setter 方法** |
| **`@AllArgsConstructor`** | **生成全参构造方法** |
| **`@NoArgsConstructor`** | **生成无参构造方法** |

### 14. 数据库工具

#### 14.1 数据库连接操作

| **操作** | **Windows** | **macOS** | **说明** |
| --- | --- | --- | --- |
| **刷新** | **`Ctrl + F5`** | **`Cmd + F5`** | **刷新数据库连接** |
| **关闭连接** | **`Ctrl + F2`** | **`Cmd + F2`** | **关闭数据库连接** |
| **跳转到查询控制台** | **`Ctrl + Shift + F6`** | **`Cmd + Shift + F6`** | **跳转到 SQL 编辑器** |

#### 14.2 SQL 执行操作

| 操作 | Windows | macOS | 说明 |
| --- | --- | --- | --- |
| 执行 SQL | `Ctrl + Enter` | `Cmd + Enter` | 执行选中的 SQL 语句 |
| 打开新控制台 | `Ctrl + Shift + Q` | `Cmd + Shift + L` | 打开新的数据库控制台 |
| 格式化 SQL | `Ctrl + Alt + L` | `Cmd + Option + L` | 格式化 SQL 代码 |
| 查看表结构 | `Ctrl + Q` | `Cmd + Q` | 查看表结构详情 |

### 15. 高级功能

#### 15.1 AI 助手

| 操作 | Windows | macOS | 说明 |
| --- | --- | --- | --- |
| AI 代码补全 | `Alt + \` | `Option + \` | 触发 AI 代码补全 |
| AI 代码生成 | `Ctrl + \` | `Cmd + \` | 让 AI 生成代码片段 |

> 原文说明这些 AI 助手快捷键从 IDEA 2025.1 起列入；实际可用性取决于 AI 助手插件及功能配置。

#### 15.2 多行编辑

| 操作 | Windows | macOS | 说明 |
| --- | --- | --- | --- |
| 添加／删除文本光标 | `Alt + Shift + Click` | `Alt + Shift + Click` | 在多个位置添加光标 |
| 切换列选择模式 | `Alt + Shift + Insert` | `Alt + Shift + Insert` | 进入或退出列选择模式 |
| 克隆光标到上方 | 双击 `Ctrl` 后按 `↑` | 双击 `Cmd` 后按 `↑` | 在上方克隆光标 |
| 克隆光标到下方 | 双击 `Ctrl` 后按 `↓` | 双击 `Cmd` 后按 `↓` | 在下方克隆光标 |
| 为每行添加光标 | `Alt + Shift + G` | `Alt + Shift + G` | 为选区每行添加光标 |

#### 15.3 代码分析

| 操作 | 快捷键 | 说明 |
| --- | --- | --- |
| 显示意图操作 | `Alt + Enter` | 显示代码修复和优化选项 |
| 错误描述 | `Ctrl + F1` | 显示错误详细信息 |
| 下一个高亮错误 | `F2` | 跳转到下一个错误 |
| 上一个高亮错误 | `Shift + F2` | 跳转到上一个错误 |
| 按名称运行检查 | `Ctrl + Alt + Shift + I` | 运行指定代码检查 |

### 16. 系统与 IDE 设置

#### 16.1 系统集成快捷键

| 操作 | Windows | macOS | 说明 |
| --- | --- | --- | --- |
| 打开设置 | `Ctrl + Alt + S` | `Cmd + ,` | 打开 IDE 设置 |
| 打开项目结构 | `Ctrl + Alt + Shift + S` | `Cmd + ;` | 打开项目结构设置 |
| 全屏模式 | `Ctrl + Shift + F12` | `Cmd + Shift + F12` | 切换全屏模式 |

#### 16.2 平台差异

**Windows：**

- 主要使用 `Ctrl` 作为修饰键。
- 菜单操作通常使用 `Alt` 激活。
- 功能键 `F1`～`F12` 通常可直接使用。

**macOS：**

- 通常使用 `Cmd` 替代 Windows 的 `Ctrl`。
- 通常使用 `Option` 替代 Windows 的 `Alt`。
- 部分特殊导航操作使用 `Control`。
- 部分功能键操作可能需要配合 `Fn`。

### 17. 学习与使用建议

#### 17.1 分层学习

**基础层（必学）**

- 文本编辑：`Ctrl + S`（保存）、`Ctrl + C / V / X`（复制／粘贴／剪切）。
- 代码导航：`Ctrl + N`（查找类）、`Ctrl + Shift + N`（查找文件）。
- 代码补全：`Ctrl + Space`（基础补全）、`Ctrl + Shift + Space`（智能补全）。
- 调试基础：`F8`（单步跳过）、`F7`（单步跳入）、`Ctrl + F8`（断点）。

**进阶层（常用）**

- 重构：`Shift + F6`（重命名）、`Ctrl + Alt + M`（提取方法）。
- 版本控制：`Ctrl + K`（提交）、`Ctrl + T`（更新）、`Alt + 9`（Git 窗口）。
- 查找替换：双击 `Shift`（全局搜索）、`Ctrl + Shift + F`（项目查找）。
- 代码生成：`Alt + Insert`（生成代码）、`Ctrl + Alt + T`（包围代码）。

**专家层（高级）**

- 多行编辑：`Alt + Shift + Click`（多光标）、`Ctrl + W`（扩展选择）。
- 高级调试：`Alt + F8`（表达式求值）、`Shift + F8`（步出）。
- 插件集成：学习 Maven、Git、Spring 等相关快捷键。
- 自定义操作：通过 `Ctrl + Shift + A` 查找并执行操作。

> 本小节示例以 Windows 快捷键为主；macOS 对应按键请参阅前文表格。

#### 17.2 高效使用技巧

1. **万能搜索**：双击 `Shift`，搜索文件、操作、设置、插件等内容。
2. **上下文操作**：在代码问题或优化点按 `Alt + Enter`，查看可执行操作。
3. **安全重构**：通过 `Ctrl + Alt + Shift + T` 打开重构菜单。
4. **最近文件**：通过 `Ctrl + E` 快速切换最近打开的文件。
5. **代码格式化**：通过 `Ctrl + Alt + L` 统一代码风格。

#### 17.3 插件快捷键管理

- 优先学习 Maven、Git、Spring 等官方插件的快捷键。
- 必要时查阅插件官网提供的快捷键说明。
- 通过 **Settings / Preferences → Keymap** 自定义常用操作。
- 插件快捷键与 IDEA 原生快捷键冲突时，可根据使用频率调整映射。

#### 17.4 版本更新注意事项

- 新版本通常保持快捷键向后兼容，但可能增加新功能快捷键。
- 更新后可查看官方更新日志，了解新增或变更的快捷键。
- 部分第三方插件可能需要更新，才能适配新版 IDEA。

---
title: "认识工程目录"
date: 2026-10-23
order: 2
group: ["java 框架 spring boot"]
---

以云见 server 为例

可以把这个项目的目录理解成三层：

**第一层分“工程模块”，第二层分“源码、配置、测试”，第三层分“业务和代码职责”。**

你现在看到的目录很多，是因为这三层一起展示了。我们把它们拆开看。

## ① 最外层：每个模块负责一块能力

你截图里的这些，是 Maven 工程模块：

```text
data-portal-server                   整个后端项目
├── chancemate-admin                程序入口、大量管理端接口
├── chancemate-system               用户、角色、菜单、字典
├── chancemate-biz                  平台业务
├── chancemate-ai                    AI 能力
├── chancemate-bill                  计费相关能力
├── chancemate-framework             安全、数据库等框架配置
├── chancemate-common                公共对象、工具、注解
├── chancemate-quartz                定时任务
├── chancemate-generator             代码生成
├── chancemate-clickhouse            ClickHouse 数据库集成
└── chancemate-clickhouse-mybatis     ClickHouse 的 MyBatis 适配
```

**模块可以理解为一个大项目里的不同“分区”。**

每个模块通常都有自己的 `pom.xml`，声明它的名称、依赖哪些库、依赖哪些其他模块。

注意，**文件放在哪个模块，不是只看它属于哪一层。** 例如：

```text
字典接口 Controller → admin 模块
字典业务 Service    → system 模块
字典数据库 Mapper   → system 模块
```

这就是为什么实现一个功能时，可能会切换几个目录。

当前数字员工模块也有自己的 `controller`，所以不能把所有接口都去 `admin` 里找。

## ② 进入一个模块：先认识固定骨架

以你正在看的 `chancemate-admin` 为例：

```text
chancemate-admin
├── src                         开发者编写的内容
│   ├── main                    正式运行需要的内容
│   │   ├── java                Java 源代码
│   │   └── resources           配置、资源文件
│   └── test                    测试代码和测试资源
├── target                      编译、打包生成的内容
└── pom.xml                     这个模块的 Maven 配置
```

先记住这张表就够了：

| 目录／文件 | 里面是什么 | 平时会不会改 |
| --- | --- | --- |
| src/main/java | .java 源文件 | 写功能时经常改 |
| src/main/resources | 配置、SQL 映射、国际化资源等 | 根据需求修改 |
| src/test/java | 自动化测试代码 | 写测试时修改 |
| target | 编译后的 .class、打包后的 .jar 等 | 通常不手动修改 |
| pom.xml | 依赖、构建配置 | 增加依赖等场景才修改 |

**你要新建 Java 类，就进入 `src/main/java`。**

## ③ Java 目录里：`com.chancemate` 是什么

继续展开：

```text
src/main/java
└── com
    └── chancemate
        └── web
            └── controller
                └── system
                    └── SysDictTypeController.java
```

这一长串叫作 **包路径**。Java 用包来组织代码、区分同名的类。

可以分段理解：

```text
com.chancemate       项目的基础包名
web                 Web 相关代码
controller          处理接口请求的代码
system              系统管理这一类接口
```

文件开头的：

```text
package com.chancemate.web.controller.system;
```

就是在声明：“这个文件属于这个包。”

IDEA 有时会把目录合并显示：

```text
com.chancemate.web.controller
```

它依然代表多层目录，只是显示时压缩了。

## ④ 业务代码按职责划分：重点认识这些目录

当前 `chancemate-system` 里的结构比较适合学习：

```text
chancemate-system/src/main/java/com/chancemate/system
├── domain                  数据对象
├── enums                   枚举
├── mapper                  数据库访问接口
└── service                 业务接口
    └── impl                业务接口的实现
```

这些名字大多是**工程命名约定**，并不是 Java 强制要求。

| 目录 | 负责什么 | 常见文件名 |
| --- | --- | --- |
| controller | 接收 HTTP 请求、调用业务、返回结果 | XxxController.java |
| service | 声明业务可以做什么 | IXxxService.java 或 XxxService.java |
| service/impl | 编写具体业务处理 | XxxServiceImpl.java |
| mapper | 声明数据库操作 | XxxMapper.java |
| domain | 保存、传递业务数据 | SysDictType.java |
| domain/dto | 接收某个操作的输入数据 | CreateXxxDTO.java |
| domain/vo | 表达需要返回的数据 | XxxVO.java |
| config | 配置 Spring 或其他框架能力 | XxxConfig.java |
| utils / util | 可复用的工具方法 | XxxUtils.java |
| enums | 一组固定选项，例如状态 | XxxStatus.java |

其中 `domain/dto`、`domain/vo` 是常见划分，并非每个模块都齐全。

拿“查询字典列表”来说：

```text
Controller：用户请求查字典
     ↓
Service：组织查询业务
     ↓
Mapper：调用数据库查询
     ↓
数据库：返回记录
     ↓
Domain 对象：装载查询结果
```

## ⑤ `resources` 里为什么还有 XML

Java 文件不包含项目的全部内容。有些配置和 SQL 放在资源目录中。

例如当前字典查询的两个文件：

```text
java/.../mapper/SysDictTypeMapper.java
                  ↓ 对应
resources/mapper/system/SysDictTypeMapper.xml
```

前者声明：

```text
有一个“查询字典列表”的方法。
```

后者定义：

```text
这个方法具体执行哪段 SQL。
```

当前 `admin` 的资源目录中还有：

```text
resources
├── application.yml         Spring Boot 应用配置
├── logback-spring.xml      日志配置
├── i18n                    国际化资源
├── mybatis                 MyBatis 相关资源
└── ...
```

**文件扩展名也能帮你快速判断用途：**

| 扩展名 | 通常是什么 |
| --- | --- |
| .java | Java 源码，可以定义类、接口、枚举、注解 |
| .xml | Maven 配置、MyBatis SQL 映射等 |
| .yml / .yaml | 应用配置 |
| .properties | 键值形式的配置或国际化文本 |
| .sql | 建表、修改表、初始化数据等 SQL 脚本 |
| .md | 项目说明、开发规范、设计文档 |
| .class | Java 编译后的文件 |
| .jar | Java 打包产物，可以包含代码和资源 |

## ⑥ 截图中其他目录，先怎样分类

| 目录 | 用途 |
| --- | --- |
| .idea | IDEA 的项目设置 |
| .agents、.codex、.rudder | 开发工具、Agent 或工程治理相关内容 |
| docs | 项目文档 |
| sql | 数据库脚本 |
| scripts | 开发、维护等脚本 |
| deploy | 部署相关文件 |
| logs | 运行日志 |

你现在学习接口开发，**优先看 `chancemate-admin/src/main/java` 和 `chancemate-system/src/main`**，其他目录等用到时再看。

## ⑦ 在 IDEA 里怎样查看会更清楚

先按 `Alt + 1` 打开左侧项目窗口，然后：

1. 左上角视图选择 **Project（项目）**，按实际目录查看。
2. 每次只展开一个模块，例如 `chancemate-admin`。
3. 如果 `com.chancemate` 连在一起让你困惑，可以在项目窗口的显示选项里查找 **Compact Middle Packages／压缩中间包**，取消后再看。

找已知文件时，不需要一层层翻：

```text
Ctrl + Shift + N
```

输入 `SysDictTypeController.java`，就能直接定位。

你现在可以先在 IDEA 里找到这三个位置：

```text
chancemate-admin → src → main → java         写 Java 代码

chancemate-admin → src → main → resources    看应用配置

chancemate-system → src → main → java        看系统业务代码
```

先能区分这三个位置，再继续找 `controller`、`service`、`mapper`，目录就会逐渐清楚。

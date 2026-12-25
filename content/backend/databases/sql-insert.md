---
title: "添加数据"
date: 2026-08-25
order: 13
group: ["关系型数据库","MySQL数据库","SQL 语言","DML-数据操作语言"]
---

## 添加数据（INSERT）

1. 选择插入

```text
INSERT INTO 表名(列名1, 列名2,...) VALUE(值1,值2,...)
```

示例：

向 departments 表中添加一条数据，部门名称为 market, 工作地点 ID 为 1

```text
insert into departments(department_name, location_id)
values("market", 1)
```

1. 完全插入

```text
INSER INTO 表名 VALUE(值1, 值2,...)
```

> 🏖️ 注意
>
> 如果主键是自动增长，需要使用 default 或者 null 或者 0 占位

示例一：

向 departments 表中添加一条数据，部门名称为 development，工作地点 ID 为 2。使用 default 占位

```text
insert into departments values(default, "development", 2);
```

示例二：

向 departments 表中添加一条数据，部门名称为 human，工作地点 ID 为 3。使用 null 占位

```text
insert into departments values(null, "human ", 2);
```

实例三：

向 departments 表中添加一条数据，部门名称为 tecching，工作地点 ID 为 4。使用 0 占位

```text
insert into departments values(0, "tecching", 4);
```

参考：[MySQL 入门课程](https://www.bilibili.com/video/BV1wa15BoEDQ)

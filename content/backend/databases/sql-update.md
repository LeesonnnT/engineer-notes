---
title: "更新数据（UPDATE）"
date: 2026-08-22
order: 14
group: ["关系型数据库","MySQL数据库","SQL 语言","DML-数据操作语言"]
---

UPDATE 表名 SET 列名=值，列名=值 WHERE 条件

更新语句中一定要给定更新条件，否则表中的所有数据都会被更新

示例：更新 emp3 表中 I'd 为 1 的数据，添加 address 为 Beijing

update emp3 set address = "Beijing" where emp_Id = 1

参考：[MySQL 入门课程](https://www.bilibili.com/video/BV1wa15BoEDQ)

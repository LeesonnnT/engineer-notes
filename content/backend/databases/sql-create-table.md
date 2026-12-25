---
title: "创建表与删除表"
date: 2026-12-14
order: 10
group: ["关系型数据库","MySQL数据库","SQL 语言","DDL-数据定义语言"]
---

```sql
CREATE TABLE IF NOT EXISTS store (                              -- ① 表头（建表动作 + 表名）
    id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '门店ID',  -- ② 列定义（字段名 + 类型 + 列级约束 + 列注释）
    tenant_id  BIGINT UNSIGNED NOT NULL COMMENT '所属租户ID',
    ...
    PRIMARY KEY (id),                                           -- ③ 表级约束与索引
    UNIQUE KEY uk_tenant_store_code (tenant_id, store_code),
    KEY idx_tenant_status (tenant_id, status),
    CONSTRAINT fk_store_tenant FOREIGN KEY (tenant_id) REFERENCES tenant (id)
) ENGINE = InnoDB                                               -- ④ 表选项（存储引擎、字符集、排序规则、表注释）
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '门店表';
```

**表级约束与索引：**

包括：**主键** `PRIMARY KEY`、**唯一键** `UNIQUE KEY`、**普通索引** `KEY`、**外键** `FOREIGN KEY`。

---
title: "MySQL 索引优化与 EXPLAIN 执行计划全解析（MySQL 8.4 版）"
date: 2026-12-24
order: 29
group: ["关系型数据库","进阶"]
aka: [EXPLAIN]
needs:
  - 查询优化器：EXPLAIN 显示的就是优化器选出来的查法
  - 聚簇索引与回表：看懂 Extra 里的覆盖索引，要先知道回表
---

## 一、什么是 EXPLAIN？为什么大多用来优化 SELECT？

### 什么是 EXPLAIN？

`EXPLAIN` 是 MySQL 提供的**诊断辅助类关键字（Utility Statement）**，本身不属于 DDL / DML / DQL / DCL / TCL 中的任何一种，核心作用是**查看 MySQL** [**查询优化器**](./query-optimizer.md)**为某条 SQL 生成的执行计划（Execution Plan）**。

在 `SELECT`、`UPDATE`、`DELETE`、`INSERT`、`REPLACE` 这 5 类操作数据行的语句前加上 `EXPLAIN` 后，MySQL **不会真正执行数据读写**（不会返回业务结果，也不会实际修改或删除数据），而是基于表结构、索引定义和统计信息，在毫秒级返回优化器计划采用的“执行路线图”——包括是否命中索引、命中哪个索引、访问类型（如全表扫描还是索引查找）、预估扫描行数，以及是否需要回表、临时表或额外排序等关键信息。

> 注：MySQL 8.0.18+ 还提供 `EXPLAIN ANALYZE`，它仅支持 `SELECT`（及 `TABLE`），且**会真正执行查询**以统计实际耗时与真实行数；线上大表需谨慎使用，不可与“只预估、不执行”的普通 `EXPLAIN` 混淆。

### 为什么实践中大多用它来优化 SELECT？

虽然 `EXPLAIN` 并不局限于 `SELECT`，但实际调优经验里 90% 以上都围绕 `SELECT` 展开，原因主要有两点：

1. **业务天然“读多写少”**：大多数线上系统的数据库流量中，80%～95% 都是查询请求，[慢查询](./mysql-slow-query.md)瓶颈也主要集中在 `SELECT` 上。
2. **`SELECT` 的执行路径最复杂**：普通写入往往路径单一，而 `SELECT` 经常涉及多表 `JOIN`、子查询、`ORDER BY`、`GROUP BY`、深分页与模糊查询，最容易出现索引失效、回表过重或选错执行计划的问题。

不过要记住：**学会用 `EXPLAIN` 优化 `SELECT`，本质上也就掌握了 `UPDATE` 和 `DELETE` 的优化。** 因为 `UPDATE ... WHERE ...` 和 `DELETE ... WHERE ...` 第一步同样是按 `WHERE` 条件查找目标行，遵循完全相同的索引规则——而且在生产环境执行 `UPDATE` / `DELETE` 前先跑一遍 `EXPLAIN` 甚至更有“保命”价值：既能提前发现 `WHERE` 条件遗漏导致的误改误删，也能防止未走索引触发 InnoDB 扫描全表加锁而拖垮业务。

### 前置概念：聚簇索引、二级索引与回表

在 InnoDB 存储引擎中，可以把一张数据表理解为一本按主键 `id` 顺序编排的厚书：

- **聚簇索引（主键索引）**：相当于**书的正文**，叶子节点直接存放每一行的完整字段数据。
- **二级索引（普通索引 / 唯一索引 / 联合索引）**：相当于**书前的目录**，叶子节点只存放「索引列的值 + 对应的主键值（页码）」，体积远小于正文。
- **全表扫描**：不查目录，从第一页正文顺序翻到最后一页。
- **回表**：先通过二级索引找到目标主键值，再根据主键值回到聚簇索引中读取整行数据。
- **覆盖索引**：`SELECT` 所需的全部列都已包含在二级索引中（含叶子节点自带的主键 `id`），无需回表即可直接返回结果。

## 二、EXPLAIN 12 个输出字段全解析

执行 `EXPLAIN SELECT ...` 会返回以下 12 列：

| 列名 | 核心含义 |
|-|-|
| `id` | 查询执行序列号 |
| `select_type` | 查询类型 |
| `table` | 当前步骤访问的表、别名或临时结果集 |
| `partitions` | 命中的分区（非分区表为 `NULL`） |
| `type` | 访问类型（查找数据的方式） |
| `possible_keys` | 优化器认为可能用到的候选索引 |
| `key` | 实际选用的索引（`NULL` 表示未走索引） |
| `key_len` | 实际使用的索引字节长度 |
| `ref` | 与索引列进行比较的常量或上游表字段 |
| `rows` | 预估需要扫描的行数 |
| `filtered` | 按表条件过滤后剩余行数的估算百分比 |
| `Extra` | 额外执行信息（覆盖索引、回表、排序、临时表等） |

### 1. `id`（执行顺序）

- **`id` 相同**：按结果行**从上到下**依次执行（多表连接时，上面的表为驱动表）。
- **`id` 不同**：**数值越大越先执行**（常见于嵌套子查询，内层先执行）。
- **`id` 为 `NULL`**：最后执行（如 `UNION` 合并结果集）。

### 2. `select_type`（查询类型）

- `SIMPLE`：简单查询，不含子查询或 `UNION`。
- `PRIMARY`：包含子查询或 `UNION` 时最外层的主查询。
- `SUBQUERY`：`SELECT` 或 `WHERE` 中的独立子查询（仅计算一次）。
- `DEPENDENT SUBQUERY`：依赖外层结果的相关子查询（外层每行可能触发一次，性能风险高）。
- `DERIVED`：`FROM` 子句里生成的派生临时表。
- `UNION` / `UNION RESULT`：`UNION` 中第二个及之后的查询 / 最终合并去重的结果集。
- `MATERIALIZED`：优化器将子查询物化为临时表再进行关联。

### 3. `table` & `partitions`

- `table`：展示当前步骤访问的真实表名、别名，或是 `<derivedN>`（派生表）、`<unionM,N>`（合并集）。
- `partitions`：仅在分区表场景下有值，用于确认分区裁剪是否生效；普通表为 `NULL`。

### 4. `type`（访问类型 —— 核心性能标尺）

常见访问级别按性能从**最好到最差**排序：

**`system` > `const` > `eq_ref` > `ref` > `range` > `index` > `ALL`**

- **`system`**：表里只有 1 行记录（`const` 的特例）。
- **`const`**：通过**主键或唯一索引**做等值匹配，最多命中 1 行，速度最快。
- **`eq_ref`**：多表连接中，被驱动表通过主键或非空唯一索引精确匹配 1 行，是连接查询的理想状态。
- **`ref`**：普通非唯一索引等值匹配，或联合索引最左前缀等值匹配，可能返回多行。
- **`range`**：利用索引做范围扫描（如 `BETWEEN`、`>`、`<`、`IN`、右模糊 `LIKE 'abc%'`）。
- **`index`**：遍历整棵二级索引树（虽通常比全表小，但大表仍需优化）。
- **`ALL`**：全表扫描（遍历聚簇索引所有数据页），大表必须重点优化。

> **实战基线**：线上高频查询尽量优化到 `const` / `eq_ref` / `ref`，底线一般应达到 `range`，重点消灭大表上的 `ALL` 和 `index`。

### 5. `possible_keys` & `key`

- `possible_keys`：理论上能匹配 `WHERE` / `JOIN` 条件的候选索引。
- `key`：优化器综合成本后**实际选用**的索引。若 `possible_keys` 有值但 `key` 为 `NULL`，通常说明表数据量极小、条件命中比例过高（全表扫描成本更低），或发生了索引失效。

### 6. `key_len`（判断联合索引命中深度）

表示本次查询实际用到了索引里的多少字节。在精准命中的前提下越短越好；核心用途是**反推联合索引究竟用到了前几列**。

常见字段字节计算规则（`utf8mb4` 下每字符最多按 4 字节计算）：

- `TINYINT`：1 字节；`INT`：4 字节；`BIGINT`：8 字节
- `DATE`：3 字节；`DATETIME`：5 字节（`DATETIME(3)` 额外 +2 字节，共 7 字节）
- `CHAR(n)`：`n × 4` 字节
- `VARCHAR(n)`：`n × 4 + 2` 字节（额外 2 字节记录变长长度）
- **允许为 `NULL` 的列额外 `+ 1` 字节**（`NOT NULL` 列不加）

> **实战算例（以 `db_ops_lab.product` 表为例）**：
> 
> 1. 联合索引 `idx_tenant_store_status (tenant_id, store_id, status)`（三列均为 `NOT NULL`）：      
> 
>    - 仅命中 `tenant_id` → `key_len = 8`
>    - 命中 `(tenant_id, store_id)` → `key_len = 8 + 8 = 16`
>    - 三列全命中 → `key_len = 8 + 8 + 1 = 17`
> 2. 唯一索引 `uk_store_sku_code (tenant_id, store_id, sku_code VARCHAR(64))`（三列均为 `NOT NULL`）：      
> 
>    - 三列全命中 → `key_len = 8 + 8 + (64 × 4 + 2) = 274`

### 7. `ref`、`rows`、`filtered`

- **`ref`**：显示与 `key` 索引做等值比较的常量（`const`）或上游表关联列（如 `db_ops_lab.store.id`）。
- **`rows`**：优化器根据表统计信息**估算**需要扫描的行数，越小越好。（大批量写入后应执行 `ANALYZE TABLE` 刷新统计信息，防止估算失真。）
- **`filtered`**：按表条件进一步过滤后，剩余数据占 `rows` 的估算百分比（`0 ~ 100`）。该值不可脱离 `rows` 单独评估（例如不带 `WHERE` 全表扫描时 `filtered` 同样为 `100`）；在多表 `JOIN` 中，**`rows × filtered%`** 决定了传给下一张表的估算行数。

### 8. `Extra`（额外关键信号）

- **`Using index`**：命中**覆盖索引**，查询所需的所有列都在索引树中，无需回表。
- **空白 / `NULL`**：走了二级索引且 `WHERE` 条件已在索引层匹配完成，但未出现 `Using index` 时，说明**仍需回表**去聚簇索引读取完整行（如 `SELECT *`）。
- **`Using index condition`**：启用了**索引下推（ICP）**，在存储引擎层提前过滤联合索引中的其他条件，减少回表次数。
- **`Using where`**：存储引擎返回行后，由 Server 层再按 `WHERE` 条件过滤；本身属于中性提示，需结合 `type` 与 `rows` 综合评估。
- **`Using join buffer (hash join)`**：MySQL 8.0.20+ 在被驱动表缺少合适连接索引时采用 **Hash Join**（取代旧版的 Block Nested Loop）；虽优于旧算法，大表关联仍建议为连接列建立索引。
- **`Using filesort`**：无法借助索引有序性完成 `ORDER BY`，需在内存或磁盘执行额外排序，大结果集下开销高。
- **`Using temporary`**：执行 `GROUP BY`、`DISTINCT` 或复杂排序时创建了内部临时表，数据量大时开销显著，优先优化。

## 三、实战排查步骤与 MySQL 8.x 进阶工具

### 日常慢 SQL 5 步诊断顺序

1. 看 **`type`** 和 **`key`**：确认是否出现 `ALL` / `index`，是否命中预期索引。
2. 看 **`rows`**（多表结合 `filtered`）：确认预估扫描行数是否在合理范围。
3. 看 **`key_len`**：确认联合索引是否用到预期列数，排查中途断裂。
4. 看 **`Extra`**：检查是否存在 `Using filesort` / `Using temporary`，评估能否通过覆盖索引消除回表。
5. 看底层改写：在 `EXPLAIN` 后紧跟一句 **`SHOW WARNINGS;`**，查看优化器重写后的等价 SQL。

### MySQL 8.0 / 8.4 进阶分析语句

- **`EXPLAIN FORMAT=TREE SELECT ...`**：以树形结构直观呈现真实执行顺序与预估成本，适合分析多表连接和嵌套查询。
- **`EXPLAIN ANALYZE SELECT ...`**（MySQL 8.0.18+）：真正执行查询，在树形执行计划中输出**实际耗时（ms）**与**实际扫描行数**，用于验证优化器预估是否偏离现实（仅支持 `SELECT` / `TABLE`，线上大表慎用）。

## 四、索引优化落地核心原则

1. **两条优化主线**：改写 SQL 使查询条件贴合现有索引，或为高频 `WHERE` / `JOIN` / `ORDER BY` 列建立合理的联合索引。
2. **避开经典索引失效场景**（以 `idx_tenant_store_status (tenant_id, store_id, status)` 为例）：     

   - **遵守最左前缀原则**：`WHERE tenant_id = 1 AND store_id = 1` 可命中索引；跳过前导列直接 `WHERE status = 0` 会退化为全表扫描。
   - **不在索引列上套函数或算术运算**：如 `WHERE tenant_id + 1 = 2`、`WHERE DATE(created_at) = '2026-12-15'` 会导致索引失效。
   - **避免隐式类型转换**：字符串索引列（如 `sku_code`）查询条件务必加引号。
   - **避免前导模糊匹配**：`LIKE '%关键词'` 无法走 B+ 树索引，右模糊 `LIKE '关键词%'` 可走 `range` 扫描。
   - **按需指定查询列**：避免无意义的 `SELECT *`，争取命中覆盖索引减少回表。
3. **验证闭环**：每次改写 SQL 或新增索引后，必须重新执行 `EXPLAIN` 对比前后的 `type`、`key_len`、`rows` 与 `Extra`，用执行计划数据确认优化生效。

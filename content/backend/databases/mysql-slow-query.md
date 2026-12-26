---
title: "MySQL 慢查询（Slow Query）深度解析与治理指南（MySQL 8.4 版）"
date: 2026-12-15
order: 31
group: ["关系型数据库","进阶","相关概念"]
aka: [慢查询]
needs:
  - EXPLAIN：找到慢 SQL 之后，用它看问题出在哪
---

## 一、什么是慢查询？

**慢查询（Slow Query）** 是指执行耗时超过预设阈值（`long_query_time`）的 SQL 语句。

- **不止是 `SELECT`**：虽然习惯称为“慢查询”，但执行超时的 `UPDATE`、`DELETE`、`INSERT`、`REPLACE` 等数据操作语句同样会被记录。
- **阈值由业务决定**：MySQL 默认的 `long_query_time` 为 `10` 秒，对绝大多数线上业务而言过于宽松；生产环境通常设置为 `0.5`～`1` 秒，核心高并发接口可进一步收紧至 `0.1`～`0.2` 秒（支持微秒级小数）。

## 二、慢查询的 4 层底层本质

“执行时间长”只是表象。真正理解慢查询，需要穿透耗时数字，看清其背后的系统资源消耗与并发影响：

### 物理本质：单次 SQL 消耗了不成比例的系统资源

数据库底层可被一条低效 SQL 耗尽的核心物理资源有 4 类：

- **I/O 与 Buffer Pool 污染**：InnoDB 以 **16KB 数据页** 为单位读写。全表扫描或大量随机回表不仅触发高磁盘 I/O，更会将大量冷数据页加载进内存缓冲池（Buffer Pool），把高频热数据挤出内存，连累全库其他正常 SQL 一起变慢。
- **CPU 算力耗尽**：扫描数十万行后在 Server 层逐行 `WHERE` 过滤、对字段执行函数/正则运算、内存排序等，会迅速打满数据库 CPU。
- **内存溢出落盘**：大结果集排序（`Using filesort`）或分组去重（`Using temporary`）超出 `sort_buffer_size` / `tmp_table_size` 时，MySQL 被迫创建磁盘临时表或执行磁盘外部归并排序，耗时从毫秒级恶化至秒级。
- **并发连接与锁放大**：慢 SQL 长期占用连接线程不释放；若为慢 `UPDATE` / `DELETE` 且未命中索引，还会长时间持有大范围行锁或间隙锁，导致后续毫秒级快请求大量阻塞排队，耗光连接池并引发系统雪崩。

### 效率本质：核心指标是「扫描返回比」

相比单看耗时，更能反映 SQL 质量的是 **`Rows_examined / Rows_sent`**（底层扫描行数与实际返回行数的比值）：

- 返回 10 行、扫描 10 行（`1 : 1`）：精准命中索引。
- 返回 10 行、扫描 200,000 行（`20,000 : 1`）：存在海量无效扫描。

即便数据恰好全在内存里、测试环境下只跑了几十毫秒，其时间复杂度仍是 `O(N)`；一旦数据量或并发增长，必然演变为线上性能事故。

### 生产本质：累计耗时（`单次耗时 × QPS`）比单条最慢更致命

排查慢查询不能只盯“单条耗时 Top 1”，更要盯 **「总耗时占比 Top 1」**：

- 后台每天执行 1 次、耗时 5 秒的报表 SQL：全天仅消耗 5 秒算力，影响极小。
- 高频接口中单次仅耗时 **50 毫秒（0.05 秒）** 的 SQL：虽未触发 `1` 秒慢日志阈值，但若每秒调用 **400 次（400 QPS）**，每秒累计消耗 `0.05 × 400 = 20` 个线程秒，足以打满一台 16 核数据库服务器。

因此生产治理必须按 **SQL 模板（Digest）聚合后的总耗时占比** 排序，优先优化累计资源消耗最高的语句。

### 机制盲区：慢查询阈值不计入等锁时间

在 MySQL 内部判定机制中，判断一条 SQL 是否写入慢查询日志时，比对的是 **净执行时间（总耗时扣除获取初始锁的等待时间）** 是否大于 `long_query_time`：

- **后果**：若一条本身仅需 2 毫秒的 `UPDATE` 被其他未提交事务阻塞等锁 15 秒，业务侧感知为“卡顿 15 秒”，但该语句**可能根本不会出现在慢查询日志中**。
- **排查原则**：线上遇到“接口变慢”，必须先分清两种成因：      

  - **算得慢**（扫太多、无索引、外排、临时表）→ 查慢查询日志、`performance_schema` 与 `EXPLAIN`。
  - **被堵得慢**（等行锁、间隙锁、表锁、MDL 元数据锁）→ 查 `SHOW PROCESSLIST`、`information_schema.innodb_trx`、`performance_schema.data_lock_waits`。

## 三、MySQL 慢查询日志（Slow Query Log）机制与配置

MySQL 内置慢查询日志用于自动采集超时 SQL，默认处于关闭状态（`slow_query_log = OFF`）。

### 核心配置参数（MySQL 8.4）

| 参数名 | 默认值 | 含义与生产建议 |
| --- | --- | --- |
| slow\_query\_log | OFF | 总开关；建议开启（ON）以便持续观测 |
| slow\_query\_log\_file | &lt;datadir>/&lt;host>-slow.log | 慢查询日志文件路径 |
| long\_query\_time | 10 | 慢查询判定阈值（秒，支持小数如 0.5） |
| log\_output | FILE | 输出目标：FILE（推荐，性能开销低）或 TABLE（写入 mysql.slow\_log） |
| log\_queries\_not\_using\_indexes | OFF | 是否记录未使用索引的查询；测试环境适合开启，线上慎开（防日志暴涨） |
| log\_throttle\_queries\_not\_using\_indexes | 0 | 开启上一项时，限制每分钟最多记录多少条无索引查询（0 为不限流，线上若开启务必设限流值） |
| min\_examined\_row\_limit | 0 | 仅记录扫描行数不少于该值的慢查询，可过滤极小表的噪音 |
| log\_slow\_admin\_statements | OFF | 是否记录耗时的管理语句（如 ALTER TABLE、ANALYZE TABLE） |
| log\_slow\_extra | OFF | MySQL 8.0.14+ 新增；开启后在 FILE 日志中补充错误码、临时表数、排序行数、发送字节数等扩展指标 |

> **动态修改注意事项**：在线执行 `SET GLOBAL long_query_time = 0.5;` 后，该变更**仅对新建立的连接生效**，已存在的旧连接仍沿用修改前的会话阈值，需重连或同时调整会话变量；如需重启持久化，必须同步写入 `my.ini` / `my.cnf`。

### 配置文件示例（`my.ini` / `my.cnf`）

```text
[mysqld]
slow_query_log = ON
slow_query_log_file = D:/workspace/projects/db-ops-lab-teaching/data/mysql/slow-query.log
long_query_time = 0.5
log_slow_extra = ON
```

### 慢日志条目关键字段解读

慢查询日志中每条记录的核心诊断字段如下：

- **`Time` / `User@Host`**：触发时间与来源账号/主机（定位哪个业务服务发出）。
- **`Query_time`**：SQL 总执行耗时（秒）。
- **`Lock_time`**：等待获取锁的耗时（秒）。
- **`Rows_sent`**：返回给客户端的行数。
- **`Rows_examined`**：存储引擎与 Server 层累计扫描的行数（重点与 `Rows_sent` 对比）。
- **SQL 原文**：触发慢日志的完整语句。

## 四、慢查询分析工具与常用定位手段

面对成千上万行慢日志，不建议人工肉眼翻找，应按 SQL 模板（去掉具体参数值后的规范化语句）聚合分析：

### 日志聚合工具

- **`mysqldumpslow`**（MySQL 自带）：适合快速按总耗时（`-s t`）、平均耗时（`-s at`）、扫描行数（`-s r`）或出现次数（`-s c`）取 Top N。   
- bash

```text
# 按总耗时排序，查看 Top 10 慢 SQL 模板
mysqldumpslow -s t -t 10 /path/to/slow-query.log
```

- **`pt-query-digest`**（Percona Toolkit，业界标准）：能输出极详尽的报告，包含总耗时占比、P95/P99 延迟、扫描行数分布、锁等待占比与典型样例 SQL。

### 实时聚合视图（无需翻日志文件）

在 MySQL 8.x 中，可直接查询 `performance_schema.events_statements_summary_by_digest`，**连未触发 `long_query_time` 的高频亚秒级 SQL 也能一并抓出**：

```text
SELECT
    SCHEMA_NAME                                AS db_name,
    DIGEST_TEXT                                AS sql_template,
    COUNT_STAR                                 AS exec_cnt,
    ROUND(SUM_TIMER_WAIT / 1e12, 3)            AS total_sec,
    ROUND(AVG_TIMER_WAIT / 1e9, 2)             AS avg_ms,
    SUM_ROWS_EXAMINED                          AS total_rows_examined,
    SUM_ROWS_SENT                              AS total_rows_sent
FROM performance_schema.events_statements_summary_by_digest
WHERE SCHEMA_NAME = 'db_ops_lab'
ORDER BY SUM_TIMER_WAIT DESC
LIMIT 10;
```

## 五、慢查询完整治理闭环

1. **采集与聚合**：开启慢查询日志，结合 `performance_schema` 按**累计总耗时占比**与**高扫描返回比**筛选出 Top 问题模板。
2. **区分病因**：先确认是**自身执行慢**（计算/扫描重）还是**被锁阻塞慢**（核查 `Lock_time`、活跃事务与锁等待）。
3. **执行计划诊断**：使用 `EXPLAIN`（及必要时的 `EXPLAIN FORMAT=TREE` / `EXPLAIN ANALYZE`）定位全表扫描、索引失效、联合索引截断、回表过重、外部排序或临时表问题。
4. **针对性治理**：      

   - **SQL 层面**：消除索引失效写法、避免无意义 `SELECT *`、改写深分页与低效子查询、拆分超大批量读写。
   - **索引层面**：按查询频次与选择性设计联合索引，尽量贴合最左前缀与覆盖索引，避免盲目堆砌冗余索引拖慢写入。
   - **架构/业务层面**：合理控制事务粒度减少持锁时间，对冷热数据分离或引入缓存/只读副本分担读压。
5. **复测与巡检**：上线前用 `EXPLAIN` 验证执行计划改善，上线后持续观察慢日志数量、P95 延迟与 `Rows_examined` 下降情况，形成闭环。

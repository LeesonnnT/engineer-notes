---
title: "MySQL 锁机制详解（InnoDB）"
date: 2026-12-16
order: 33
group: ["关系型数据库","进阶","相关概念"]
aka: [InnoDB 锁]
needs:
  - 事务：锁是给同时进行的事务排队用的，事务提交后才放开
  - 聚簇索引与回表：行锁加在索引上，没走索引就等于锁住整张表
  - backend/databases/事务隔离级别：间隙锁和临键锁，是在可重复读级别下防幻读用的
---

## 一、什么是数据库锁？为什么需要锁？

**锁（Lock）**是数据库用来协调**多个事务并发访问同一份数据**的机制，核心目标是在保证数据一致性（不改乱、不丢更新）的前提下，尽可能提高并发吞吐量。

### 典型并发冲突场景（超卖问题）

假设商品表中某款耳机剩余库存 `stock = 1`，同一毫秒内两个下单请求同时到达：

- **无锁控制**：请求 A 读取 `stock = 1`，尚未提交修改时，请求 B 也读取到 `stock = 1`；双方各自扣减 1 并提交，最终 1 件商品卖给了 2 个人（超卖）。
- **有锁控制**：请求 A 修改库存前对该行加排他锁，请求 B 必须排队等待；待请求 A 扣减为 `0` 并提交（`COMMIT` 释放锁）后，请求 B 才能继续执行，此时读到 `stock = 0`，交易被正确拦截。

## 二、MySQL 锁的三大分类维度

### 按锁的粒度分类（影响范围从大到小）

| 锁粒度 | 锁定范围 | 典型代表与场景 | 并发度 |
| --- | --- | --- | --- |
| 全局锁 | 整个数据库实例（全库只读） | FLUSH TABLES WITH READ LOCK（FTWRL），用于不支持事务的引擎做全库逻辑备份（InnoDB 可用 mysqldump --single-transaction 避免全局锁） | 极低 |
| 表级锁 | 整张表 | 显式表锁（LOCK TABLES）、元数据锁（MDL）、意向锁（IS/IX） | 低 |
| 行级锁 | 单行或索引区间 | InnoDB 核心能力，仅锁定涉及的数据行/索引项，不同行之间互不阻塞 | 高 |

### 按读写互斥属性分类

- **共享锁（S 锁 / 读锁）**：允许多个事务同时持有同一行的 S 锁（可读不可改），期间阻塞其他事务获取 X 锁。      

  - 显式加锁语法（MySQL 8.0+）：`SELECT * FROM orders WHERE id = 1 FOR SHARE;`
- **排他锁（X 锁 / 写锁）**：同一时刻只允许一个事务持有 X 锁，既阻塞其他事务的 X 锁，也阻塞 S 锁。      

  - `INSERT`、`UPDATE`、`DELETE` 会自动对涉及行加 X 锁；
  - 显式加锁语法：`SELECT * FROM orders WHERE id = 1 FOR UPDATE;`

| 当前已持有 \\ 后续请求 | 共享锁（S） | 排他锁（X） |
| --- | --- | --- |
| 共享锁（S） | 兼容（可并发） | 冲突（需等待） |
| 排他锁（X） | 冲突（需等待） | 冲突（需等待） |

### 按并发控制思想分类（工程设计视角）

- **悲观锁**：假设并发冲突一定会发生，操作前先用数据库锁（如 `SELECT ... FOR UPDATE`）把行锁住，改完再释放。适合**写冲突频繁、强一致**场景（如账户余额扣款、秒杀库存）。
- **乐观锁**：假设冲突较少，查询时不加锁，靠表里增加版本号字段 `version` 在更新时校验（CAS 思想）：

```text
UPDATE orders
SET status = 2, version = version + 1
WHERE id = 1001 AND version = 3;
```

若受影响行数为 `0`，说明期间已被其他事务修改，由业务层决定重试或报错。适合**读多写少**场景。

## 三、InnoDB 行级锁的底层真相

### 普通 `SELECT` 默认不加锁（快照读）

在 InnoDB 默认隔离级别（`REPEATABLE READ`）下，普通的 `SELECT * FROM orders WHERE id = 1;` 属于**快照读**，依托 **MVCC（多版本并发控制）** 直接读取历史版本数据，**不加任何行锁**。因此普通读与写操作互不阻塞；只有 `UPDATE`、`DELETE`、`INSERT` 以及带 `FOR UPDATE` / `FOR SHARE` 的查询（当前读）才会加锁。

### InnoDB 行锁是加在「索引」上的

这是实战中最容易引发线上事故的底层规则——InnoDB 并非直接锁“物理行”，而是**锁住查询所走索引上的索引项**：

- **命中索引**：

```text
-- id 为主键索引，仅精确锁定 id = 1001 这一行
UPDATE orders SET status = 2 WHERE id = 1001;
```

- **未命中索引（锁升级/退化风险）**：

```text
-- 若 amount 列没有索引，InnoDB 只能全表扫描聚簇索引，
-- 扫描过程中会给聚簇索引上的每一行都加上锁，实际效果等同于“锁全表”！
UPDATE orders SET status = 2 WHERE amount = 99.00;
```

因此，执行 `UPDATE` / `DELETE` 前务必通过 `EXPLAIN` 确认 `WHERE` 条件能有效命中索引。

### InnoDB 行级锁的 3 种具体形态

在默认的 REPEATABLE READ（可重复读）隔离级别下，InnoDB 为了防止幻读（同一事务内两次范围查询冒出新插入的行），行级锁细分为 3 种形态：

记录锁（Record Lock）：仅锁定索引上的单条记录（例如按主键或唯一索引等值匹配到已存在的某一行 WHERE id = 10）。

间隙锁（Gap Lock）：锁定两个索引值之间的“开区间空隙”（如 (5, 10)），阻止其他事务向该区间 INSERT 新行；间隙锁之间彼此兼容，只拦插入，不拦查询。

临键锁（Next-Key Lock）：记录锁 + 间隙锁的组合，锁定左开右闭区间（如 (5, 10]），是 InnoDB 在 REPEATABLE READ 下的默认行锁算法。

## 四、线上隐形杀手：元数据锁（MDL）

**MDL（Metadata Lock）** 是 MySQL 自动维护的表级锁，用来保护**表结构（DDL）与表数据读写（DML/DQL）不冲突**：

- 执行 `SELECT / INSERT / UPDATE / DELETE` 时，自动加 **MDL 读锁**（彼此兼容，不阻塞读写）；
- 执行 `ALTER TABLE` 等改表结构操作时，自动加 **MDL 写锁**（与 MDL 读锁、写锁均互斥）。

#### 经典雪崩事故链

1. 会话 A 开启事务并执行了一条 `SELECT`（持有 MDL 读锁），但迟迟未 `COMMIT`（长事务）；
2. 会话 B 执行 `ALTER TABLE orders ADD COLUMN ...`（申请 MDL 写锁），被会话 A 阻塞，进入排队；
3. 此时后续所有业务请求（会话 C、D、E……）哪怕只是普通 `SELECT`，在申请 MDL 读锁时都会**排在会话 B 的写锁后面全部卡死**，几秒内拖垮整个业务连接池！

> **预防原则**：对线上大表执行 DDL 前，必须先检查是否存在未提交的长事务，并为 DDL 设置锁等待超时（`lock_wait_timeout`）。

## 五、两大常见并发故障与排查

### 锁等待与超时（Lock Wait Timeout）

- **表现**：事务 B 请求的行已被事务 A 锁定且迟迟未提交，超过等待上限（默认 `innodb_lock_wait_timeout = 50` 秒）后，MySQL 终止当前语句并报错： `ERROR 1205 (HY000): Lock wait timeout exceeded; try restarting transaction`
- **常见原因**：长事务未及时提交、在事务内调用外部 HTTP/RPC 接口、大批量更新锁住过多行。

### 死锁（Deadlock）

当两个或多个事务互相持有对方需要的锁且互不相让时，即发生死锁：

| 时间顺序 | 事务 A | 事务 B |
| --- | --- | --- |
| T1 | UPDATE orders SET ... WHERE id = 1;（持有 id=1 锁） | UPDATE orders SET ... WHERE id = 2;（持有 id=2 锁） |
| T2 | UPDATE orders SET ... WHERE id = 2;（等待 B 释放 id=2） | UPDATE orders SET ... WHERE id = 1;（等待 A 释放 id=1） |
| T3 | 发生循环等待 → 死锁！ | InnoDB 自动检测并强行回滚代价较小的一方，另一方继续执行 |

- 被回滚的一方会收到报错：`ERROR 1213 (40001): Deadlock found when trying to get lock; try restarting transaction`。

### MySQL 8.0 / 8.4 锁问题排查常用 SQL

```sql
-- 1. 查看当前活跃事务（重点找运行时间过长的长事务）
SELECT * FROM information_schema.innodb_trx\G

-- 2. 查看当前锁持有与等待详情（MySQL 8.0+ 推荐通过 performance_schema）
SELECT * FROM performance_schema.data_locks;
SELECT * FROM performance_schema.data_lock_waits;

-- 3. 查看最近一次死锁的详细现场日志
SHOW ENGINE INNODB STATUS\G
```

## 六、生产环境防锁故障的 6 条实战守则

1. **写语句必走索引**：`UPDATE` / `DELETE` 的 `WHERE` 条件必须有效命中索引，防止行锁退化为全表加锁。
2. **保持事务短小**：事务只包裹必要的数据库读写，**严禁在事务中夹杂外部网络请求、文件 I/O 或耗时计算**，尽快 `COMMIT` 释放锁。
3. **统一加锁顺序防死锁**：并发更新多行或多张表时，约定一致的操作顺序（如按主键 `id` 升序逐条更新），从根源消除循环等待。
4. **大批量修改分批提交**：避免单条 SQL 更新或删除几十万行，改按主键范围分批执行（如每次 500～1,000 行）。
5. **DDL 变更前先查长事务**：给核心表改结构前检查 `innodb_trx`，防止触发 MDL 锁队列雪崩。
6. **优先用原子条件更新减少锁持有时间**：例如扣减库存时，优先使用单条原子 SQL（自动加行锁并立刻提交），避免无谓的先 `SELECT ... FOR UPDATE` 再应用层判断：

```text
UPDATE products
SET stock = stock - 1
WHERE id = 1001 AND stock >= 1;
```

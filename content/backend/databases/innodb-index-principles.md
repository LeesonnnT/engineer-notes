---
title: "MySQL 索引核心原理（InnoDB）"
date: 2026-12-15
order: 32
group: ["关系型数据库","进阶","相关概念"]
aka: [聚簇索引与回表]
needs:
  - B+ 树索引：两种索引都是 B+ 树，区别在叶子里放什么
---

## 一、索引的本质与作用

索引是数据库为加速数据检索而维护的**有序数据结构**（InnoDB 默认采用 **B+ 树**）。

- **无索引查询**：数据在非主键列上无序分布，查询只能从第一行顺序扫描到最后一行（全表扫描），表越大耗时呈线性增长。
- **有索引查询**：目标列已提前按顺序组织成树形目录，数万乃至千万级数据通常只需 **3～4 次**磁盘/页寻址即可定位到目标位置，大幅降低 I/O 开销。

## 二、索引的两套分类体系

MySQL 索引常让人混淆，是因为同时存在**“按逻辑用途分类（建表语法）”**和**“按底层存储分类（InnoDB 物理结构）”**两套视角：

| 逻辑用途分类（SQL 语法） | 关键字 | 核心用途 | InnoDB 底层存储分类 |
| --- | --- | --- | --- |
| 主键索引 | PRIMARY KEY | 每张表仅 1 个，值唯一且 NOT NULL，标识唯一一行 | 聚簇索引（存整行完整数据） |
| 唯一索引 | UNIQUE KEY | 约束列值不可重复，兼具防重与加速查询 | 二级索引（存索引列 + 主键 id） |
| 普通索引 | KEY / INDEX | 允许重复值，纯粹用于加速条件检索 | 二级索引（存索引列 + 主键 id） |
| 组合（联合）索引 | KEY (a, b, c) | 将多列合并排序，支持多条件联合检索 | 二级索引（存多列值 + 主键 id） |

> 说明：逻辑分类并非互斥——例如 `UNIQUE KEY (a, b)` 同时具备「唯一索引」和「组合索引」特征；而在 InnoDB 物理层面，**只要不是主键索引，统称为二级索引（又称辅助索引 / 非聚簇索引）**。

## 三、聚簇索引、二级索引、回表与覆盖索引

### 统一示例表（电商订单表 `orders`）

为了直观理解后续概念，以下内容统一基于这张订单表：

```sql
CREATE TABLE orders (
    id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '订单ID',
    order_no   VARCHAR(32)     NOT NULL COMMENT '订单号',
    user_id    BIGINT UNSIGNED NOT NULL COMMENT '用户ID',
    status     TINYINT         NOT NULL COMMENT '状态: 1待支付 2已支付 3已取消',
    amount     DECIMAL(10, 2)  NOT NULL COMMENT '订单金额',
    created_at DATETIME        NOT NULL COMMENT '下单时间',
    PRIMARY KEY (id),
    UNIQUE KEY uk_order_no (order_no),
    KEY idx_user_status_time (user_id, status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='订单表';
```

### 单张表内部的存储结构

在 InnoDB 存储引擎中，**每一张业务表彼此独立**（各自对应独立表空间文件 `.ibd`）。在**单张 `orders` 表内部**，InnoDB 维护「1 份主数据 + N 份索引目录」：

```text
orders 表（独立文件 orders.ibd）
├── 聚簇索引：PRIMARY (id)                ← 存放整行完整数据（含 order_no、user_id、status、amount、created_at）
├── 二级索引 1：uk_order_no               ← 仅存 (order_no) + 主键 id
└── 二级索引 2：idx_user_status_time      ← 仅存 (user_id, status, created_at) + 主键 id
```

**4 个核心概念**

1. **聚簇索引（主键索引）**：数据表本身按主键 `id` 顺序存放，叶子节点直接保存整行全部字段。每张表有且仅有 1 个聚簇索引。
2. **二级索引**：除主键外手动建立的所有索引，叶子节点只存放「索引列的值 + 对应记录的主键 `id`」，不存 `amount` 等其他业务字段，因此体积远小于主数据。
3. **回表**：执行 `SELECT * FROM orders WHERE user_id = 1001 AND status = 2` 时，MySQL 先通过二级索引 `idx_user_status_time` 快速定位到符合条件的订单 `id`，但该索引中不包含 `order_no`、`amount` 等列，必须再拿着 `id` 回到聚簇索引中读取整行数据——这“二次查询主表”的过程称为**回表**。
4. **覆盖索引**：若将查询改为 `SELECT id, user_id, status, created_at FROM orders WHERE user_id = 1001 AND status = 2`，所需的 4 列全部已存在于 `idx_user_status_time` 中（含叶子节点自带的主键 `id`），查完二级索引即可直接返回结果，彻底免去回表开销（在 `EXPLAIN` 的 `Extra` 中显示为 `Using index`）。

## 四、组合索引与最左前缀原则

对于组合索引 `idx_user_status_time (user_id, status, created_at)`，InnoDB 的排序规则是：**先按第 1 列 `user_id` 排序；`user_id` 相同时按第 2 列 `status` 排序；前两列均相同时再按第 3 列 `created_at` 排序**（类似按「省 → 市 → 区」编排的地址簿）。

该排序机制直接决定了组合索引的匹配规律（**最左前缀原则**）：

- `WHERE user_id = 1001`：命中第 1 列（有效）。
- `WHERE user_id = 1001 AND status = 2`：命中前 2 列（有效）。
- `WHERE user_id = 1001 AND status = 2 AND created_at >= '2026-01-01'`：三列全部用上（最优）。
- `WHERE user_id = 1001 AND created_at >= '2026-01-01'`（跳过中间列 `status`）：**仅第 1 列 `user_id` 能用于索引定位**，`created_at` 无法继续沿索引有序定位，只能在 `user_id = 1001` 的范围内进一步过滤（MySQL 会尝试在引擎层借助索引下推 `Using index condition` 减少回表）。
- `WHERE status = 2`（跳过最左列 `user_id`）：无法利用该索引的有序性，退化为全表扫描。

> 补充：条件在 `WHERE` 中的书写顺序（如先写 `status = 2 AND user_id = 1001`）不影响命中，MySQL 优化器会自动重排等值条件；真正决定是否命中是**前导列是否缺失**，以及是否遇到范围条件（`>`、`<`、`BETWEEN` 之后的列通常无法继续用于索引定位）。

## 五、索引的代价与设计原则

二级索引**并非必须创建**，更不是越多越好。索引本质上是**“以空间和写入性能，换取查询性能”**：

- **空间代价**：每增加一个二级索引，都需要额外占用磁盘与内存（Buffer Pool）空间。
- **维护代价**：执行 `INSERT`、`UPDATE`、`DELETE` 时，除修改主数据外，还必须同步维护受影响的二级索引有序性，索引过多会明显拖慢写入。

### 实战建索引原则

1. **优先建索引的场景**：高频出现在 `WHERE`、`JOIN ON`、`ORDER BY`、`GROUP BY` 中的列；需要保证业务唯一性的编码列（如订单号 `order_no` 建 `UNIQUE KEY`）。
2. **用组合索引替代多个单列索引**：围绕核心业务查询路径设计组合索引，把高频必传、区分度高的列（如 `user_id`）放在左侧。
3. **避免建低价值索引**：区分度极低的单列（如只有几种枚举值的 `status`）一般不单独建索引，而是作为后缀列放进组合索引；数据量极小的表、几乎不参与过滤的大文本列无需建索引。

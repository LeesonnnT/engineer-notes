---
title: 临时收起没写完的改动
summary: 活干到一半要切分支，用 git stash 先收起来。
date: 2026-12-24
tags: [git, 示例]
---

```bash
git stash push -u -m "登录页写到一半"
git switch main
```

`-u` 会把新建的文件一起收起来。不加它，新文件会留在原地，跟着你去了别的分支。

回来之后取出：

```bash
git stash list
git stash pop
```

`pop` 取出成功才会删掉这份记录。如果有冲突，记录还在，解决完再用 `git stash drop` 手动删。

---
title: 怎么写一篇笔记
summary: 新建文件、填写开头字段、放图片和互相链接的方法。
date: 2026-12-25
order: 1
tags: [使用说明]
---

## 新建一篇

在 `content/领域/目录/` 下新建一个 Markdown 文件，文件名用英文，比如 `content/tools/git/stash.md`。文件名就是网址，这篇的地址是 `/notes/stash`。

开头写上这几项，只有标题是必填的：

```yaml
---
title: 临时收起没写完的改动
summary: 一句话说明这篇解决什么问题。
date: 2026-12-25
tags: [git]
---
```

## 一篇笔记属于两个地方

笔记只放一处，再用 `also` 关联到别的目录，两边都能看到它：

```yaml
also: [frontend/javascript]
```

## 链接另一篇

用相对路径指向那个文件，在 GitHub 上和网站里都能点开。比如这篇 [二进制以及计算机运算](../../foundations/computer-organization/binary.md)。

## 放图片

把图片放在笔记旁边的 `images` 文件夹，用 `![说明](./images/名字.png)` 引用。不要直接用飞书的图片地址，那些链接会过期。

## 改名和搬家

换目录不会影响网址。如果要改文件名，在开头加上 `slug: 原来的文件名`，旧链接就不会断。

## 私密笔记

放到 `content-private/` 下，文件夹结构完全一样。只有在自己电脑上打开时才能看到，放到网上的版本里不会有。

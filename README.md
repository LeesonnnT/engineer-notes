# 工程师手记

记录我理解过的原理、踩过的坑和做过的技术决定，方便以后快速查到、直接复用。

## 打开

双击 `start.cmd`。笔记有改动时会先自动更新，再打开浏览器。断网也能用。

第一次使用要先装好 [Node.js](https://nodejs.org) 和 pnpm，再在这个文件夹里运行 `pnpm install`。

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `pnpm dev` | 边写边看，保存后页面自动更新 |
| `pnpm check` | 检查笔记：字段、网址重名、失效的链接和图片 |
| `pnpm build` | 生成本地版，放在 `site/`，包含私密笔记 |
| `pnpm build:public` | 生成公开版，放在 `site-public/`，不含私密笔记 |
| `pnpm backup E:\backup` | 把笔记、代码和生成好的网站打成一个压缩包 |
| `pnpm test`、`pnpm lint`、`pnpm typecheck` | 改代码后的检查 |

## 笔记放在哪里

- `content/`：公开笔记。
- `content-private/`：私密笔记，是单独的 Git 仓库，外层仓库会忽略它。

两边都是 `领域/目录/文件.md` 三级结构，写法见 [怎么写一篇笔记](content/start/guide/writing-notes.md)。

公开版的构建不会读取 `content-private/`，生成后还会再查一遍，出现私密笔记的网址、图片、8 个字以上的标题，或者从私密笔记原样复制来的段落，就停止。改写过的内容、短句、代码和表格它认不出来，公开前还是要自己看一遍。

## 想加东西，改哪里

| 想加 | 要改的地方 |
| --- | --- |
| 一篇笔记 | 放一个 Markdown 文件 |
| 领域或目录 | `knowledge.config.ts` 加一项，再建同名文件夹 |
| 内容类型 | `app/core/note-schema.ts` 加字段，`app/features/reader/kinds/` 加样式组件并登记 |
| 文章里的互动演示 | `app/features/demos/` 加组件并登记，用 `::名字` 写进 Markdown |
| 新页面 | `app/features/` 加一个功能，`app/pages/` 加一个页面，数据都来自同一份知识索引 |
| 换搜索引擎 | 在 `app/adapters/` 写新的实现，在 `app/plugins/services.ts` 换上，`tests/adapters/search.test.ts` 要继续通过 |

## 代码结构

依赖只能按下表的方向走，写反了 `pnpm lint` 会报错。规则在 `tools/eslint-layers.js`。

| 层 | 负责什么 | 可以引用 |
| --- | --- | --- |
| `app/pages` | 网址，把功能拼成页面 | features、ui、core、services |
| `app/features` | 首页、阅读、搜索、互动演示。彼此不能互相引用 | core、ui |
| `app/adapters` | 读取 Markdown、接入搜索引擎 | core |
| `app/ui` | 链接、输入框等基础组件 | 无 |
| `app/core` | 领域、知识索引、关联规则、分词、接口定义。不依赖 Vue 和 Nuxt | 无 |

`app/services.ts` 列出页面能用到的外部能力，`app/plugins/services.ts` 决定由谁提供。换框架时，`content/` 和 `app/core/` 可以直接带走。

## 备份和恢复

压缩包解压后双击 `start.cmd` 就能打开，只需要 Node.js，不用安装依赖。压缩包里有私密笔记，不要公开分享。

想每次备份到同一个位置，新建 `.env` 写上 `BACKUP_DIR=E:\backup`，之后直接运行 `pnpm backup`。

## 部署

推送到 GitHub 的 `main` 分支后，会自动检查、生成公开版并更新网站，流程在 `.github/workflows/deploy.yml`。检查没通过时，线上的旧版本不变。

第一次使用要在 GitHub 仓库的 Settings → Pages 里，把 Source 选成 GitHub Actions。

私密笔记不在这个仓库里，所以线上那次检查看不到它们。推送前先在自己电脑上运行一次 `pnpm build:public`，才能查出混进公开笔记的私密内容。

## 许可

文章采用 [CC BY-NC-SA 4.0](LICENSE-CONTENT.md)，代码采用 [MIT](LICENSE)。

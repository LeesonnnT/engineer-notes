---
title: "ide - 编辑器"
date: 2025-08-12
order: 1
---

## vscode

### 大文件，退格时卡顿，复制（Ctrl+C)，有时候不起作用

1. 大文件

文件--[首选项](https://so.csdn.net/so/search?q=%E9%A6%96%E9%80%89%E9%A1%B9&spm=1001.2101.3001.7020)--设置 => 搜索memory，设置大一点，原来是 3G

1. autoSave 设置

文件--[首选项](https://so.csdn.net/so/search?q=%E9%A6%96%E9%80%89%E9%A1%B9&spm=1001.2101.3001.7020)--设置 => 搜索autoSave ，设置 Auto Save Delay 为 2000 （单位为毫秒）

1. 与插件快捷键冲突

如 vue-helper，Vetur

1. 检查与哪些插件的快捷键冲突
2. 修改插件设置
3. 禁用或删除插件

1. 导出目录结构

### 插件

针对常用插件需要精心配置，达到形成良好规范，提高开发效率的目的

1. Color Picker

   1. 颜色拾取与预览
   
      - 鼠标悬停在代码中的颜色值（如 `#FF0000`、`rgb(255,0,0)`）上时，自动弹出取色器界面，支持直接选取屏幕任意位置的颜色
      - 实时高亮显示颜色代码，使视觉定位更直观（需配合插件如 Color Highlight）
   2. 多格式转换
   
      - 支持 HEX、RGB、HSL 等颜色格式的相互转换
   3. 快速插入与编辑
   
      - 在 CSS、SCSS、JavaScript/JSX 等文件中，输入 `#`后自动触发颜色选择面板，点击即可插入代码
      - 支持内联样式编辑，如 Vue 单文件组件或 React 的样式对象
   4. 使用技巧
   
      1. 快速调色板
      
         - 在颜色代码处按 `Ctrl + 鼠标左键`（Windows）或 `Cmd + 鼠标左键`（Mac）直接呼出取色器
      2. 格式切换
      
         - 在取色器界面点击颜色值右侧箭头，可切换 HEX/RGB/HSL 等格式
      3. 与辅助插件协同
      
         - Color Highlight：自动为代码中的颜色值添加背景色高亮，提升辨识度
         - CSS Peek：结合颜色插件快速跳转到样式定义位置
2. Auto Close Tag

   1. 自动闭合标签
   
      - 输入 HTML/XML 的开标签（如 `<div>`）后，插件自动插入闭标签（如 `</div>`），并将光标定位在标签之间，减少手动输入
      - 支持 自闭合标签（如 `<img />`），输入标签名后按 `/`可自动补全 `>`
   2. 多语言支持
   
      - 除 HTML/XML 外，还支持 Vue、JSX、TSX、PHP、Blade 等语言，覆盖主流前端与模板文件
   3. Sublime Text 兼容模式
   
      - 启用设置 `"auto-close-tag.SublimeText3Mode": true`后，输入 `</`时自动补全闭标签，模拟 Sublime Text 行为
   4. 标签排除列表
   
      - 默认排除无需闭合的标签（如 `<br>`、`<img>`），可通过配置 `auto-close-tag.excludedTags`自定义列表
   5. 搭配辅助插件
   
      - Auto Rename Tag：修改开标签时，闭标签同步更新，避免手动调整
      - Bracket Pair Colorizer：为标签对着色，提升嵌套结构的可视性
3. Bracket Pair Colorizer

   1. 括号颜色标识
   
      - 层级着色：为不同嵌套深度的括号（`{}`、`[]`、`()`）分配独特颜色，快速区分代码块层级。例如，函数嵌套或 JSON 复杂结构可直观识别 
      - 作用域连线：部分版本支持垂直连线连接匹配括号，强化视觉关联 
   2. 多语言支持
   
      - 覆盖主流语言：JavaScript/TypeScript、Python、C、Vue、JSX 等，尤其适合嵌套密集的场景（如回调函数、复杂 JSON）
   3. 错误检测
   
      - 孤立括号高亮：为未匹配的括号标记特殊颜色（如红色），即时发现语法错误 
4. Auto Rename Tag

   1. 双向同步
   
      - 修改开始标签（如 `<div>`→ `<section>`）时，自动更新对应的结束标签（`</div>`→ `</section>`），反之亦然，确保标签一致性
   2. 与其他插件协作
   
      - Auto Close Tag：自动补全结束标签，与重命名功能互补（如输入 `<div>`自动生成 `</div>`）
      - Emmet：结合缩写语法快速生成标签结构（如 `div>ul>li*3`），再通过 Auto Rename Tag 调整标签名
5. Beautify css/sass/scss/less格式化样式代码的扩展插件
6. Better Comments

   1. 注释分类与高亮
   
      - 四类预设标签：
      
        - `// !`重要警告（红色）：标记关键问题或紧急更新
        - `// ?`疑问（蓝色）：标识需讨论或研究的代码逻辑
        - `// TODO`待办事项（橙色）：跟踪未完成任务
        - `// *`高亮注释（绿色）：强调核心设计思路或特殊说明
      - 废弃代码标记：`// ---`或 `// //`标识待删除代码，避免与有效注释混淆
   2. 视觉增强
   
      - 为不同标签分配独特颜色、下划线或删除线样式，打破传统灰色注释的单调性，快速定位关键信息
      - 支持多行注释样式定制，避免长篇注释视觉混乱
   3. 团队协作优化
   
      - 统一团队标签规范（如 `// BUG`标记缺陷），在代码审查中快速识别问题区域
      - 结合项目管理工具（Jira/Trello），将 `// TODO`同步至任务列表，提升进度追踪效率
7. Color Highlight颜色值可视化：自动识别代码中的颜色值（如 `#FF5733`、`rgb(255, 87, 51)`、`hsl(10°, 100%, 50%)`），并在其旁显示对应颜色的色块

   - 大型文件可能延迟渲染，添加排除规则：
   
     ```json
     "color-highlight.ignore": ["**/node_modules/**"] // 忽略依赖文件
     ```
8. CSS Peek

   1. 样式快速预览
   
      - 悬停查看：在 HTML 文件中，按住 `Ctrl`并悬停在类名/ID 上，直接显示对应的 CSS 定义（支持内联和外部样式文件）
      - 多语言支持：原生兼容 CSS、SCSS、Less、Sass 等预处理器
   2. 精准跳转定义
   
      - 快捷键跳转：光标定位类名后，按 `F12`或 `Ctrl+单击`直接跳转到 CSS 文件中的定义位置
      - 多位置支持：若同一选择器在多个位置定义，插件会列出所有位置供选择
   3. 符号搜索与导航
   
      - 符号提供器：输入至少 2 个字符，通过命令面板快速搜索项目中的所有 CSS 类/ID，直接定位到代码
   4. 性能问题
   
      - 性能卡顿：
      
        - ✅ 限制搜索范围：添加 `"cssPeek.peekToExclude": ["**/build/**"]`忽略构建目录
        - ✅ 关闭非必要语言：减少 `cssPeek.peekFromLanguages`中的语言数量
      - 不识别第三方库样式：
      
        - ✅ 检查路径配置：若使用 Webpack 等工具，确保别名（alias）在 VS Code 中正确映射
9. Git Graphgit 可视化管理工具

   #### 打开方式

   - 方法 1：源代码管理工具栏 → 点击 Git Graph 图标（右上角分支标识）
   - 方法 2：命令面板（`Ctrl+Shift+P`）→ 输入 `View Git Graph`
10. HTML CSS Support

    1. 智能选择器补全
    
       - 类名与 ID 提示：在 HTML 中输入 `class=`或 `id=`时，自动扫描本地/远程 CSS 文件（支持 `.css`、`.scss`、`.less`），提供补全建议并标注来源文件路径
       - 远程样式支持：通过 `settings.json`配置 CDN 链接（如 Bootstrap），自动索引远程类名：
    2. 跨文件跳转与验证
    
       - 定义跳转：按住 `Ctrl`点击类名，直接跳转到 CSS 文件中的定义位置（与 CSS Peek 互补）
       - 错误诊断：输入无效类名时，状态栏显示警告，并在 Problems 面板提示 `Unknown CSS class`，阻断样式失效风险
    3. 多语言与模板引擎适配
    
       - 原生支持 `.vue`、`.ejs`、`.njk`等文件，通过配置扩展扫描范围
11. Document This

    - 功能亮点：
    
      - 多语言支持：兼容 JavaScript、TypeScript 及部分后端语言（如 PHP）
      - 极简操作：`Ctrl+Shift+D`（Win/Linux）或 `Cmd+Shift+D`（Mac）生成注释模板 
      - 轻量开箱：默认配置满足基础需求，适合快速启动
12. koroFileHeader用于生成文件头部注释和函数注释的插件
13. Live Server轻量级本地 http 服务，实时刷新预览网页
14. Material Icon Theme标记文件夹，区分文件夹类型。主题插件
15. Prettier - Code formatter代码风格格式化插件
16. px to rem & rpx & vw像素单位转换
17. Todo Tree

    1. 智能扫描与聚合
    
       - 自动扫描工作区中所有文件，识别 `TODO`、`FIXME`等标记，并按文件结构生成树状视图，支持快速导航到标记位置
       - 动态更新：编辑代码时实时刷新标记列表，确保任务状态同步
    2. 多维度自定义
    
       - 标签扩展：支持自定义标记类型（如 `BUG`、`NOTE`、`UPDATE`），适配团队规范
       - 视觉优化：为不同标记配置颜色、图标和边框样式，提升可读性（例如 `BUG`用红色背景+虫子图标）
    3. 高效交互
    
       - 一键导航：单击树视图中的标记直接跳转至对应代码行
       - 筛选与搜索：按关键字、标签或文件路径过滤任务，快速定位目标
    4. 在 setting.json 中配置标签样式
    
       ```json
       "todo-tree.highlights.customHighlight": {
         "TODO": {
           "background": "#FFD700",    // 背景色
           "icon": "alert",            // 图标（感叹号）
           "iconColour": "#000"        // 图标颜色
         },
         "BUG": {
           "background": "#FF0000",
           "icon": "bug",              // 虫子图标
           "rulerColour": "#FF0000"    // 边框颜色
         },
         "NOTE": {
           "background": "#67C23A",
           "icon": "note"              // 笔记图标
         }
       }
       ```
18. Sass (.sass only)

    1. 语法高亮与格式化
    
       - 专为 `.sass`设计：提供传统缩进式 Sass 语法的高亮显示（区别于 SCSS 的括号语法），支持嵌套、变量等特性
       - 自动格式化：通过快捷键或保存操作，自动对齐缩进和规范代码结构，提升可读性
    2. 智能代码补全
    
       - 变量与混合宏提示：输入 `$`或 `@mixin`时自动提示已定义的变量和混合宏名称
       - 嵌套选择器补全：自动补全嵌套层级的 CSS 选择器（如 `.parent > .child`）
    3. 错误诊断
    
       - 实时语法校验：检测缩进错误、未闭合规则或无效变量引用，并在编辑器中标记提示
19. SCSS Everywhere

    1. 智能 CSS 类名提示
    
       - 核心功能：在 HTML/Vue/JSX 文件中输入 `class`属性时，自动提示当前项目中已定义的 SCSS/CSS 类名，避免拼写错误并提升编码效率
       - 适用场景：适用于多模块项目，尤其配合 BEM 等命名规范时，能快速定位可用样式。
    2. 全局样式感知
    
       - 通过扫描项目中的 SCSS 文件，建立类名索引库，实现跨文件的样式提示，无需手动导入

## webstorm

[常用插件](https://www.bilibili.com/video/BV1uZaSeFEF8/)

### 快捷键

- **打开文件**：Ctrl + Shift + N，在工程内快速定位文件。
- **输出模板**：Ctrl + J，简化代码输入。
- **跳转到变量定义**：Ctrl + B，方便定位变量来源。
- **代码包裹**：Ctrl + Alt + T，对代码进行包围操作，如缩进或代码块。
- **代码匹配**：Ctrl + []，自动匹配大括号或方括号。
- **查看文件结构**：Ctrl + F12，快速浏览文件结构。
- **剪切/复制/移动代码**：Ctrl + X、Ctrl + D、Ctrl + Shift + Up。
- **标签切换和注释**：Alt + Left/Right、Ctrl + /、Ctrl + Shift + /。
- **代码信息查看**：Ctrl + Shift + I，查看函数或CSS选择器详情。
- **代码折叠**：Ctrl + '+/'或Ctrl + '.'。
- **窗口操作**：Shift + Esc，最小化窗口或使用数字键切换。
- **代码结构展示**：Alt + '7'，查看当前函数结构。
- **DOM操作**：在\*.html页面中，右键选择DOM结构可全选。

## cursor

## trae

vscode套壳

1. 输入 prompt 生成代码

   - 使用 build 模式
   - 大模型选择 claulde4 
2. 使用方式大致与 vscode 一致
3. 配置不支持同步，现在只能通过导出导入的方式同步配置

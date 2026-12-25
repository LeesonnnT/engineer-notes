import type { DomainConfig } from './app/core/types.ts'

/**
 * 知识库的领域清单。加领域、加目录只改这里，再在 content/ 下建同名文件夹。
 *
 * place 决定它在首页立体图里的位置：
 *   layer  一层板；order 越小越靠下，order 相同的并排放在同一层
 *   pillar 竖着贯穿所有层
 *   space  独立放在旁边，不属于技术层级
 */
export const domains: DomainConfig[] = [
  {
    id: 'start',
    name: '从这里开始',
    place: 'space',
    color: '#6B7280',
    topics: [
      { id: 'guide', name: '使用说明' },
      { id: 'inbox', name: '收集箱' },
    ],
  },
  {
    id: 'foundations',
    name: '计算机基础',
    place: 'layer',
    order: 1,
    color: '#2A3CF0',
    topics: [
      { id: 'computer-organization', name: '计算机组成原理' },
      { id: 'operating-systems', name: '操作系统' },
      { id: 'networks', name: '计算机网络' },
      { id: 'glossary', name: '术语与英文词汇' },
    ],
  },
  {
    id: 'algorithms',
    name: '数据结构与算法',
    place: 'layer',
    order: 2,
    color: '#267AFF',
    topics: [
      { id: 'methods', name: '学习方法' },
      { id: 'frameworks', name: '刷题框架' },
      { id: 'data-structures', name: '数据结构' },
      { id: 'brute-force', name: '暴力搜索' },
      { id: 'dynamic-programming', name: '动态规划' },
      { id: 'other-techniques', name: '其他技巧' },
    ],
  },
  {
    id: 'design',
    name: '软件设计',
    place: 'layer',
    order: 3,
    color: '#16B2E8',
    topics: [
      { id: 'paradigms', name: '编程范式' },
      { id: 'patterns', name: '设计模式' },
      { id: 'web-architecture', name: '互联网架构' },
    ],
  },
  {
    id: 'frontend',
    name: '前端',
    place: 'layer',
    order: 4,
    color: '#18C8A0',
    topics: [
      { id: 'javascript', name: 'JS' },
      { id: 'typescript', name: 'TS' },
      { id: 'frameworks', name: '前端框架' },
      { id: 'engineering', name: '前端工程化' },
      { id: 'cross-platform', name: '跨端' },
    ],
  },
  {
    id: 'backend',
    name: '后端',
    place: 'layer',
    order: 4,
    color: '#70D460',
    topics: [
      { id: 'java', name: 'Java' },
      { id: 'databases', name: '数据库' },
      { id: 'server', name: '服务端开发' },
      { id: 'operations', name: '部署运维' },
    ],
  },
  {
    id: 'ai',
    name: 'AI',
    place: 'layer',
    order: 5,
    color: '#FFBE2E',
    topics: [
      { id: 'fundamentals', name: '基础原理' },
      { id: 'applications', name: '应用开发' },
      { id: 'coding', name: 'AI 编程' },
    ],
  },
  {
    id: 'projects',
    name: '项目实战',
    place: 'layer',
    order: 6,
    color: '#FF763E',
    topics: [
      { id: 'decisions', name: '方案与取舍' },
      { id: 'troubleshooting', name: '问题排查' },
      { id: 'retrospectives', name: '复盘' },
    ],
  },
  {
    id: 'career',
    name: '求职面试',
    place: 'layer',
    order: 6,
    color: '#FF4A6E',
    topics: [
      { id: 'questions', name: '题目' },
      { id: 'resume', name: '简历' },
      { id: 'interviews', name: '面试记录' },
    ],
  },
  {
    id: 'tools',
    name: '工具',
    place: 'pillar',
    topics: [
      { id: 'git', name: 'git' },
      { id: 'editors', name: '编辑器' },
      { id: 'feishu', name: '飞书使用经验' },
    ],
  },
]

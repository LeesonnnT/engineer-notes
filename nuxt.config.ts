import tailwindcss from '@tailwindcss/vite'
import { readNotes } from './scripts/lib/read-notes.ts'
import { currentScope, outputDir } from './scripts/lib/scope.ts'

const scope = currentScope()
/** 公开版里放了加密的笔记，由 scripts/build.ts 告诉我们。 */
const hasLocked = scope === 'public' && process.env.NOTES_LOCKED === '1'
/** 设了同步用的令牌，阅读记录能在几台设备之间同步。 */
const hasSync = hasLocked && process.env.NOTES_SYNC === '1'
const BUILD_DIR = { local: '.nuxt-local', public: '.nuxt', sealed: '.nuxt-sealed' }

export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  modules: ['@nuxt/content'],
  telemetry: false,
  devtools: { enabled: false },

  // 每个版本的中间文件分开放，需要解锁的内容不会留在公开版的缓存里。
  buildDir: BUILD_DIR[scope],
  runtimeConfig: { public: { hasLocked, hasSync } },

  // 所有引用都写明来源，依赖方向才能被检查。
  imports: { autoImport: false },
  components: { dirs: [] },

  css: ['~/ui/styles/main.css'],
  vite: { plugins: [tailwindcss()] },

  app: {
    head: {
      htmlAttrs: { lang: 'zh-CN' },
      title: '工程师手记',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: '记录我理解过的原理、踩过的坑和做过的技术决定，方便以后快速查到、直接复用。' },
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: `${process.env.NUXT_APP_BASE_URL ?? '/'}favicon.svg` }],
      script: [
        // 在页面画出来之前定好深浅色，避免闪一下。
        { innerHTML: `try{var t=localStorage.getItem('theme')}catch(e){}if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme:dark)').matches))document.documentElement.classList.add('dark')` },
        // 记住过密钥，就等列表补全再显示，见 app/plugins/services.ts。
        ...(hasLocked ? [{ innerHTML: `try{if(localStorage.getItem('notes-key'))document.documentElement.classList.add('unlocking')}catch(e){}` }] : []),
      ],
    },
  },

  // 正文走 /data/ 下的 JSON 文件，不需要再存一份页面数据。
  experimental: { payloadExtraction: false },

  content: {
    _localDatabase: { type: 'sqlite', filename: `.data/content-${scope}/contents.sqlite` },
    experimental: { sqliteConnector: 'native' },
    build: {
      markdown: {
        toc: { depth: 2 },
        remarkPlugins: {
          // 中文里 **加粗：**后面紧跟文字时，也能认出加粗。
          'remark-cjk-friendly': {},
          'remark-math': {},
        },
        // 公式直接输出成浏览器自带的数学格式，不用另外加载字体和样式。
        rehypePlugins: { 'rehype-katex': { options: { output: 'mathml', strict: false } } },
        highlight: {
          theme: { default: 'github-light', dark: 'github-dark' },
          langs: ['bash', 'cpp', 'css', 'go', 'html', 'java', 'js', 'json', 'jsx', 'md', 'nginx', 'python', 'sql', 'ts', 'tsx', 'vue', 'xml', 'yaml'],
        },
      },
    },
  },

  nitro: {
    output: { dir: outputDir(scope) },
    prerender: { crawlLinks: scope !== 'sealed', failOnError: true },
  },

  hooks: {
    'prerender:routes'({ routes }) {
      const notes = Object.values(readNotes(scope).index.notes)
      const wanted = scope === 'sealed' ? notes.filter(n => n.isPrivate) : notes
      const pages = scope === 'sealed' ? [] : ['/', '/notes', '/notes/recent', '/notes/gaps', ...wanted.map(n => `/notes/${n.slug}`)]
      const data = ['/data/catalog.json', '/data/search.json', ...wanted.map(n => `/data/notes/${n.slug}.json`)]
      for (const route of [...pages, ...data]) routes.add(route)
    },
  },
})

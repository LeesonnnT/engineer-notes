import tailwindcss from '@tailwindcss/vite'
import { readNotes } from './scripts/lib/read-notes.ts'
import { currentScope, outputDir } from './scripts/lib/scope.ts'

const scope = currentScope()

export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  modules: ['@nuxt/content'],
  telemetry: false,
  devtools: { enabled: false },

  // 本地版和公开版的中间文件分开放，私密内容不会留在公开版的缓存里。
  buildDir: scope === 'local' ? '.nuxt-local' : '.nuxt',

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
      // 在页面画出来之前定好深浅色，避免闪一下。
      script: [{ innerHTML: `try{var t=localStorage.getItem('theme')}catch(e){}if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme:dark)').matches))document.documentElement.classList.add('dark')` }],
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
    prerender: { crawlLinks: true, failOnError: true },
  },

  hooks: {
    'prerender:routes'({ routes }) {
      routes.add('/')
      routes.add('/notes')
      routes.add('/data/catalog.json')
      routes.add('/data/search.json')
      for (const slug of Object.keys(readNotes(scope).index.notes)) {
        routes.add(`/notes/${slug}`)
        routes.add(`/data/notes/${slug}.json`)
      }
    },
  },
})

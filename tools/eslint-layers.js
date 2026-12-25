import { dirname, relative, resolve } from 'node:path'

/**
 * 依赖只能按这张表的方向走。packages 是这一层能用的第三方库，'*' 表示不限制。
 * features 下的各个功能之间不能互相引用，由页面来组合。
 */
export const LAYERS = {
  core: { layers: [], packages: ['zod'] },
  ui: { layers: [], packages: ['vue', '#components'] },
  adapters: { layers: ['core', 'config'], packages: '*' },
  features: { layers: ['core', 'ui'], packages: ['vue'] },
  pages: { layers: ['core', 'ui', 'features', 'services'], packages: ['vue', '#imports', '#components'] },
}

const root = resolve(import.meta.dirname, '..')
const app = resolve(root, 'app')

function locate(file) {
  const [layer, module] = relative(app, file).replaceAll('\\', '/').split('/')
  if (layer === '..') return { layer: relative(root, file).startsWith('knowledge.config') ? 'config' : 'outside' }
  return { layer: layer.replace(/\.(ts|vue)$/, ''), module }
}

const rule = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      layer: '{{from}} 不能引用 {{to}}，依赖方向见 README 的「代码结构」。',
      feature: '功能 {{from}} 不能引用功能 {{to}}，把组合放到 pages 里。',
      package: '{{from}} 里不能直接用 {{to}}，换框架时会跟着重写。',
    },
  },
  create(context) {
    const here = locate(context.filename)
    const allowed = LAYERS[here.layer]
    if (!allowed) return {}

    function check(node) {
      const name = node.source?.value
      if (typeof name !== 'string') return
      const path = name.startsWith('.') ? resolve(dirname(context.filename), name)
        : /^[~@]\//.test(name) ? resolve(app, name.slice(2))
          : /^(~~|@@)\//.test(name) ? resolve(root, name.slice(3)) : null
      if (!path) {
        const known = allowed.packages === '*' || allowed.packages.includes(name)
        if (!known) context.report({ node, messageId: 'package', data: { from: here.layer, to: name } })
        return
      }
      const there = locate(path)
      if (there.layer !== here.layer) {
        if (!allowed.layers.includes(there.layer)) context.report({ node, messageId: 'layer', data: { from: here.layer, to: there.layer } })
      }
      else if (here.layer === 'features' && there.module !== here.module) {
        context.report({ node, messageId: 'feature', data: { from: here.module, to: there.module } })
      }
    }
    return { ImportDeclaration: check, ImportExpression: check, ExportNamedDeclaration: check, ExportAllDeclaration: check }
  },
}

export default { rules: { layers: rule } }

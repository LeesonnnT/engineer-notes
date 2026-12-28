/**
 * 禁止在原生 HTML 元素上使用 title / :title 属性触发浏览器默认黑色方框提示。
 * 需要提示时请统一使用全局 AppTooltip 的 data-tip / data-tip-key / data-tip-side。
 */
const rule = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      forbidden: '禁止在原生元素 <{{tag}}> 上使用原生 title 提示，需要提示请改用统一的 data-tip。',
    },
  },
  create(context) {
    const parserServices = context.sourceCode?.parserServices
    if (!parserServices?.defineTemplateBodyVisitor) return {}
    return parserServices.defineTemplateBodyVisitor({
      VAttribute(node) {
        const el = node.parent?.parent
        if (!el || el.type !== 'VElement') return
        // Vue 组件的 title prop（如 <NoteRows title="...">）放行，只拦原生 HTML 标签。
        const tag = el.rawName
        if (/^[A-Z]/.test(tag) || tag.includes('-')) return
        const isStaticTitle = !node.directive && node.key?.name === 'title'
        const isBoundTitle = node.directive && node.key?.name?.name === 'bind' && node.key?.argument?.name === 'title'
        if (isStaticTitle || isBoundTitle) {
          context.report({ node, messageId: 'forbidden', data: { tag } })
        }
      },
    })
  },
}

export default { rules: { 'no-native-title': rule } }

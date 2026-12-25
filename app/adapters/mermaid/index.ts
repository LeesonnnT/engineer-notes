import type { DiagramPort } from '../../core/ports.ts'

let count = 0

export const mermaidDiagrams: DiagramPort = {
  async draw(source, { ink, mute, line, panel, well, font, dark }) {
    // 画图的库比较大，只有笔记里真的有图时才下载。字体没到齐就量不准文字宽度，所以一起等。
    const [{ default: mermaid }] = await Promise.all([import('mermaid'), document.fonts.load(`16px ${font}`, source)])
    mermaid.initialize({
      startOnLoad: false,
      suppressErrorRendering: true,
      theme: 'base',
      fontFamily: font,
      sequence: { actorFontFamily: font, noteFontFamily: font, messageFontFamily: font },
      themeVariables: {
        darkMode: dark, background: well, fontFamily: font,
        primaryColor: panel, primaryTextColor: ink, primaryBorderColor: mute, lineColor: mute, textColor: ink,
        secondaryColor: line, tertiaryColor: well, edgeLabelBackground: well,
        noteBkgColor: line, noteTextColor: ink, noteBorderColor: line,
        actorBkg: panel, actorBorder: mute, actorTextColor: ink, actorLineColor: mute, signalColor: mute, signalTextColor: ink,
      },
    })
    const { svg } = await mermaid.render(`diagram-${++count}`, source)
    // 默认总是缩到和屏幕一样宽，手机上字会小得看不清。改成写明实际宽度，缩不缩由页面样式决定。
    const width = /max-width:\s*([\d.]+)px;?/.exec(svg)
    return width ? svg.replace(width[0], '').replace('width="100%"', `width="${width[1]}"`) : svg
  },
}

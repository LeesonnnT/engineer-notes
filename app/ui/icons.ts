/** 全站统一图标集（官方 Lucide Icons 原稿，ISC License，24×24 光学网格，统一 1.5px 细墨线）。 */
export type IconTag = 'path' | 'circle' | 'rect' | 'line' | 'polyline' | 'polygon' | 'ellipse'
export type IconNode = readonly [tag: IconTag, attrs: Readonly<Record<string, string>>]

export const ICONS = {
  'domain-start': [['circle', { cx: '12', cy: '12', r: '10' }], ['path', { d: 'm16.24 7.76l-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z' }]],
  'domain-foundations': [['path', { d: 'M12 20v2m0-20v2m5 16v2m0-20v2M2 12h2m-2 5h2M2 7h2m16 5h2m-2 5h2M20 7h2M7 20v2M7 2v2' }], ['rect', { width: '16', height: '16', x: '4', y: '4', rx: '2' }], ['rect', { width: '8', height: '8', x: '8', y: '8', rx: '1' }]],
  'domain-algorithms': [['circle', { cx: '12', cy: '18', r: '3' }], ['circle', { cx: '6', cy: '6', r: '3' }], ['circle', { cx: '18', cy: '6', r: '3' }], ['path', { d: 'M18 9v2c0 .6-.4 1-1 1H7c-.6 0-1-.4-1-1V9m6 3v3' }]],
  'domain-design': [['path', { d: 'M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z' }], ['path', { d: 'M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12' }], ['path', { d: 'M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17' }]],
  'domain-frontend': [['rect', { width: '18', height: '7', x: '3', y: '3', rx: '1' }], ['rect', { width: '7', height: '7', x: '3', y: '14', rx: '1' }], ['rect', { width: '7', height: '7', x: '14', y: '14', rx: '1' }]],
  'domain-backend': [['rect', { width: '20', height: '8', x: '2', y: '2', rx: '2', ry: '2' }], ['rect', { width: '20', height: '8', x: '2', y: '14', rx: '2', ry: '2' }], ['path', { d: 'M6 6h.01M6 18h.01' }]],
  'domain-ai': [['path', { d: 'M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594zM20 2v4m2-2h-4' }], ['circle', { cx: '4', cy: '20', r: '2' }]],
  'domain-projects': [['path', { d: 'M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09' }], ['path', { d: 'M9 12a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.4 22.4 0 0 1-4 2z' }], ['path', { d: 'M9 12H4s.55-3.03 2-4c1.62-1.08 5 .05 5 .05' }]],
  'domain-career': [['path', { d: 'M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16' }], ['rect', { width: '20', height: '14', x: '2', y: '6', rx: '2' }]],
  'domain-tools': [['path', { d: 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z' }]],
  'focus': [['path', { d: 'M12 5v16m8.001-2A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2a5 5 0 0 1 4-2z' }]],
  'rail-collapse': [['path', { d: 'm11 17l-5-5l5-5m7 10l-5-5l5-5' }]],
  'rail-expand': [['path', { d: 'm6 17l5-5l-5-5m7 10l5-5l-5-5' }]],
  'menu': [['path', { d: 'M4 5h16M4 12h16M4 19h16' }]],
  'toc': [['path', { d: 'M3 5h.01M3 12h.01M3 19h.01M8 5h13M8 12h13M8 19h13' }]],
  'gaps': [['path', { d: 'M15.39 4.39a1 1 0 0 0 1.68-.474a2.5 2.5 0 1 1 3.014 3.015a1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474a2.5 2.5 0 1 0-3.014 3.015a1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474a2.5 2.5 0 1 1-3.014-3.015a1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474a2.5 2.5 0 1 0 3.014-3.015a1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z' }]],
  'bookmark': [['path', { d: 'M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z' }]],
  'bookmark-fill': [['path', { d: 'M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z' }]],
  'updates': [['path', { d: 'M3 12a9 9 0 1 0 9-9a9.75 9.75 0 0 0-6.74 2.74L3 8' }], ['path', { d: 'M3 3v5h5m4-1v5l4 2' }]],
  'moon': [['path', { d: 'M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401' }]],
  'sun': [['circle', { cx: '12', cy: '12', r: '4' }], ['path', { d: 'M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41' }]],
  'lock': [['rect', { width: '18', height: '11', x: '3', y: '11', rx: '2', ry: '2' }], ['path', { d: 'M7 11V7a5 5 0 0 1 10 0v4' }]],
  'lock-open': [['rect', { width: '18', height: '11', x: '3', y: '11', rx: '2', ry: '2' }], ['path', { d: 'M7 11V7a5 5 0 0 1 9.9-1' }]],
  'search': [['path', { d: 'm21 21l-4.34-4.34' }], ['circle', { cx: '11', cy: '11', r: '8' }]],
  'locate': [['circle', { cx: '12', cy: '12', r: '10' }], ['path', { d: 'M22 12h-4M6 12H2m10-6V2m0 20v-4' }]],
  'collapse-all': [['path', { d: 'm7 20l5-5l5 5M7 4l5 5l5-5' }]],
  'expand-all': [['path', { d: 'm7 15l5 5l5-5M7 9l5-5l5 5' }]],
  'copy': [['rect', { width: '14', height: '14', x: '8', y: '8', rx: '2', ry: '2' }], ['path', { d: 'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2' }]],
  'check': [['path', { d: 'M20 6L9 17l-5-5' }]],
  'plus-circle': [['circle', { cx: '12', cy: '12', r: '10' }], ['path', { d: 'M8 12h8m-4-4v8' }]],
  'check-circle': [['circle', { cx: '12', cy: '12', r: '10' }], ['path', { d: 'm16 9l-5.5 5.5L8 12' }]],
  'close': [['path', { d: 'M18 6L6 18M6 6l12 12' }]],
  'plus': [['path', { d: 'M5 12h14m-7-7v14' }]],
  'minus': [['path', { d: 'M5 12h14' }]],
  'arrow-left': [['path', { d: 'm12 19l-7-7l7-7m7 7H5' }]],
  'arrow-right': [['path', { d: 'M5 12h14m-7-7l7 7l-7 7' }]],
  'arrow-up': [['path', { d: 'm5 12l7-7l7 7m-7 7V5' }]],
  'caret-right': [['path', { d: 'm9 18l6-6l-6-6' }]],
  'caret-left': [['path', { d: 'm15 18l-6-6l6-6' }]],
  'caret-down': [['path', { d: 'm6 9l6 6l6-6' }]],
  'sort': [['path', { d: 'm21 16l-4 4l-4-4m4 4V4M3 8l4-4l4 4M7 4v16' }]],
  'group': [['path', { d: 'M3 6h18M7 12h14M7 18h14M3 12h.01M3 18h.01' }]],
  'reset': [['path', { d: 'M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5' }]],
} as const satisfies Record<string, readonly IconNode[]>

export type IconName = keyof typeof ICONS

/** 根据领域 id 解析对应的全局图标名称，未知领域回退到默认罗盘图标。 */
export function domainIcon(id: string): IconName {
  const key = `domain-${id}` as IconName
  return key in ICONS ? key : 'domain-start'
}

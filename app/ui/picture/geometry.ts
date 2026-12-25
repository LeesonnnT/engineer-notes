/** 看大图时的几何计算。单位是屏幕像素：x、y 是图片左上角的位置，scale 是相对原图的倍数。 */
export interface Size { width: number, height: number }
export interface Point { x: number, y: number }
export interface View extends Point { scale: number }

export interface Levels {
  /** 整张放进屏幕，也是能缩到的最小。 */
  whole: number
  /** 刚打开时的大小。 */
  start: number
  /** 点一下放大到的大小。 */
  near: number
  max: number
}

/** 图片离屏幕边缘至少留这么多。 */
const EDGE = 12
/** 放大后，图片上边可以往下拖到这里，不会一直被右上角的按钮挡住。 */
const BELOW_BUTTONS = 72
/** 整张放进屏幕后长边还不到 SMALL，字多半看不清，就直接打开到长边 READABLE。手机上基本都是这样。 */
const SMALL = 720
const READABLE = 900
/** 小图最多放大这么多倍来填屏幕，再大就发虚了。 */
const SHARP = 1.5
/** 拖过头时，只跟着手指走这么多。 */
const RESISTANCE = 0.35

export function levels(picture: Size, screen: Size): Levels {
  const whole = Math.min((screen.width - EDGE * 2) / picture.width, (screen.height - EDGE * 2) / picture.height, SHARP)
  const longest = Math.max(picture.width, picture.height)
  const start = longest * whole >= SMALL ? whole : Math.max(whole, Math.min(1, READABLE / longest))
  const near = start > whole * 1.5 ? start : Math.min(Math.max(1, whole * 1.6), whole * 2.5)
  return { whole, start, near, max: Math.max(2, near * 3) }
}

/** 以屏幕上的一点为中心缩放，这一点下面的内容不动。 */
export function zoomAt(view: View, at: Point, scale: number): View {
  const ratio = scale / view.scale
  return { scale, x: at.x - (at.x - view.x) * ratio, y: at.y - (at.y - view.y) * ratio }
}

/** 松手后应该停的位置：放得下就居中，放不下就不让边缘离开屏幕。 */
export function rest(view: View, picture: Size, screen: Size): View {
  const along = (at: number, size: number, space: number, before: number) =>
    size <= space - EDGE * 2 + 0.5 ? (space - size) / 2 : Math.min(before, Math.max(space - size - EDGE, at))
  return {
    scale: view.scale,
    x: along(view.x, picture.width * view.scale, screen.width, EDGE),
    y: along(view.y, picture.height * view.scale, screen.height, BELOW_BUTTONS),
  }
}

/** 手还没松开时显示的位置：拖过头、缩过头都会越来越拉不动。 */
export function resist(view: View, at: Point, picture: Size, screen: Size, { whole, max }: Levels): View {
  const limit = Math.min(max, Math.max(whole, view.scale))
  const held = zoomAt(view, at, limit * (view.scale / limit) ** RESISTANCE)
  const settled = rest(held, picture, screen)
  return { scale: held.scale, x: settled.x + (held.x - settled.x) * RESISTANCE, y: settled.y + (held.y - settled.y) * RESISTANCE }
}

export function covers(view: View, picture: Size, at: Point): boolean {
  const x = (at.x - view.x) / view.scale
  const y = (at.y - view.y) / view.scale
  return x >= 0 && y >= 0 && x <= picture.width && y <= picture.height
}

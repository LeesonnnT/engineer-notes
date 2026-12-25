/** 立体图的几何计算。单位是设计稿像素，由 CSS 变量 --u 换算成实际大小。 */
export const PLATE = 300
const GAP = 6
const CENTER = 318
/** 板子绕 X 轴转了 58°，竖直方向按 sin58° 压缩。 */
const SQUASH = 0.848
/** 选中一层时，上面的层一起抬起这么高，露出选中的板面。 */
const OPEN = 58

export interface StackGeometry {
  /** 第 i 层离地面的高度。 */
  lift: (i: number) => number
  /** 第 i 层右侧标签的竖直位置。 */
  labelTop: (i: number) => number
}

export function stackGeometry(layerCount: number, selectedLayer: number): StackGeometry {
  const step = Math.min(62, 310 / Math.max(1, layerCount - 1))
  const lift = (i: number) => i * step + (selectedLayer >= 0 && i > selectedLayer ? OPEN : 0)
  return { lift, labelTop: i => CENTER + PLATE / 2 - lift(i) * SQUASH }
}

/** 同一层里有几个领域，就把板子平分成几块。 */
export function splitPlate(count: number, i: number): { left: number, width: number } {
  const width = (PLATE - GAP * (count - 1)) / count
  return { left: i * (width + GAP), width }
}

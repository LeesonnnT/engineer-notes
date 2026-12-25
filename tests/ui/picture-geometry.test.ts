import { describe, expect, it } from 'vitest'
import { covers, levels, resist, rest, zoomAt } from '../../app/ui/picture/geometry.ts'

const laptop = { width: 1366, height: 768 }
const phone = { width: 390, height: 844 }
const diagram = { width: 2094, height: 1570 }

describe('看大图', () => {
  it('电脑上先看整张，手机上直接放大到能看清字', () => {
    const wide = levels(diagram, laptop)
    expect(wide.start).toBe(wide.whole)
    expect(diagram.height * wide.whole).toBeLessThanOrEqual(laptop.height)
    expect(wide.near).toBe(1)

    const narrow = levels(diagram, phone)
    expect(diagram.width * narrow.whole).toBeLessThanOrEqual(phone.width)
    expect(diagram.width * narrow.start).toBeCloseTo(900)
    expect(narrow.near).toBe(narrow.start)
  })

  it('小图不会被放得很糊，点一下总有明显变化', () => {
    expect(levels({ width: 87, height: 43 }, laptop).whole).toBe(1.5)
    for (const width of [87, 300, 400, 606, 1200, 4096]) {
      for (const screen of [laptop, phone, { width: 1280, height: 560 }, { width: 2560, height: 1300 }]) {
        const { whole, start, near, max } = levels({ width, height: width * 0.75 }, screen)
        expect(near / whole).toBeGreaterThanOrEqual(1.5)
        expect(start).toBeGreaterThanOrEqual(whole)
        expect(max).toBeGreaterThan(near)
      }
    }
  })

  it('缩放时，点的地方不动', () => {
    const at = { x: 200, y: 300 }
    const before = { scale: 0.2, x: 40, y: 100 }
    const after = zoomAt(before, at, 0.8)
    const under = (v: typeof before) => [(at.x - v.x) / v.scale, (at.y - v.y) / v.scale]
    expect(under(after)[0]).toBeCloseTo(under(before)[0]!)
    expect(under(after)[1]).toBeCloseTo(under(before)[1]!)
  })

  it('放得下就居中，放不下就不让边缘离开屏幕', () => {
    expect(rest({ scale: 0.1, x: -900, y: 5 }, diagram, phone).x).toBeCloseTo((390 - 209.4) / 2)
    const far = rest({ scale: 1, x: 500, y: -5000 }, diagram, laptop)
    expect(far.x).toBe(12)
    expect(far.y).toBe(768 - 1570 - 12)
    expect(rest({ scale: 1, x: -100, y: -100 }, diagram, laptop)).toEqual({ scale: 1, x: -100, y: -100 })
  })

  it('范围内拖动完全跟手，拖过头和缩过头会有阻力', () => {
    const limits = levels(diagram, laptop)
    const at = { x: 600, y: 300 }
    expect(resist({ scale: 1, x: -100, y: -100 }, at, diagram, laptop, limits)).toEqual({ scale: 1, x: -100, y: -100 })
    expect(resist({ scale: 1, x: 112, y: -100 }, at, diagram, laptop, limits).x).toBeCloseTo(12 + 100 * 0.35)
    const small = resist({ scale: limits.whole / 2, x: 300, y: 200 }, at, diagram, laptop, limits).scale
    expect(small).toBeGreaterThan(limits.whole / 2)
    expect(small).toBeLessThan(limits.whole)
  })

  it('分得清点在图上还是空白处', () => {
    const view = { scale: 0.5, x: 100, y: 50 }
    expect(covers(view, { width: 200, height: 100 }, { x: 150, y: 80 })).toBe(true)
    expect(covers(view, { width: 200, height: 100 }, { x: 210, y: 80 })).toBe(false)
  })
})

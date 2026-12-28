import { computed, onBeforeUnmount, ref, shallowRef } from 'vue'
import { covers, levels, resist, rest, zoomAt } from './geometry.ts'
import type { Point, Size, View } from './geometry.ts'

/** 某一刻图片显示成什么样，round 是屏幕上看到的圆角。 */
export interface Frame extends View { round: number }

const OPEN = 320
const CLOSE = 260
const STEP = 280
/** 甩出去后滑行的时间。滑行距离按速度换算，松手那一刻速度正好接上。 */
const GLIDE = 600

/** 看大图的缩放和拖动：鼠标、触屏、键盘都改同一个画面，动画随时可以被下一个动作接手。 */
export function usePictureView(picture: Size, first: Frame, onBlank: () => void) {
  const frame = shallowRef(first)
  const dragging = ref(false)
  const screen = shallowRef<Size>({ width: 1, height: 1 })
  const limits = computed(() => levels(picture, screen.value))
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches

  let target = first
  let timer = 0
  let locked = true
  let gliding = false

  function moveTo(next: Frame, ms: number): Promise<void> {
    cancelAnimationFrame(timer)
    gliding = false
    target = next
    const from = frame.value
    if (still) {
      frame.value = next
      return Promise.resolve()
    }
    return new Promise((resolve) => {
      const begin = performance.now()
      const step = (now: number) => {
        const left = 1 - Math.min(1, Math.max(0, (now - begin) / ms))
        const mix = (key: keyof Frame) => next[key] + (from[key] - next[key]) * left ** 4
        frame.value = { scale: mix('scale'), x: mix('x'), y: mix('y'), round: mix('round') }
        if (left) timer = requestAnimationFrame(step)
        else resolve()
      }
      timer = requestAnimationFrame(step)
    })
  }

  const settle = (view: View, ms: number) => moveTo({ ...rest(view, picture, screen.value), round: 0 }, ms)
  const within = (scale: number) => Math.min(limits.value.max, Math.max(limits.value.whole, scale))
  const zoomTo = (scale: number, at: Point, ms = STEP) => settle(zoomAt(target, at, within(scale)), ms)
  const middle = () => ({ x: screen.value.width / 2, y: screen.value.height / 2 })
  const zoomBy = (factor: number) => zoomTo(target.scale * factor, middle())

  async function open(size: Size, at: Point) {
    screen.value = size
    await zoomTo(limits.value.start, at, OPEN)
    locked = false
  }
  function close(to: Frame) {
    locked = true
    return moveTo(to, CLOSE)
  }
  function resize(size: Size) {
    const wasWhole = target.scale <= limits.value.whole * 1.01
    screen.value = size
    if (!locked) zoomTo(wasWhole ? limits.value.whole : target.scale, middle())
  }

  // 触屏和鼠标拖动。held 是手指真正拖到的位置，画面上显示的会带一点阻力。
  const fingers = new Map<number, Point>()
  let held: View = first
  let start: Point = first
  let last: Point = first
  let moved = false
  let trail: (Point & { time: number })[] = []
  let toggled = 0
  /** 这一下按住的是滑行中的图，只让它停下，不算点击。 */
  let caught = false

  function grip() {
    const [a, b] = [...fingers.values()]
    if (!b) return { ...a!, spread: 0 }
    return { x: (a!.x + b.x) / 2, y: (a!.y + b.y) / 2, spread: Math.hypot(a!.x - b.x, a!.y - b.y) }
  }

  function down(event: PointerEvent) {
    if (locked || event.button) return
    ;(event.currentTarget as Element).setPointerCapture(event.pointerId)
    cancelAnimationFrame(timer)
    const at = { x: event.clientX, y: event.clientY }
    if (!fingers.size) {
      held = frame.value
      start = at
      moved = false
      caught = gliding
    }
    else { moved = true }
    fingers.set(event.pointerId, at)
    last = grip()
    trail = []
    dragging.value = true
  }

  function move(event: PointerEvent) {
    if (!fingers.has(event.pointerId)) return
    const before = grip()
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const now = grip()
    moved ||= Math.hypot(now.x - start.x, now.y - start.y) > 6
    if (!moved) return
    held = zoomAt(held, before, before.spread ? held.scale * now.spread / before.spread : held.scale)
    held = { ...held, x: held.x + now.x - before.x, y: held.y + now.y - before.y }
    last = now
    trail = [...trail.filter(p => event.timeStamp - p.time < 80), { x: now.x, y: now.y, time: event.timeStamp }]
    frame.value = { ...resist(held, now, picture, screen.value, limits.value), round: 0 }
  }

  function speed(time: number): Point {
    const [from, to] = [trail[0], trail.at(-1)]
    if (!from || !to || to.time - from.time < 8 || time - to.time > 60) return { x: 0, y: 0 }
    return { x: (to.x - from.x) / (to.time - from.time), y: (to.y - from.y) / (to.time - from.time) }
  }

  function up(event: PointerEvent) {
    if (!fingers.delete(event.pointerId)) return
    if (fingers.size) {
      trail = []
      return
    }
    dragging.value = false
    const cancelled = event.type === 'pointercancel'
    if (!moved && !cancelled) return tap({ x: event.clientX, y: event.clientY })
    const { x, y } = cancelled ? { x: 0, y: 0 } : speed(event.timeStamp)
    const view = zoomAt(frame.value, last, within(frame.value.scale))
    if (!x && !y) return void settle(view, STEP)
    const stopped = settle({ ...view, x: view.x + x * GLIDE / 4, y: view.y + y * GLIDE / 4 }, GLIDE)
    gliding = true
    void stopped.then(() => { gliding = false })
  }

  function tap(at: Point) {
    if (caught) return void settle(frame.value, STEP)
    if (!covers(frame.value, picture, at)) return onBlank()
    // 习惯双击放大的人会连点两下，只算一次，不然放大又缩回去。
    if (performance.now() - toggled < 350) return void moveTo(target, STEP)
    toggled = performance.now()
    target = frame.value
    zoomTo(canShrink.value ? limits.value.whole : limits.value.near, at)
  }

  function wheel(event: WheelEvent) {
    if (locked || fingers.size) return
    const amount = event.deltaY * (event.deltaMode ? 16 : 1)
    zoomTo(target.scale * Math.exp(-amount * (event.ctrlKey ? 0.01 : 0.0018)), { x: event.clientX, y: event.clientY }, 140)
  }

  /** 处理了返回 true。 */
  function key(name: string): boolean {
    const pan = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[name]
    if (locked) return !!pan
    if (pan) settle({ ...target, x: target.x + pan[0]! * 120, y: target.y + pan[1]! * 120 }, STEP)
    else if (name === '+' || name === '=') zoomBy(1.5)
    else if (name === '-') zoomBy(1 / 1.5)
    else if (name === '0') zoomTo(limits.value.whole, middle())
    else return false
    return true
  }

  const canShrink = computed(() => frame.value.scale > limits.value.whole * 1.02)
  const canGrow = computed(() => frame.value.scale < limits.value.max * 0.98)
  const reset = () => zoomTo(limits.value.whole, middle())

  onBeforeUnmount(() => cancelAnimationFrame(timer))
  return { frame, dragging, canShrink, canGrow, open, close, resize, zoomBy, reset, key, down, move, up, wheel }
}

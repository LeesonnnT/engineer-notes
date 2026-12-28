import type { LayoutMode, PrefsPort, ReaderPrefs } from '../../core/ports.ts'
import type { Memory } from './index.ts'

const MODES = new Set<LayoutMode>(['full', 'rail', 'focus'])
const DEFAULT_PREFS: ReaderPrefs = { mode: 'full', outline: true }

function normalize(raw: unknown): ReaderPrefs {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_PREFS }
  const data = raw as Record<string, unknown>
  // 兼容旧版保存过的 topic 专题态，平滑迁移到图标窄轨 rail。
  const candidate = data.mode === 'topic' ? 'rail' : data.mode
  const mode = typeof candidate === 'string' && MODES.has(candidate as LayoutMode)
    ? (candidate as LayoutMode)
    : DEFAULT_PREFS.mode
  const outline = typeof data.outline === 'boolean' ? data.outline : DEFAULT_PREFS.outline
  return { mode, outline }
}

/** 在本机浏览器里记住桌面端阅读布局偏好。 */
export function createPrefsStore(memory: Memory): PrefsPort {
  function read(): ReaderPrefs {
    const raw = memory.read()
    if (!raw) return { ...DEFAULT_PREFS }
    try {
      return normalize(JSON.parse(raw))
    }
    catch {
      return { ...DEFAULT_PREFS }
    }
  }
  function save(patch: Partial<ReaderPrefs>) {
    const next = normalize({ ...read(), ...patch })
    memory.write(JSON.stringify(next))
  }
  return { read, save }
}

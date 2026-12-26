import { shallowRef } from 'vue'
import type { SyncPort, SyncState } from '../../core/ports.ts'
import type { ReadingStore } from '../browser-storage/readings.ts'
import { SyncDeniedError } from './index.ts'
import type { RemoteReadings } from './index.ts'

/** 自己记了、划掉了什么，马上存；往下读时进度一直在变，隔一会儿存一次。 */
const WAIT = { mark: 1500, progress: 30_000 }

export interface Sync extends SyncPort {
  start(remote: RemoteReadings): void
  stop(): void
  /** 现在就同步一次。 */
  run(): Promise<void>
}

/** 每次都先取最新的，和本机的合并，有不同才存回去。没连上时记录还在本机，下次再补。 */
export function createSync(store: ReadingStore, isOffered = true): Sync {
  const state = shallowRef<SyncState>('off')
  let remote: RemoteReadings | null = null
  let running: Promise<void> | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let due = Infinity

  async function exchange(remote: RemoteReadings) {
    for (let i = 0; i < 3; i++) {
      const { data, version } = await remote.read()
      const all = store.absorb(data)
      if (JSON.stringify(all) === JSON.stringify(data) || await remote.write(all, version)) return
    }
    throw new Error('别的设备一直在改，下次再存')
  }

  function run(): Promise<void> {
    if (!remote) return Promise.resolve()
    clearTimeout(timer)
    due = Infinity
    const mine = remote
    // 正在同步时又有改动，等这次完了再来一次。
    running = (running ?? Promise.resolve())
      .then(() => mine === remote ? exchange(mine) : undefined)
      .then(() => { if (remote) state.value = 'ok' })
      .catch((error) => { if (remote) state.value = error instanceof SyncDeniedError ? 'denied' : 'offline' })
    return running
  }

  store.onChange((change) => {
    const at = Date.now() + WAIT[change]
    if (!remote || at >= due) return
    clearTimeout(timer)
    due = at
    timer = setTimeout(run, WAIT[change])
  })

  return {
    isOffered,
    get state() { return state.value },
    run,
    start(next) {
      remote = next
      state.value = 'starting'
      void run()
    },
    stop() {
      remote = null
      clearTimeout(timer)
      due = Infinity
      state.value = 'off'
    },
  }
}

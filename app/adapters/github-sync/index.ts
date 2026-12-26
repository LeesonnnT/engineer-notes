import type { Readings } from '../../core/readings.ts'

/** 记录存在哪个 GitHub 仓库，用哪个令牌读写。 */
export interface SyncAccess {
  repo: string
  token: string
}

/** 令牌失效，或者没有权限读写这个仓库。 */
export class SyncDeniedError extends Error {
  override name = 'SyncDeniedError'
}

export interface RemoteReadings {
  read(): Promise<{ data: Readings, version?: string }>
  /** version 是读到时的版本。这期间别的设备改过就不写，返回 false。 */
  write(data: Readings, version?: string): Promise<boolean>
}

/** 记录是仓库里的一个文件，每改一次就是一次提交，以前的版本都能找回来。 */
export function createGithubReadings({ repo, token }: SyncAccess, request: typeof fetch = (...args) => fetch(...args)): RemoteReadings {
  const url = `https://api.github.com/repos/${repo}/contents/readings.json`
  const send = async (init: RequestInit) => {
    const response = await request(url, {
      ...init,
      cache: 'no-store',
      headers: { 'Accept': 'application/vnd.github+json', 'Authorization': `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28' },
    })
    if (response.status === 401) throw new SyncDeniedError('令牌失效了')
    return response
  }
  return {
    async read() {
      const response = await send({})
      // 第一次用，文件还没有。
      if (response.status === 404) return { data: { visits: [], later: [], wants: [] } }
      if (!response.ok) throw new Error(`没有取到记录：${response.status}`)
      const { content, sha } = await response.json() as { content: string, sha: string }
      const { visits = [], later = [], wants = [] } = JSON.parse(decode(content)) as Partial<Readings>
      return { data: { visits, later, wants }, version: sha }
    },
    async write(data, version) {
      const response = await send({
        method: 'PUT',
        // 一项一行，在 GitHub 上看历史时一眼能看出改了哪条。
        body: JSON.stringify({ message: '更新阅读记录', content: encode(JSON.stringify(data, null, 1)), sha: version }),
      })
      if (response.ok) return true
      if (response.status === 409 || response.status === 422) return false
      // 能读不能写，或者仓库不在令牌的范围里。
      if (response.status === 403 || response.status === 404) throw new SyncDeniedError('令牌没有写这个仓库的权限')
      throw new Error(`没有存上记录：${response.status}`)
    },
  }
}

const encode = (text: string) => btoa(Array.from(new TextEncoder().encode(text), b => String.fromCharCode(b)).join(''))
const decode = (text: string) => new TextDecoder().decode(Uint8Array.from(atob(text.replace(/\s/g, '')), c => c.charCodeAt(0)))

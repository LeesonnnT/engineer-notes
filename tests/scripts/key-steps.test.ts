import { existsSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { describe, expect, it } from 'vitest'
import { parseKey } from '../../app/core/sealed-box.ts'
import { setUpKeys } from '../../scripts/lib/key-steps.ts'

async function walk(choice: string) {
  const shown: string[] = [], copied: string[] = [], opened: string[] = []
  await setUpKeys('me/notes', {
    say: text => shown.push(text),
    ask: async (text) => { shown.push(text); return choice },
    copy: text => copied.push(text),
    open: url => opened.push(url),
  })
  return { shown: shown.join('\n'), copied, opened }
}
const leftovers = () => existsSync(tmpdir()) ? readdirSync(tmpdir()).filter(f => f.startsWith('engineer-notes-')) : []

describe('设置密钥', () => {
  it('第一次设置：每一步复制的内容和打开的页面都对得上，最后清空剪贴板', async () => {
    const before = leftovers()
    const { shown, copied, opened } = await walk('')
    expect(parseKey(copied[0]!)).toBeTruthy()
    expect(copied[1]).toMatch(/^ssh-ed25519 \S+ engineer-notes$/)
    expect(copied[2]).toMatch(/^-----BEGIN OPENSSH PRIVATE KEY-----[\s\S]+-----END OPENSSH PRIVATE KEY-----\s*$/)
    expect(copied[3]).toBe('')
    expect(opened).toEqual([
      'https://github.com/me/notes/settings/secrets/actions/new',
      'https://github.com/me/notes-locked/settings/keys/new',
      'https://github.com/me/notes/settings/secrets/actions/new',
    ])
    for (const secret of copied.slice(0, 3)) expect(shown).not.toContain(secret.trim())
    expect(leftovers()).toEqual(before)
  })

  it('只换密钥：不动读取私有仓库的那一把', async () => {
    const { copied, opened } = await walk('2')
    expect(parseKey(copied[0]!)).toBeTruthy()
    expect(copied.slice(1)).toEqual([''])
    expect(opened).toEqual(['https://github.com/me/notes/settings/secrets/actions'])
  })
})

import { describe, expect, it } from 'vitest'
import { CATALOG, WrongKeyError, createKey, createSealedBox, packJson, parseKey, unpackJson } from '../../app/core/sealed-box.ts'

const bytes = (text: string) => new TextEncoder().encode(text)
const text = (content: Uint8Array) => new TextDecoder().decode(content)

describe('密钥', () => {
  it('每次生成的都不一样，而且都认得', () => {
    const keys = Array.from({ length: 50 }, createKey)
    expect(new Set(keys).size).toBe(50)
    for (const key of keys) {
      expect(key).toMatch(/^([0-9A-Z]{5}-){4}[0-9A-Z]{5}$/)
      expect(parseKey(key)).toBe(key.replaceAll('-', ''))
    }
  })

  it('大小写、空格、看混的字母都能认', () => {
    expect(parseKey(' o1234-56789-abcde-fghjk-mnpql ')).toBe('0123456789ABCDEFGHJKMNPQ1')
  })

  it('自己想的短密码不能用', async () => {
    expect(parseKey('123456')).toBeNull()
    expect(parseKey('')).toBeNull()
    await expect(createSealedBox('hello')).rejects.toBeInstanceOf(WrongKeyError)
  })
})

describe('加密和还原', () => {
  const key = createKey()

  it('同一个密钥能还原，加密后看不出内容', async () => {
    const box = await createSealedBox(key), again = await createSealedBox(key.toLowerCase())
    const sealed = await box.seal('/a', bytes('面试复盘 interview'))
    expect(text(sealed)).not.toContain('interview')
    expect(text(await again.open('/a', sealed))).toBe('面试复盘 interview')
  })

  it('换了密钥、换了文件、改过一个字节都打不开', async () => {
    const box = await createSealedBox(key), other = await createSealedBox(createKey())
    const sealed = await box.seal('/a', bytes('内容'))
    const broken = sealed.slice()
    broken[broken.length - 1]! ^= 1
    await expect(other.open('/a', sealed)).rejects.toBeInstanceOf(WrongKeyError)
    await expect(box.open('/b', sealed)).rejects.toBeInstanceOf(WrongKeyError)
    await expect(box.open('/a', broken)).rejects.toBeInstanceOf(WrongKeyError)
    await expect(box.open('/a', bytes(''))).rejects.toBeInstanceOf(WrongKeyError)
  })

  it('内容没变，加密结果就不变；内容或文件不同，开头的起始值也不同', async () => {
    const box = await createSealedBox(key)
    const start = async (path: string, content: string) => String((await box.seal(path, bytes(content))).slice(0, 12))
    expect(await box.seal('/a', bytes('一'))).toEqual(await box.seal('/a', bytes('一')))
    expect(new Set([await start('/a', '一'), await start('/a', '二'), await start('/b', '一')]).size).toBe(3)
  })

  it('文件名看不出原来是什么，只有目录的名字固定', async () => {
    const box = await createSealedBox(key), other = await createSealedBox(createKey())
    expect(await box.nameOf('/data/notes/sliding-window.json')).toMatch(/^[0-9a-f]{32}$/)
    expect(await box.nameOf('/x')).not.toBe(await other.nameOf('/x'))
    expect(await box.nameOf(CATALOG)).toBe(await other.nameOf(CATALOG))
  })

  it('JSON 压缩后能原样还原', async () => {
    const value = { 标题: '滑动窗口', list: Array.from({ length: 500 }, () => '重复') }
    const packed = await packJson(value)
    expect(packed.length).toBeLessThan(200)
    expect(await unpackJson(packed)).toEqual(value)
  })
})

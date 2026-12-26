/**
 * 需要解锁的笔记怎么加密、怎么还原。生成网站的脚本和浏览器用同一份代码，不会对不上。
 * 只用 Node 和浏览器自带的算法：HKDF 从密钥派生，AES-GCM 加密，HMAC 起文件名。
 */

/** 去掉了容易看混的 I、L、O、U。 */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const KEY_LENGTH = 25
const IV_LENGTH = 12

type Bytes = Uint8Array<ArrayBuffer>

/** 目录的文件名是固定的。密钥输错时也能取到它，才分得清是密钥不对，还是网络断了。 */
export const CATALOG = '/data/catalog.json'

/** 同步阅读记录用的仓库和令牌。 */
export const SYNC = '/data/sync.json'

export class WrongKeyError extends Error {
  override name = 'WrongKeyError'
}

export interface SealedBox {
  /** 加密后的文件名，看不出原来是什么。 */
  nameOf(path: string): Promise<string>
  seal(path: string, content: Bytes): Promise<Bytes>
  /** 密钥不对，或者文件被改过，就抛出 WrongKeyError。 */
  open(path: string, sealed: Bytes): Promise<Bytes>
}

/** 生成一个新密钥，形如 7K2QX-… 五组，约 125 位随机，猜不出来。 */
export function createKey(): string {
  const picked = Array.from(crypto.getRandomValues(new Uint8Array(KEY_LENGTH)), n => ALPHABET[n % ALPHABET.length])
  return picked.join('').replace(/.{5}(?!$)/g, '$&-')
}

/** 大小写、空格、连字符和看混的字母都不计较。不是我们生成的格式就返回 null，挡住太短、容易猜的密码。 */
export function parseKey(text: string): string | null {
  const plain = text.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1')
  return plain.length === KEY_LENGTH && [...plain].every(c => ALPHABET.includes(c)) ? plain : null
}

export async function createSealedBox(text: string): Promise<SealedBox> {
  const key = parseKey(text)
  if (!key) throw new WrongKeyError('密钥格式不对')

  const source = await crypto.subtle.importKey('raw', encode(key), 'HKDF', false, ['deriveKey'])
  const derive = (use: string, algorithm: AesKeyGenParams | HmacKeyGenParams, usages: KeyUsage[]) =>
    crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: encode(`engineer-notes/${use}`) }, source, algorithm, false, usages)
  const [cipher, mark] = await Promise.all([
    derive('content', { name: 'AES-GCM', length: 256 }, ['encrypt', 'decrypt']),
    derive('names', { name: 'HMAC', hash: 'SHA-256', length: 256 }, ['sign']),
  ])
  const sign = async (...parts: Bytes[]) => new Uint8Array(await crypto.subtle.sign('HMAC', mark, join(parts)))

  return {
    async nameOf(path) {
      if (path === CATALOG) return 'catalog'
      return hex((await sign(encode(`name\0${path}`))).subarray(0, 16))
    },
    async seal(path, content) {
      // 起始值由内容算出来：没改过的笔记每次加密结果都一样，浏览器不用重新下载。
      const iv = (await sign(encode(`iv\0${path}\0`), content)).slice(0, IV_LENGTH)
      const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: encode(path) }, cipher, content)
      return join([iv, new Uint8Array(sealed)])
    },
    async open(path, sealed) {
      try {
        const iv = sealed.subarray(0, IV_LENGTH)
        return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: encode(path) }, cipher, sealed.subarray(IV_LENGTH)))
      }
      catch {
        throw new WrongKeyError('密钥不对，或者文件不完整')
      }
    },
  }
}

/** 加密后的内容压不动，所以 JSON 要先压缩再加密。 */
export function packJson(value: unknown): Promise<Bytes> {
  return pipe(encode(JSON.stringify(value)), new CompressionStream('gzip'))
}

export async function unpackJson<T>(packed: Bytes): Promise<T> {
  return JSON.parse(new TextDecoder().decode(await pipe(packed, new DecompressionStream('gzip')))) as T
}

async function pipe(bytes: Bytes, through: CompressionStream | DecompressionStream): Promise<Bytes> {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(through)).arrayBuffer())
}

function encode(text: string): Bytes {
  return new TextEncoder().encode(text)
}

function join(parts: Bytes[]): Bytes {
  const whole = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0))
  let at = 0
  for (const part of parts) {
    whole.set(part, at)
    at += part.length
  }
  return whole
}

const hex = (bytes: Bytes) => Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')

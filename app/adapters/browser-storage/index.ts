/** 浏览器里记住的一项内容。 */
export interface Memory {
  read(): string | null
  write(value: string): void
  clear(): void
}

/** 浏览器禁用了存储时什么都记不住，但不影响使用。 */
export function browserMemory(name: string): Memory {
  const quietly = <T>(use: (storage: Storage) => T): T | null => {
    try { return use(localStorage) }
    catch { return null }
  }
  return {
    read: () => quietly(storage => storage.getItem(name)),
    write: value => void quietly(storage => storage.setItem(name, value)),
    clear: () => void quietly(storage => storage.removeItem(name)),
  }
}

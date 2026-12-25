const WORDS = /[\p{Script=Han}]+|[\p{L}\p{N}_+#.]+/gu
const HAN = /^\p{Script=Han}/u

/**
 * 中文没有空格，按相邻两个字切开（「二进制」→ 二进、进制），英文和数字按单词切开。
 * 建索引和搜索必须用同一个函数。
 */
export function tokenize(text: string): string[] {
  const tokens: string[] = []
  for (const [run] of text.toLowerCase().matchAll(WORDS)) {
    if (!HAN.test(run)) {
      const word = run.replace(/^\.+|\.+$/g, '')
      if (word) tokens.push(word)
      continue
    }
    const chars = [...run]
    for (let i = 0; i < chars.length - 1; i++) tokens.push(chars[i]! + chars[i + 1]!)
    // 末尾的字单独留一份，只搜一个字时也能找到它。
    tokens.push(chars.at(-1)!)
  }
  return tokens
}

import { computed, ref, watch } from 'vue'
import type { SearchPort } from '../../core/ports.ts'
import type { KnowledgeIndex, NoteCard } from '../../core/types.ts'

/** 输入即搜。只保留最后一次输入的结果，先发后到的旧结果会被丢掉。 */
export function useNoteSearch(port: SearchPort, index: () => KnowledgeIndex) {
  const query = ref('')
  const slugs = ref<string[]>([])
  const failed = ref(false)
  const pending = ref(false)
  let latest = 0

  // 解锁后索引换成完整的那份，正在搜的词要重新找一遍。
  watch([query, index], async ([text]) => {
    const turn = ++latest
    if (!text.trim()) {
      slugs.value = []
      failed.value = pending.value = false
      return
    }
    pending.value = true
    try {
      const found = await port.search(text)
      if (turn !== latest) return
      slugs.value = found
      failed.value = false
    }
    catch {
      if (turn !== latest) return
      slugs.value = []
      failed.value = true
    }
    pending.value = false
  })

  const active = computed(() => query.value.trim() !== '')
  const results = computed(() => slugs.value.map(slug => index().notes[slug]).filter((n): n is NoteCard => !!n))
  const message = computed(() => {
    if (failed.value) return '搜索没有加载出来，刷新页面再试一次。'
    if (pending.value) return '正在找'
    return results.value.length ? '' : '没有找到，换个短一点的词试试。'
  })

  return { query, active, results, message }
}

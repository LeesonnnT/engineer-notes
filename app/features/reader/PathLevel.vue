<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, useId } from 'vue'
import { notesIn } from '../../core/queries.ts'
import type { Folder, NoteCard } from '../../core/types.ts'
import AppLink from '../../ui/AppLink.vue'
import PrivateMark from '../../ui/PrivateMark.vue'
import DropPanel from './DropPanel.vue'

/** 路径里的一层。点开列出里面的笔记，点分组就进到里面一层。path 是当前笔记所在的各层，用来标出来。 */
defineProps<{ folder: Folder, path: Folder[], note: NoteCard }>()

const id = useId()
const button = ref<HTMLElement>()
const panel = ref<InstanceType<typeof DropPanel>>()
const list = ref<HTMLElement>()
const isOpen = ref(false)

/** 一层层点进去的分组，最后一个是正在看的。第一次打开才有内容。 */
const entered = shallowRef<Folder[]>([])
const shown = computed(() => entered.value.at(-1))

async function show(folders: Folder[]) {
  entered.value = folders
  await nextTick()
  // 点过的那一行已经换掉了，用键盘的人从新列表的开头接着走。
  list.value?.querySelector<HTMLElement>('a, button')?.focus({ preventScroll: true })
}
function onToggle(open: boolean) {
  isOpen.value = open
  if (open) list.value?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' })
}
</script>

<template>
  <button ref="button" type="button" :popovertarget="id" class="h-8 min-w-0 truncate rounded-lg px-2 transition-colors hover:bg-hover hover:text-ink max-wide:h-11" :class="{ 'bg-hover text-ink': isOpen }"><slot /></button>
  <DropPanel :id="id" ref="panel" :anchor="button" side="left" @open="entered = [folder]" @toggle="onToggle">
    <div v-if="shown" ref="list" class="-mx-1.5 -my-1 text-ink">
      <button v-if="entered.length > 1" type="button" class="row text-[.8125rem] text-mute" :aria-label="`${shown.name}，回到上一层`" @click="show(entered.slice(0, -1))">
        <svg class="size-3.5 shrink-0" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.75 3.5 5.25 7l3.5 3.5" /></svg>{{ shown.name }}
      </button>
      <p v-else class="row text-[.8125rem] text-mute">{{ shown.name }}</p>
      <ul>
        <li v-if="shown.note">
          <AppLink :to="`/notes/${shown.note.slug}`" :current="shown.note.slug === note.slug" class="row link" @click="panel?.hide()">
            <span class="min-w-0 flex-1">{{ shown.note.title }}</span><PrivateMark v-if="shown.note.isPrivate" />
          </AppLink>
        </li>
        <li v-for="child in shown.children" :key="child.note?.slug ?? child.name">
          <button v-if="child.children.length" type="button" class="row link" :class="{ 'font-semibold': path.includes(child) }" @click="show([...entered, child])">
            <span class="min-w-0 flex-1">{{ child.name }}</span>
            <span class="shrink-0 text-[.8125rem] font-normal text-mute tabular-nums">{{ notesIn(child) }} 篇</span>
            <svg class="size-3.5 shrink-0 text-mute" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5.25 3.5 3.5 3.5-3.5 3.5" /></svg>
          </button>
          <AppLink v-else-if="child.note" :to="`/notes/${child.note.slug}`" :current="child.note.slug === note.slug" class="row link" @click="panel?.hide()">
            <span class="min-w-0 flex-1">{{ child.name }}</span><PrivateMark v-if="child.note.isPrivate" />
          </AppLink>
        </li>
      </ul>
    </div>
  </DropPanel>
</template>

<style scoped>
@reference "../../ui/styles/main.css";
.row { @apply flex min-h-9 w-full items-center gap-2 rounded-[.5625rem] px-2.5 py-1.5 leading-[1.45]; }
.link { @apply text-[.9375rem] transition-colors hover:bg-hover aria-[current]:bg-hover aria-[current]:font-semibold max-wide:min-h-11; }
button.row { @apply transition-colors hover:bg-hover hover:text-ink; }
</style>

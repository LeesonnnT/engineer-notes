<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Section } from '../../core/ports.ts'
import BackButton from './BackButton.vue'
import SectionButton from './SectionButton.vue'
import SectionList from './SectionList.vue'
import SectionPanel from './SectionPanel.vue'
import { flash, headingOf } from './flash.ts'
import { useTrail } from './trail.ts'
import type { Step } from './trail.ts'
import { useCurrentSection } from './useCurrentSection.ts'
import { useTucked } from './useTucked.ts'

/**
 * 正文这一栏：上方固定的一条是返回按钮、这篇在目录里的位置和小节按钮，中间是文章。
 * 窄屏上这一条只放位置，另外两个在顶栏里；往下读时收起来，往回滑一点就出来。
 * 屏幕够宽时小节列表直接放在文章右边，没有小节也留着位置，换一篇时文章不会左右挪动。
 */
const props = defineProps<{ slug: string, hash: string, sections: Section[], steps: Step[] }>()

/** 只有一两个小节的，一眼就看完了，不用列出来。 */
const sections = props.sections.length > 2 ? props.sections : []
const trail = useTrail()
const column = ref<HTMLElement>()
const { current, go } = useCurrentSection(sections, column)
const reading = computed(() => sections.find(s => s.id === current.value)?.title ?? '本篇小节')
const menu = ref<HTMLElement>()
const tucked = useTucked(column)

let leave: (() => void) | undefined
// 宽屏时滚动的是正文这一栏而不是整个窗口，带 # 的链接要自己滚过去。以前读到过哪，就以那里为准。
onMounted(() => {
  if (props.hash) headingOf(props.hash)?.scrollIntoView()
  leave = trail.arrive(props.slug, column.value!)
  land()
})
onBeforeUnmount(() => leave?.())
// 直接打开带 # 的网址时，# 要等页面接管完才补上，挂载时还看不到。
watch(() => props.hash, land)
/** 第一次跳到这个小节才亮，后退回来的不亮。 */
function land() {
  if (props.hash && history.state?.reading?.top === undefined) flash(headingOf(props.hash), 24)
}
function pick(id: string) {
  go(id)
  flash(document.getElementById(id), 24)
}
</script>

<template>
  <div ref="column" class="column px-[clamp(1.25rem,4vw,3.5rem)] pb-16 wide:thin-scroll wide:h-full">
    <div class="top" :class="{ tucked }">
      <div class="sheet h-full">
        <div class="flex h-full items-center gap-3">
          <BackButton v-if="steps.length" :steps="steps" class="-ml-3 max-w-60 shrink-0 max-wide:hidden" @back="trail.back" />
          <slot name="path" />
          <div v-if="sections.length" ref="menu" class="menu w-52 shrink-0 max-wide:hidden">
            <SectionButton class="ml-auto h-9 max-w-full px-3 text-mute hover:text-ink" :aria-label="reading === '本篇小节' ? reading : `本篇小节，正在看：${reading}`">{{ reading }}</SectionButton>
          </div>
        </div>
      </div>
    </div>
    <div class="sheet pt-1 wide:pt-5">
      <slot />
      <aside v-if="sections.length" class="side thin-scroll" data-scrolls>
        <SectionList :sections="sections" :current="current" @go="pick" />
      </aside>
    </div>
    <SectionPanel v-if="sections.length" :sections="sections" :current="current" :anchor="menu" @go="pick" />
  </div>
</template>

<style scoped>
.column { container: column / inline-size; }
.sheet { max-width: 45rem; margin-inline: auto; }
.side { display: none; }

.top { position: sticky; top: 0; z-index: 1; height: 2.75rem; background: var(--panel); }
/* 正文从下面滑过去时慢慢淡掉，不会被一条边切断 */
.top::after { content: ''; position: absolute; inset: 100% 0 auto; height: .75rem; background: linear-gradient(var(--panel), transparent); pointer-events: none; }

@container column (width >= 58rem) {
  .sheet { display: grid; grid-template-columns: 45rem minmax(0, 14rem); column-gap: 2rem; justify-content: center; max-width: none; }
  .menu { display: none; }
  .side { display: block; position: sticky; top: 3.5rem; align-self: start; max-height: calc(100dvh - 6rem); }
}

@media (width < 56rem) {
  .top { top: 3.5rem; margin: .625rem -1.25rem 0; padding: 0 1.25rem; transition: transform .24s var(--ease-settle), visibility 0s; }
  /* 收到顶栏后面去。用键盘走到这里时照样放出来 */
  .top.tucked:not(:focus-within) { transform: translateY(-100%); visibility: hidden; transition-delay: 0s, .24s; }
}
</style>

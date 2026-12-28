<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Section } from '../../core/ports.ts'
import AppIcon from '../../ui/AppIcon.vue'
import BackButton from './BackButton.vue'
import LayoutToggle from './LayoutToggle.vue'
import SectionButton from './SectionButton.vue'
import SectionList from './SectionList.vue'
import SectionPanel from './SectionPanel.vue'
import { flash, headingOf } from './flash.ts'
import { useReaderLayout } from './layout.ts'
import { onScrolled, progressRatioIn, scrollerOf } from './scrolling.ts'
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
const sections = computed(() => props.sections.length > 2 ? props.sections : [])
const trail = useTrail()
const layout = useReaderLayout()
const column = ref<HTMLElement>()
const { current, go } = useCurrentSection(sections, column)
const reading = computed(() => sections.value.find(s => s.id === current.value)?.title ?? '本篇小节')
const menu = ref<HTMLElement>()
const side = ref<HTMLElement>()
const sideFade = ref({ top: false, bottom: false })
const sectionPanel = ref<InstanceType<typeof SectionPanel>>()
const tucked = useTucked(column)

function updateSideFade() {
  const el = side.value
  if (!el) return
  sideFade.value = {
    top: el.scrollTop > 6,
    bottom: el.scrollTop + el.clientHeight < el.scrollHeight - 6,
  }
}

const progressBar = ref<HTMLElement>()
const showTop = ref(false)
let progressFrame = 0
function updateProgress() {
  progressFrame = 0
  if (!column.value) return
  const scroller = scrollerOf(column.value)
  showTop.value = scroller.scrollTop > 560
  const ratio = scroller.scrollTop > 4 ? progressRatioIn(column.value) : 0
  if (progressBar.value) {
    progressBar.value.style.transform = `scaleX(${ratio})`
    progressBar.value.style.opacity = ratio > 0 ? '1' : '0'
  }
}
function scrollToTop() {
  if (!column.value) return
  const scroller = scrollerOf(column.value)
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  scroller.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' })
}

let leave: (() => void) | undefined
let stopProgress: (() => void) | undefined
let sideResize: ResizeObserver | undefined
// 宽屏时滚动的是正文这一栏而不是整个窗口，带 # 的链接要自己滚过去。以前读到过哪，就以那里为准。
onMounted(() => {
  if (props.hash) headingOf(props.hash)?.scrollIntoView()
  leave = trail.arrive(props.slug, column.value!)
  updateProgress()
  updateSideFade()
  if (side.value && typeof ResizeObserver !== 'undefined') {
    sideResize = new ResizeObserver(updateSideFade)
    sideResize.observe(side.value)
  }
  stopProgress = onScrolled(column.value!, () => {
    sectionPanel.value?.hide()
    progressFrame ||= requestAnimationFrame(updateProgress)
  })
  land()
})
onBeforeUnmount(() => {
  leave?.()
  stopProgress?.()
  sideResize?.disconnect()
  cancelAnimationFrame(progressFrame)
})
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
    <div class="top" :class="[{ tucked }, layout?.mode.value === 'focus' ? 'wide:pr-28' : '']">
      <div class="sheet h-full">
        <div class="flex h-full items-center gap-2">
          <LayoutToggle class="-ml-2" />
          <span v-if="layout" class="h-3.5 w-px shrink-0 bg-line/90 max-wide:hidden" aria-hidden="true" />
          <BackButton v-if="steps.length" :steps="steps" class="-ml-1 max-w-44 shrink-0 max-wide:hidden" @back="trail.back" />
          <slot name="path" />
          <div v-if="sections.length" ref="menu" class="menu max-w-44 shrink-0 max-wide:hidden">
            <SectionButton class="ml-auto h-9 max-w-full px-3 text-mute hover:text-ink" :aria-label="reading === '本篇小节' ? reading : `本篇小节，正在看：${reading}`">{{ reading }}</SectionButton>
          </div>
        </div>
      </div>
      <div class="progress-track" aria-hidden="true">
        <div ref="progressBar" class="progress-bar" />
      </div>
    </div>
    <div class="sheet pt-1 wide:pt-5">
      <slot />
      <aside
        v-if="sections.length"
        ref="side"
        class="side"
        :class="{ 'fade-top': sideFade.top, 'fade-bottom': sideFade.bottom }"
        data-scrolls
        @scroll.passive="updateSideFade"
      >
        <SectionList :sections="sections" :current="current" @go="pick" />
      </aside>
    </div>
    <SectionPanel v-if="sections.length" ref="sectionPanel" :sections="sections" :current="current" :anchor="menu" @go="pick" />
    <button
      type="button"
      class="to-top"
      :class="{ visible: showTop }"
      :tabindex="showTop ? 0 : -1"
      aria-label="回到顶部"
      data-tip="回到顶部"
      data-tip-side="left"
      @click="scrollToTop"
    >
      <AppIcon name="arrow-up" class="size-[1.0625rem]" />
    </button>
  </div>
</template>

<style scoped>
.column { container: column / inline-size; }
.sheet { max-width: 45rem; margin-inline: auto; }
.side { display: none; }

.top { position: sticky; top: 0; z-index: 1; height: 2.75rem; background: var(--panel); }
/* 正文从下面滑过去时慢慢淡掉，不会被一条边切断 */
.top::after { content: ''; position: absolute; inset: 100% 0 auto; height: .75rem; background: linear-gradient(var(--panel), transparent); pointer-events: none; }

.progress-track { position: absolute; right: 0; bottom: 0; left: 0; height: 2px; pointer-events: none; }
.progress-bar {
  width: 100%;
  height: 100%;
  background: var(--accent, var(--focus));
  transform: scaleX(0);
  transform-origin: left center;
  opacity: 0;
  will-change: transform;
  transition: opacity .15s;
}

.to-top {
  position: fixed;
  right: 1.5rem;
  bottom: 1.5rem;
  z-index: 5;
  display: grid;
  width: 2.5rem;
  height: 2.5rem;
  place-items: center;
  border: 1px solid var(--line);
  border-radius: 9999px;
  background: var(--panel);
  color: var(--mute);
  box-shadow: 0 .375rem 1.25rem rgb(10 14 31 / .12);
  opacity: 0;
  pointer-events: none;
  transform: translateY(.375rem);
  transition: opacity .14s, transform .18s var(--ease-snappy), color .1s, background-color .1s;
}
:global(.dark) .to-top { background: var(--well); box-shadow: 0 .5rem 1.5rem rgb(0 0 0 / .45); }
.to-top:hover { background: var(--hover); color: var(--ink); }
.to-top.visible { opacity: 1; pointer-events: auto; transform: none; }
.to-top.visible:active { transform: scale(.93); }

@container column (width >= 58rem) {
  .sheet { display: grid; grid-template-columns: 45rem minmax(0, 14rem); column-gap: 2rem; justify-content: center; max-width: none; }
  .menu { display: none; }
  .side {
    display: block;
    position: sticky;
    /* 与顶栏 2.75rem + 正文区 wide:pt-5 (1.25rem) 对齐，开始滚动时大纲不会先往上窜一截 */
    top: 4rem;
    align-self: start;
    max-height: calc(100dvh - 6.5rem);
    padding-bottom: 1.5rem;
    overflow-y: auto;
    scrollbar-width: none;
  }
  .side::-webkit-scrollbar { display: none; }
  .side.fade-bottom { mask-image: linear-gradient(to bottom, #000 calc(100% - 2.75rem), transparent); }
  .side.fade-top { mask-image: linear-gradient(to bottom, transparent, #000 2rem); }
  .side.fade-top.fade-bottom { mask-image: linear-gradient(to bottom, transparent, #000 2rem, #000 calc(100% - 2.75rem), transparent); }
}

@media (width < 56rem) {
  .top { top: 3.5rem; margin: .625rem -1.25rem 0; padding: 0 1.25rem; transition: transform .24s var(--ease-settle), visibility 0s; }
  /* 收到顶栏后面去。用键盘走到这里时照样放出来 */
  .top.tucked:not(:focus-within) { transform: translateY(-100%); visibility: hidden; transition-delay: 0s, .24s; }
  .to-top { right: 1rem; bottom: 1.25rem; width: 2.75rem; height: 2.75rem; }
}
</style>

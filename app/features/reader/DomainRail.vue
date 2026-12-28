<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { DomainNode } from '../../core/types.ts'
import AppIcon from '../../ui/AppIcon.vue'
import { domainIcon } from '../../ui/icons.ts'

/**
 * 左侧领域栏（Claude 克制墨线风格）。
 * 全部领域使用统一的 1.5px 纯净墨线图标，消除多色视觉噪音；
 * 仅当前选中项以极柔浅底承托，并点亮一颗极克制的领域专属微色点呼应首页叠层色谱。
 */
const props = defineProps<{
  domains: DomainNode[]
  active: string
  muted?: boolean
  compact?: boolean
}>()
defineEmits<{ select: [id: string] }>()

const rail = ref<HTMLElement>()
const pill = ref({ top: 0, height: 0, visible: false })

async function measure() {
  await nextTick()
  const btn = rail.value?.querySelector<HTMLElement>('[aria-pressed="true"]')
  if (!btn || !btn.offsetHeight) {
    pill.value = { ...pill.value, visible: false }
    return
  }
  pill.value = { top: btn.offsetTop, height: btn.offsetHeight, visible: true }
}

let resize: ResizeObserver | undefined
onMounted(() => {
  void measure()
  if (rail.value && typeof ResizeObserver !== 'undefined') {
    resize = new ResizeObserver(() => void measure())
    resize.observe(rail.value)
  }
})
onBeforeUnmount(() => resize?.disconnect())
watch(() => [props.active, props.domains.length, props.compact], () => void measure())
</script>

<template>
  <div
    ref="rail"
    class="domain-rail relative flex w-full flex-col"
    :class="{ compact }"
  >
    <div
      class="pill"
      :class="{ muted, compact }"
      aria-hidden="true"
      :style="{
        transform: compact ? `translate(-50%, ${pill.top}px)` : `translateY(${pill.top}px)`,
        height: pill.height ? `${pill.height}px` : 'var(--row)',
        opacity: pill.visible ? 1 : 0,
      }"
    />
    <template v-for="(domain, i) in domains" :key="domain.id">
      <div
        v-if="i > 0 && domain.place !== domains[i - 1]!.place"
        class="my-1.5 border-t border-line/65"
        :class="compact ? 'mx-auto w-5' : 'mx-2'"
        aria-hidden="true"
      />
      <button
        type="button"
        :aria-pressed="domain.id === active"
        :aria-label="compact ? domain.name : undefined"
        :data-tip="compact ? domain.name : undefined"
        :data-tip-side="compact ? 'right' : undefined"
        class="domain-btn relative flex shrink-0 items-center rounded-lg transition-[background-color,color,transform] duration-120 active:scale-[.97]"
        :class="[
          compact ? 'mx-auto size-10 justify-center' : 'h-(--row) w-full gap-2.5 px-2.5',
          domain.id === active
            ? (muted
              ? (pill.visible ? 'font-medium text-ink/80' : 'fallback-muted font-medium text-ink/80')
              : (pill.visible ? 'is-active font-medium text-ink' : 'is-active fallback-pill font-medium text-ink'))
            : 'text-mute hover:bg-hover/65 hover:text-ink',
        ]"
        @click="$emit('select', domain.id)"
      >
        <AppIcon
          :name="domainIcon(domain.id)"
          class="domain-icon shrink-0 transition-opacity duration-150"
          :class="[
            compact ? 'size-[1.125rem]' : 'size-4',
            domain.id === active && !muted ? 'opacity-100' : 'opacity-75',
          ]"
        />
        <span :class="compact ? 'sr-only' : 'truncate'">{{ domain.name }}</span>
        <span
          v-if="domain.id === active && !muted"
          class="shrink-0 rounded-full transition-opacity duration-150"
          :class="compact ? 'absolute bottom-1 size-1' : 'ml-auto size-1.5'"
          :style="{ background: domain.color ?? 'var(--ink)' }"
          aria-hidden="true"
        />
      </button>
    </template>
  </div>
</template>

<style scoped>
.domain-rail { --row: 2.25rem; gap: .125rem; }
.domain-rail.compact { --row: 2.5rem; gap: .1875rem; align-items: center; }
@media (width < 56rem) { .domain-rail { --row: 2.75rem; } }
@media (width >= 56rem) and (height < 44rem) {
  .domain-rail { --row: 2.0625rem; gap: .0625rem; }
  .domain-rail.compact { --row: 2.25rem; gap: .125rem; }
  .domain-rail.compact .domain-btn { width: 2.25rem; height: 2.25rem; }
}

.domain-btn:hover .domain-icon { opacity: 1; }

/* Claude 式无边框极柔浅底：干净退后，把视觉焦点还给正文 */
.pill, .fallback-pill {
  background: color-mix(in srgb, var(--ink) 6.5%, transparent);
}
:global(.dark) .pill, :global(.dark) .fallback-pill {
  background: rgb(255 255 255 / .085);
}

.pill {
  position: absolute;
  inset: 0 0 auto;
  height: var(--row);
  border-radius: .5rem;
  will-change: transform;
  transition: transform .22s var(--ease-snappy), height .22s var(--ease-snappy), opacity .12s, background-color .18s ease-out;
}
.pill.compact {
  inset: 0 auto auto 50%;
  width: var(--row);
}
.pill.muted, .fallback-muted {
  background: color-mix(in srgb, var(--ink) 3.5%, transparent);
}
:global(.dark) .pill.muted, :global(.dark) .fallback-muted {
  background: rgb(255 255 255 / .045);
}
</style>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import type { Section } from '../../core/ports.ts'
import AppIcon from '../../ui/AppIcon.vue'
import DropPanel from './DropPanel.vue'
import SectionButton from './SectionButton.vue'
import SectionList from './SectionList.vue'
import { BAR_TOOLS, SECTION_PANEL } from './element-ids.ts'
import { useReaderLayout } from './layout.ts'

/** 右边放不下或用户收起大纲时，点按钮打开的悬浮面板。 */
defineProps<{ sections: Section[], current: string, anchor?: HTMLElement }>()
const emit = defineEmits<{ go: [id: string] }>()

const layout = useReaderLayout()
const mounted = ref(false)
onMounted(() => { mounted.value = true })

const panel = ref<InstanceType<typeof DropPanel>>()
const list = ref<InstanceType<typeof SectionList>>()

function pick(id: string) {
  panel.value?.hide()
  emit('go', id)
}
function pinToSide() {
  panel.value?.hide()
  layout?.toggleOutline()
}
defineExpose({ hide: () => panel.value?.hide() })
</script>

<template>
  <Teleport v-if="mounted" :to="`#${BAR_TOOLS}`">
    <SectionButton class="h-11 px-2.5" aria-label="本篇小节">小节</SectionButton>
  </Teleport>
  <DropPanel :id="SECTION_PANEL" ref="panel" :anchor="anchor" side="right" @toggle="list?.follow()">
    <div class="mb-2.5 flex items-center justify-between gap-2 pb-2 border-b border-line/70">
      <span class="text-[.75rem] font-medium text-mute">本篇大纲</span>
      <button
        v-if="layout && !layout.outline.value"
        type="button"
        class="inline-flex h-7 items-center gap-1 rounded-md px-2 text-[.75rem] text-mute transition-colors hover:bg-hover hover:text-ink max-wide:hidden"
        data-tip="恢复在右侧常驻显示"
        data-tip-side="left"
        @click="pinToSide"
      >
        <AppIcon name="rail-collapse" class="size-3.5" />
        <span>固定右侧</span>
      </button>
    </div>
    <SectionList ref="list" :sections="sections" :current="current" @go="pick" />
  </DropPanel>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import type { Section } from '../../core/ports.ts'
import DropPanel from './DropPanel.vue'
import SectionButton from './SectionButton.vue'
import SectionList from './SectionList.vue'
import { BAR_TOOLS, SECTION_PANEL } from './element-ids.ts'

/** 右边放不下小节列表时，点按钮打开的面板。 */
defineProps<{ sections: Section[], current: string, anchor?: HTMLElement }>()
const emit = defineEmits<{ go: [id: string] }>()

const mounted = ref(false)
onMounted(() => { mounted.value = true })

const panel = ref<InstanceType<typeof DropPanel>>()
const list = ref<InstanceType<typeof SectionList>>()

function pick(id: string) {
  panel.value?.hide()
  emit('go', id)
}
defineExpose({ hide: () => panel.value?.hide() })
</script>

<template>
  <Teleport v-if="mounted" :to="`#${BAR_TOOLS}`">
    <SectionButton class="h-11 px-2.5" aria-label="本篇小节">小节</SectionButton>
  </Teleport>
  <DropPanel :id="SECTION_PANEL" ref="panel" :anchor="anchor" side="right" @toggle="list?.follow()">
    <SectionList ref="list" :sections="sections" :current="current" @go="pick" />
  </DropPanel>
</template>

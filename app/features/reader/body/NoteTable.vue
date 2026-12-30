<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { groupAndSortRows, sortRowsMulti } from '../../../core/table-sort.ts'
import type { SortDirection, SortRule } from '../../../core/table-sort.ts'
import AppIcon from '../../../ui/AppIcon.vue'

defineOptions({ inheritAttrs: false })

const rootEl = ref<HTMLElement>()
const tableEl = ref<HTMLTableElement>()

const enabled = ref(false)
const colNames = ref<string[]>([])
const groupCol = ref<number | null>(null)
const groupDir = ref<SortDirection>('asc')
const sortRules = ref<SortRule[]>([])
const openMenu = ref<'group' | 'sort' | null>(null)

interface HeaderControl {
  th: HTMLTableCellElement
  ascBtn: HTMLButtonElement
  descBtn: HTMLButtonElement
  orderBadge: HTMLSpanElement
}

let originalRows: HTMLTableRowElement[] = []
let cellMatrix: string[][] = []
let headerControls: HeaderControl[] = []
const collapsedGroups = new Set<string>()
const cleanups: Array<() => void> = []

const hasActiveState = computed(() => groupCol.value !== null || sortRules.value.length > 0)
const availableSortCols = computed(() =>
  colNames.value
    .map((name, col) => ({ name, col }))
    .filter(c => !sortRules.value.some(r => r.col === c.col)),
)

function makeChevronSvg(up: boolean): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('viewBox', '0 0 12 7')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS(ns, 'path')
  path.setAttribute('d', up ? 'M2 5.5 6 1.5 10 5.5' : 'M2 1.5 6 5.5 10 1.5')
  path.setAttribute('stroke', 'currentColor')
  path.setAttribute('stroke-width', '1.75')
  path.setAttribute('stroke-linecap', 'round')
  path.setAttribute('stroke-linejoin', 'round')
  svg.append(path)
  return svg
}

function updateHeaderAttrs() {
  const multi = sortRules.value.length > 1
  headerControls.forEach(({ th, ascBtn, descBtn, orderBadge }, idx) => {
    const ruleIdx = sortRules.value.findIndex(r => r.col === idx)
    const rule = ruleIdx >= 0 ? sortRules.value[ruleIdx] : null
    th.setAttribute('aria-sort', rule?.dir === 'asc' ? 'ascending' : rule?.dir === 'desc' ? 'descending' : 'none')
    th.dataset.sort = rule?.dir ?? ''
    th.dataset.grouped = groupCol.value === idx ? 'true' : ''

    ascBtn.dataset.active = rule?.dir === 'asc' ? 'true' : 'false'
    ascBtn.setAttribute('aria-pressed', rule?.dir === 'asc' ? 'true' : 'false')
    ascBtn.dataset.tip = rule?.dir === 'asc' ? '当前升序，点击取消' : '按此列升序（Shift+点击叠加）'

    descBtn.dataset.active = rule?.dir === 'desc' ? 'true' : 'false'
    descBtn.setAttribute('aria-pressed', rule?.dir === 'desc' ? 'true' : 'false')
    descBtn.dataset.tip = rule?.dir === 'desc' ? '当前降序，点击取消' : '按此列降序（Shift+点击叠加）'

    orderBadge.textContent = multi && rule ? String(ruleIdx + 1) : ''
    orderBadge.hidden = !(multi && rule)
  })
}

function createGroupRow(label: string, key: string, count: number, colSpan: number, rows: HTMLTableRowElement[]): HTMLTableRowElement {
  const tr = document.createElement('tr')
  tr.className = 'group-row'
  tr.dataset.groupRow = 'true'
  if (collapsedGroups.has(key)) tr.dataset.collapsed = 'true'

  const td = document.createElement('td')
  td.colSpan = colSpan

  const btn = document.createElement('button')
  btn.type = 'button'
  btn.className = 'group-toggle'
  btn.setAttribute('aria-expanded', collapsedGroups.has(key) ? 'false' : 'true')

  const arrow = document.createElement('span')
  arrow.className = 'group-caret'
  arrow.setAttribute('aria-hidden', 'true')

  const title = document.createElement('span')
  title.className = 'group-label'
  title.textContent = label

  const badge = document.createElement('span')
  badge.className = 'group-count'
  badge.textContent = String(count)

  btn.append(arrow, title, badge)
  btn.addEventListener('click', () => {
    const willCollapse = !collapsedGroups.has(key)
    if (willCollapse) collapsedGroups.add(key)
    else collapsedGroups.delete(key)
    tr.dataset.collapsed = willCollapse ? 'true' : 'false'
    btn.setAttribute('aria-expanded', willCollapse ? 'false' : 'true')
    rows.forEach((row) => { row.hidden = willCollapse })
  })

  td.append(btn)
  tr.append(td)
  return tr
}

function renderTable() {
  const tbody = tableEl.value?.tBodies[0]
  if (!tbody || !originalRows.length) return

  tbody.querySelectorAll('tr[data-group-row]').forEach(el => el.remove())
  originalRows.forEach((row) => { row.hidden = false })

  if (groupCol.value !== null) {
    const groups = groupAndSortRows(cellMatrix, groupCol.value, groupDir.value, sortRules.value)
    const frag = document.createDocumentFragment()
    const colSpan = Math.max(1, headerControls.length)

    for (const group of groups) {
      const groupRows = group.indices.map(i => originalRows[i]!)
      const isCollapsed = collapsedGroups.has(group.key)
      frag.append(createGroupRow(group.label, group.key, groupRows.length, colSpan, groupRows))
      for (const row of groupRows) {
        row.hidden = isCollapsed
        frag.append(row)
      }
    }
    tbody.append(frag)
  }
  else if (sortRules.value.length > 0) {
    const order = sortRowsMulti(cellMatrix, sortRules.value)
    tbody.append(...order.map(i => originalRows[i]!))
  }
  else {
    tbody.append(...originalRows)
  }

  updateHeaderAttrs()
}

function setColumnDirection(col: number, dir: SortDirection, additive: boolean) {
  const existing = sortRules.value.findIndex(r => r.col === col)

  if (additive) {
    const next = [...sortRules.value]
    if (existing < 0) next.push({ col, dir })
    else if (next[existing]!.dir === dir) next.splice(existing, 1)
    else next[existing] = { col, dir }
    sortRules.value = next
  }
  else {
    if (sortRules.value.length === 1 && existing === 0 && sortRules.value[0]!.dir === dir) {
      sortRules.value = []
    }
    else {
      sortRules.value = [{ col, dir }]
    }
  }
  renderTable()
}

function toggleColumn(col: number, additive: boolean) {
  const existing = sortRules.value.findIndex(r => r.col === col)

  if (additive) {
    const next = [...sortRules.value]
    if (existing < 0) next.push({ col, dir: 'asc' })
    else if (next[existing]!.dir === 'asc') next[existing] = { col, dir: 'desc' }
    else next.splice(existing, 1)
    sortRules.value = next
  }
  else {
    if (sortRules.value.length === 1 && existing === 0) {
      sortRules.value = sortRules.value[0]!.dir === 'asc' ? [{ col, dir: 'desc' }] : []
    }
    else {
      sortRules.value = [{ col, dir: 'asc' }]
    }
  }
  renderTable()
}

function setGroup(col: number | null) {
  if (groupCol.value !== col) collapsedGroups.clear()
  groupCol.value = col
  groupDir.value = 'asc'
  openMenu.value = null
  renderTable()
}

function toggleGroupDir() {
  groupDir.value = groupDir.value === 'asc' ? 'desc' : 'asc'
  renderTable()
}

function addSortRule(col: number) {
  if (sortRules.value.some(r => r.col === col)) return
  sortRules.value = [...sortRules.value, { col, dir: 'asc' }]
  renderTable()
}

function toggleSortRuleDir(col: number) {
  sortRules.value = sortRules.value.map(r => r.col === col ? { ...r, dir: r.dir === 'asc' ? 'desc' : 'asc' } : r)
  renderTable()
}

function removeSortRule(col: number) {
  sortRules.value = sortRules.value.filter(r => r.col !== col)
  renderTable()
}

function resetAll() {
  groupCol.value = null
  groupDir.value = 'asc'
  sortRules.value = []
  collapsedGroups.clear()
  openMenu.value = null
  renderTable()
}

onMounted(() => {
  const table = tableEl.value
  const headRow = table?.tHead?.rows.length === 1 ? table.tHead.rows[0] : null
  const tbody = table?.tBodies[0]
  if (!table || !headRow || !tbody || tbody.rows.length < 2) return

  // 含合并单元格的复杂表格不启用分组与列排序，避免破坏结构。
  const hasSpan = [...table.querySelectorAll('th, td')].some(
    cell => (cell as HTMLTableCellElement).colSpan > 1 || (cell as HTMLTableCellElement).rowSpan > 1,
  )
  if (hasSpan) return

  originalRows = [...tbody.rows]
  const headers = [...headRow.cells]
  colNames.value = headers.map((th, i) => th.textContent?.trim() || `第 ${i + 1} 列`)
  cellMatrix = originalRows.map(row => headers.map((_, col) => row.cells[col]?.textContent?.trim() ?? ''))
  enabled.value = true

  headerControls = headers.map((th, idx) => {
    const colName = colNames.value[idx]!
    th.classList.add('sortable-th')

    const wrap = document.createElement('div')
    wrap.className = 'th-wrap'

    const labelBtn = document.createElement('button')
    labelBtn.type = 'button'
    labelBtn.className = 'th-label'
    labelBtn.dataset.tip = `点击切换排序（Shift+点击叠加多列）`
    labelBtn.dataset.tipSide = 'top'
    while (th.firstChild) labelBtn.append(th.firstChild)

    const arrows = document.createElement('span')
    arrows.className = 'th-arrows'

    const ascBtn = document.createElement('button')
    ascBtn.type = 'button'
    ascBtn.className = 'th-arrow th-asc'
    ascBtn.setAttribute('aria-label', `按${colName}升序`)
    ascBtn.dataset.tipSide = 'top'
    ascBtn.append(makeChevronSvg(true))

    const descBtn = document.createElement('button')
    descBtn.type = 'button'
    descBtn.className = 'th-arrow th-desc'
    descBtn.setAttribute('aria-label', `按${colName}降序`)
    descBtn.dataset.tipSide = 'top'
    descBtn.append(makeChevronSvg(false))

    arrows.append(ascBtn, descBtn)

    const orderBadge = document.createElement('span')
    orderBadge.className = 'th-order'
    orderBadge.hidden = true

    wrap.append(labelBtn, arrows, orderBadge)
    th.append(wrap)

    const onLabelClick = (e: MouseEvent) => {
      e.stopPropagation()
      toggleColumn(idx, e.shiftKey)
    }
    const onAscClick = (e: MouseEvent) => {
      e.stopPropagation()
      setColumnDirection(idx, 'asc', e.shiftKey)
    }
    const onDescClick = (e: MouseEvent) => {
      e.stopPropagation()
      setColumnDirection(idx, 'desc', e.shiftKey)
    }
    const onThClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest('button')) return
      toggleColumn(idx, e.shiftKey)
    }

    labelBtn.addEventListener('click', onLabelClick)
    ascBtn.addEventListener('click', onAscClick)
    descBtn.addEventListener('click', onDescClick)
    th.addEventListener('click', onThClick)
    cleanups.push(() => {
      labelBtn.removeEventListener('click', onLabelClick)
      ascBtn.removeEventListener('click', onAscClick)
      descBtn.removeEventListener('click', onDescClick)
      th.removeEventListener('click', onThClick)
    })

    return { th, ascBtn, descBtn, orderBadge }
  })

  const onOutsidePointer = (e: PointerEvent) => {
    if (openMenu.value && rootEl.value && !rootEl.value.contains(e.target as Node)) {
      openMenu.value = null
    }
  }
  const onEsc = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && openMenu.value) openMenu.value = null
  }
  document.addEventListener('pointerdown', onOutsidePointer)
  document.addEventListener('keydown', onEsc)
  cleanups.push(() => {
    document.removeEventListener('pointerdown', onOutsidePointer)
    document.removeEventListener('keydown', onEsc)
  })

  updateHeaderAttrs()
})

onBeforeUnmount(() => {
  cleanups.forEach(fn => fn())
  cleanups.length = 0
})
</script>

<template>
  <div ref="rootEl" class="note-table" :class="{ active: hasActiveState || openMenu }">
    <div v-if="enabled" class="table-bar">
      <div v-if="hasActiveState" class="active-pills">
        <span v-if="groupCol !== null" class="chip chip-group">
          <button type="button" class="chip-main" data-tip="切换分组升降序" data-tip-side="top" @click="toggleGroupDir">
            <AppIcon name="group" class="size-3.5" />
            <span>分组：{{ colNames[groupCol] }} {{ groupDir === 'asc' ? '↑' : '↓' }}</span>
          </button>
          <button type="button" class="chip-x" aria-label="取消分组" @click="setGroup(null)">
            <AppIcon name="close" class="size-3" />
          </button>
        </span>

        <span v-for="(rule, i) in sortRules" :key="rule.col" class="chip">
          <button type="button" class="chip-main" data-tip="点击切换升序 / 降序" data-tip-side="top" @click="toggleSortRuleDir(rule.col)">
            <span v-if="sortRules.length > 1" class="chip-idx">{{ i + 1 }}</span>
            <span>{{ colNames[rule.col] }} {{ rule.dir === 'asc' ? '↑' : '↓' }}</span>
          </button>
          <button type="button" class="chip-x" :aria-label="`移除按${colNames[rule.col]}排序`" @click="removeSortRule(rule.col)">
            <AppIcon name="close" class="size-3" />
          </button>
        </span>
      </div>

      <div class="bar-actions">
        <div class="menu-anchor">
          <button
            type="button"
            class="bar-btn"
            :class="{ on: groupCol !== null || openMenu === 'group' }"
            :aria-expanded="openMenu === 'group'"
            data-tip="按任意列分组折叠查看"
            data-tip-side="top"
            @click="openMenu = openMenu === 'group' ? null : 'group'"
          >
            <AppIcon name="group" class="size-3.5" />
            <span>分组</span>
          </button>

          <div v-if="openMenu === 'group'" class="popover" role="menu">
            <div class="pop-head">按列分组</div>
            <button type="button" class="pop-item" :class="{ selected: groupCol === null }" role="menuitem" @click="setGroup(null)">
              <span>不分组</span>
              <AppIcon v-if="groupCol === null" name="check" class="size-3.5" />
            </button>
            <button
              v-for="(name, idx) in colNames"
              :key="idx"
              type="button"
              class="pop-item"
              :class="{ selected: groupCol === idx }"
              role="menuitem"
              @click="setGroup(idx)"
            >
              <span>{{ name }}</span>
              <AppIcon v-if="groupCol === idx" name="check" class="size-3.5" />
            </button>
          </div>
        </div>

        <div class="menu-anchor">
          <button
            type="button"
            class="bar-btn"
            :class="{ on: sortRules.length > 0 || openMenu === 'sort' }"
            :aria-expanded="openMenu === 'sort'"
            data-tip="配置单列或多列组合排序"
            data-tip-side="top"
            @click="openMenu = openMenu === 'sort' ? null : 'sort'"
          >
            <AppIcon name="sort" class="size-3.5" />
            <span>多列排序</span>
          </button>

          <div v-if="openMenu === 'sort'" class="popover popover-sort" role="dialog" aria-label="多列排序配置">
            <div class="pop-head">排序规则（依次生效）</div>

            <div v-if="sortRules.length" class="rule-list">
              <div v-for="(rule, i) in sortRules" :key="rule.col" class="rule-row">
                <span class="rule-idx">{{ i + 1 }}</span>
                <span class="rule-name">{{ colNames[rule.col] }}</span>
                <button type="button" class="rule-dir" @click="toggleSortRuleDir(rule.col)">
                  {{ rule.dir === 'asc' ? '升序 ↑' : '降序 ↓' }}
                </button>
                <button type="button" class="rule-del" :aria-label="`移除${colNames[rule.col]}`" @click="removeSortRule(rule.col)">
                  <AppIcon name="close" class="size-3.5" />
                </button>
              </div>
            </div>
            <p v-else class="pop-empty">暂无排序，可点击下方列添加，或直接按住 Shift 点击表头叠加。</p>

            <div v-if="availableSortCols.length" class="pop-add">
              <div class="pop-subhead">添加排序列</div>
              <div class="add-chips">
                <button
                  v-for="item in availableSortCols"
                  :key="item.col"
                  type="button"
                  class="add-btn"
                  @click="addSortRule(item.col)"
                >
                  <AppIcon name="plus" class="size-3" />
                  <span>{{ item.name }}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <button
          v-if="hasActiveState"
          type="button"
          class="bar-btn bar-reset"
          data-tip="恢复表格原始顺序"
          data-tip-side="top"
          @click="resetAll"
        >
          <AppIcon name="reset" class="size-3.5" />
          <span>重置</span>
        </button>
      </div>
    </div>

    <div class="table-wrap">
      <table ref="tableEl" v-bind="$attrs">
        <slot />
      </table>
    </div>
  </div>
</template>

<style scoped>
.note-table {
  position: relative;
  margin-top: 1.25rem;
}
.note-table .table-wrap {
  margin-top: .25rem;
}

.table-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: .5rem;
  min-height: 1.75rem;
}
.active-pills {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .375rem;
}
.bar-actions {
  display: flex;
  align-items: center;
  gap: .25rem;
  margin-left: auto;
  opacity: .75;
  transition: opacity .14s;
}
.note-table:hover .bar-actions,
.note-table:focus-within .bar-actions,
.note-table.active .bar-actions {
  opacity: 1;
}
@media (hover: none) {
  .bar-actions { opacity: 1; }
}

.bar-btn {
  display: inline-flex;
  align-items: center;
  gap: .25rem;
  height: 1.75rem;
  padding-inline: .5rem;
  border-radius: .4375rem;
  color: var(--mute);
  font-size: .8125rem;
  transition: color .12s, background-color .12s, transform .1s;
}
.bar-btn:hover,
.bar-btn.on {
  background: var(--hover);
  color: var(--ink);
}
.bar-btn.on {
  color: var(--accent, var(--ink));
}
.bar-btn:active { transform: scale(.96); }
.bar-reset:hover { color: var(--ink); }

.chip {
  display: inline-flex;
  align-items: center;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--well);
  color: var(--ink);
  font-size: .75rem;
  line-height: 1;
  overflow: hidden;
}
.chip-group {
  border-color: color-mix(in srgb, var(--accent) 40%, var(--line));
  background: color-mix(in srgb, var(--accent) 10%, var(--well));
}
.chip-main {
  display: inline-flex;
  align-items: center;
  gap: .25rem;
  padding: .3125rem .4375rem .3125rem .5625rem;
  transition: background-color .12s;
}
.chip-main:hover { background: var(--hover); }
.chip-idx {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1rem;
  height: 1rem;
  padding-inline: .2rem;
  border-radius: 999px;
  background: color-mix(in srgb, var(--accent) 16%, transparent);
  color: var(--accent, var(--ink));
  font: 600 .6875rem/1 var(--font-mono);
}
.chip-x {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: .3125rem .4375rem .3125rem .25rem;
  color: var(--mute);
  transition: color .12s, background-color .12s;
}
.chip-x:hover {
  background: var(--hover);
  color: var(--ink);
}

.menu-anchor {
  position: relative;
}
.popover {
  position: absolute;
  top: calc(100% + .375rem);
  right: 0;
  z-index: 30;
  min-width: 10.5rem;
  padding: .375rem;
  border: 1px solid var(--line);
  border-radius: .75rem;
  background: var(--panel);
  box-shadow: 0 .5rem 1.75rem rgb(10 14 31 / .12);
}
:global(.dark) .popover {
  border-color: color-mix(in srgb, var(--track) 65%, var(--line));
  box-shadow: 0 .625rem 2rem rgb(0 0 0 / .48);
}
.popover-sort {
  min-width: 15.5rem;
  padding: .5rem;
}
.pop-head {
  padding: .25rem .5rem .375rem;
  color: var(--mute);
  font-size: .75rem;
  font-weight: 500;
}
.pop-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: .75rem;
  width: 100%;
  padding: .4375rem .5625rem;
  border-radius: .5rem;
  color: var(--ink);
  font-size: .875rem;
  text-align: left;
  transition: background-color .1s, color .1s;
}
.pop-item:hover { background: var(--hover); }
.pop-item.selected {
  color: var(--accent, var(--ink));
  font-weight: 500;
}

.rule-list {
  display: flex;
  flex-direction: column;
  gap: .25rem;
  margin-bottom: .5rem;
}
.rule-row {
  display: flex;
  align-items: center;
  gap: .375rem;
  padding: .3125rem .375rem;
  border-radius: .5rem;
  background: var(--well);
  font-size: .8125rem;
}
.rule-idx {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.125rem;
  height: 1.125rem;
  border-radius: 999px;
  background: color-mix(in srgb, var(--accent) 16%, transparent);
  color: var(--accent, var(--ink));
  font: 600 .6875rem/1 var(--font-mono);
}
.rule-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rule-dir {
  padding: .1875rem .4375rem;
  border-radius: .375rem;
  color: var(--mute);
  font-size: .75rem;
  white-space: nowrap;
  transition: background-color .1s, color .1s;
}
.rule-dir:hover {
  background: var(--hover);
  color: var(--ink);
}
.rule-del {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.375rem;
  height: 1.375rem;
  border-radius: .375rem;
  color: var(--mute);
  transition: background-color .1s, color .1s;
}
.rule-del:hover {
  background: var(--hover);
  color: var(--ink);
}
.pop-empty {
  margin: .125rem .5rem .5rem;
  color: var(--mute);
  font-size: .75rem;
  line-height: 1.5;
}
.pop-add {
  padding-top: .375rem;
  border-top: 1px solid var(--line);
}
.pop-subhead {
  padding: .125rem .375rem .375rem;
  color: var(--mute);
  font-size: .75rem;
}
.add-chips {
  display: flex;
  flex-wrap: wrap;
  gap: .25rem;
}
.add-btn {
  display: inline-flex;
  align-items: center;
  gap: .1875rem;
  padding: .25rem .5rem;
  border: 1px solid var(--line);
  border-radius: 999px;
  color: var(--ink);
  font-size: .75rem;
  transition: background-color .1s, border-color .1s;
}
.add-btn:hover {
  background: var(--hover);
  border-color: var(--track);
}

/* 可排序表头：保持细线双向折角视觉，同时支持上下独立点击（宽裕热区）+ 点标题循环 */
.table-wrap :deep(th.sortable-th) {
  padding: 0;
  vertical-align: middle;
  cursor: pointer;
  user-select: none;
  transition: color .12s, background-color .12s;
}
.table-wrap :deep(th.sortable-th:hover) {
  color: var(--ink);
  background: color-mix(in srgb, var(--hover) 50%, transparent);
}
.table-wrap :deep(th.sortable-th[data-sort='asc']),
.table-wrap :deep(th.sortable-th[data-sort='desc']),
.table-wrap :deep(th.sortable-th[data-grouped='true']) {
  color: var(--ink);
}
.table-wrap :deep(th.sortable-th[data-grouped='true']) {
  box-shadow: inset 0 -2px 0 color-mix(in srgb, var(--accent) 55%, transparent);
}
.table-wrap :deep(.th-wrap) {
  display: inline-flex;
  align-items: center;
  gap: .1875rem;
  min-height: 2.625rem;
  padding: .375rem .75rem .375rem .5rem;
}
.table-wrap :deep(th.sortable-th:first-child .th-wrap) {
  padding-left: .25rem;
}
.table-wrap :deep(.th-label) {
  display: inline-flex;
  align-items: center;
  min-height: 1.875rem;
  padding: 0;
  color: inherit;
  font: inherit;
  cursor: pointer;
  touch-action: manipulation;
}
.table-wrap :deep(.th-label:focus-visible) {
  outline: none;
  text-decoration: underline;
  text-decoration-color: var(--accent);
  text-underline-offset: .25em;
}
.table-wrap :deep(.th-arrows) {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.table-wrap :deep(.th-arrow) {
  display: inline-flex;
  justify-content: center;
  width: 1.375rem;
  height: .875rem;
  padding: 0;
  border-radius: .25rem;
  color: var(--mute);
  opacity: .44;
  cursor: pointer;
  touch-action: manipulation;
  transition: opacity .12s, color .12s, background-color .12s, transform .08s;
}
.table-wrap :deep(.th-asc) {
  align-items: flex-end;
  padding-bottom: 1.5px;
}
.table-wrap :deep(.th-desc) {
  align-items: flex-start;
  padding-top: 1.5px;
}
.table-wrap :deep(.th-arrow svg) {
  width: .6875rem;
  height: .40625rem;
}
.table-wrap :deep(th.sortable-th:hover .th-arrow) {
  opacity: .72;
}
.table-wrap :deep(.th-arrow:hover),
.table-wrap :deep(.th-arrow:focus-visible) {
  opacity: 1;
  color: var(--ink);
  background: var(--hover);
  outline: none;
}
.table-wrap :deep(.th-arrow:active) {
  transform: scale(.9);
}
.table-wrap :deep(.th-arrow[data-active='true']) {
  opacity: 1;
  color: var(--accent, var(--ink));
}
.table-wrap :deep(th.sortable-th[data-sort='asc'] .th-desc:not(:hover)),
.table-wrap :deep(th.sortable-th[data-sort='desc'] .th-asc:not(:hover)) {
  opacity: .28;
}
.table-wrap :deep(.th-order) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  min-width: 1rem;
  height: 1rem;
  padding-inline: .2rem;
  border-radius: 999px;
  background: color-mix(in srgb, var(--accent) 16%, transparent);
  color: var(--accent, var(--ink));
  font: 600 .6875rem/1 var(--font-mono);
}

/* 分组标题行样式 */
.table-wrap :deep(tr.group-row td) {
  padding: 0;
  border-bottom: 1px solid var(--line);
  background: color-mix(in srgb, var(--well) 78%, transparent);
}
.table-wrap :deep(tr.group-row:hover td) {
  background: var(--hover);
}
.table-wrap :deep(button.group-toggle) {
  display: flex;
  align-items: center;
  gap: .5rem;
  width: 100%;
  padding: .5rem .625rem .5rem .375rem;
  color: var(--ink);
  font-size: .875rem;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}
.table-wrap :deep(.group-caret) {
  width: .875rem;
  height: .875rem;
  flex-shrink: 0;
  background: var(--mute);
  transition: transform .14s;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23000' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4.5 6.2 8 9.8l3.5-3.6'/%3E%3C/svg%3E") no-repeat center / contain;
}
.table-wrap :deep(tr.group-row[data-collapsed='true'] .group-caret) {
  transform: rotate(-90deg);
}
.table-wrap :deep(.group-count) {
  padding: .0625rem .4375rem;
  border-radius: 999px;
  background: var(--panel);
  border: 1px solid var(--line);
  color: var(--mute);
  font: 500 .75rem/1.35 var(--font-mono);
}
</style>

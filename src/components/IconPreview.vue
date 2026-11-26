<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { t } from '@/i18n'
import { cn } from '@/lib/utils'
import { renderSvg } from '@/render/renderSvg'
import { useProjectStore } from '@/stores/project'
import { useUiStore, type StageBackground } from '@/stores/ui'
import type { Rect } from '@/types'

const store = useProjectStore()
const ui = useUiStore()

const svg = computed(() => renderSvg(store.project, store.assets, { size: 512, idPrefix: 'main' }))

// Stamp moment: replay the press animation whenever a different icon is chosen.
const pressKey = ref(0)
watch(
  () => JSON.stringify(store.project.icon),
  () => pressKey.value++,
)

const box = ref<HTMLElement>()
type Drag =
  | { kind: 'icon'; x: number; y: number; ox: number; oy: number }
  | { kind: 'area-move' | 'area-resize'; x: number; y: number; start: Rect }
const drag = ref<Drag | null>(null)
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

function onIconDown(e: PointerEvent) {
  if (ui.editArea || !store.project.icon) return
  const s = store.project.style
  drag.value = { kind: 'icon', x: e.clientX, y: e.clientY, ox: s.offsetX, oy: s.offsetY }
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}

function onAreaDown(e: PointerEvent, kind: 'area-move' | 'area-resize') {
  drag.value = { kind, x: e.clientX, y: e.clientY, start: { ...store.project.iconArea } }
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  e.stopPropagation()
}

function onMove(e: PointerEvent) {
  const d = drag.value
  if (!d || !box.value) return
  const size = box.value.getBoundingClientRect().width
  const dx = (e.clientX - d.x) / size
  const dy = (e.clientY - d.y) / size
  const p = store.project
  if (d.kind === 'icon') {
    p.style.offsetX = clamp(Math.round((d.ox + dx / p.iconArea.w) * 100) / 100, -1, 1)
    p.style.offsetY = clamp(Math.round((d.oy + dy / p.iconArea.h) * 100) / 100, -1, 1)
  } else if (d.kind === 'area-move') {
    p.iconArea = { ...d.start, x: clamp(d.start.x + dx, 0, 1 - d.start.w), y: clamp(d.start.y + dy, 0, 1 - d.start.h) }
  } else {
    p.iconArea = { ...d.start, w: clamp(d.start.w + dx, 0.05, 1 - d.start.x), h: clamp(d.start.h + dy, 0.05, 1 - d.start.y) }
  }
}

function onUp() {
  if (drag.value && drag.value.kind !== 'icon') void store.resample()
  drag.value = null
}

const areaStyle = computed(() => {
  const a = store.project.iconArea
  return { left: `${a.x * 100}%`, top: `${a.y * 100}%`, width: `${a.w * 100}%`, height: `${a.h * 100}%` }
})

const stageClass = computed(
  () =>
    ({
      auto: 'bg-desk text-foreground',
      light: 'bg-[#e9ecef] text-[#1d232b]',
      dark: 'bg-[#1e2227] text-[#e8ebee]',
      checker: 'checker text-foreground',
    })[ui.background],
)

const backgrounds = computed<{ v: StageBackground; label: string }[]>(() => [
  { v: 'auto', label: t('stage.auto') },
  { v: 'light', label: t('stage.light') },
  { v: 'dark', label: t('stage.dark') },
  { v: 'checker', label: t('stage.transparent') },
])
</script>

<template>
  <section :class="cn('relative flex flex-col items-center justify-center gap-5 px-6 pt-14 pb-8 transition-colors', stageClass)">
    <div class="absolute top-3 right-3 flex items-center gap-0.5 text-xs" role="radiogroup" :aria-label="t('stage.label')">
      <button
        v-for="b in backgrounds"
        :key="b.v"
        type="button"
        role="radio"
        :aria-checked="ui.background === b.v"
        :class="cn(
          'rounded-md px-2 py-1 transition-colors',
          ui.background === b.v ? 'bg-black/8 font-medium dark:bg-white/10' : 'opacity-60 hover:opacity-100',
        )"
        @click="ui.background = b.v"
      >{{ b.label }}</button>
    </div>

    <div
      ref="box"
      class="relative aspect-square w-full max-w-[min(440px,52vh)] touch-none select-none"
      :class="!ui.editArea && store.project.icon ? (drag ? 'cursor-grabbing' : 'cursor-grab') : ''"
      :title="!ui.editArea && store.project.icon ? t('stage.dragHint') : undefined"
      @pointerdown="onIconDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
    >
      <div :key="pressKey" class="stamp-press size-full [&>svg]:size-full" v-html="svg" />
      <div
        v-if="ui.editArea"
        class="absolute cursor-move border-2 border-dashed border-pink-500 bg-pink-500/10"
        :style="areaStyle"
        @pointerdown="onAreaDown($event, 'area-move')"
      >
        <span
          class="absolute -right-2 -bottom-2 size-4 cursor-nwse-resize rounded-full border-2 border-white bg-pink-500 shadow"
          :aria-label="t('area.resize')"
          @pointerdown="onAreaDown($event, 'area-resize')"
        />
      </div>
    </div>

    <!-- The folder name, set like a selected file label: it is the project name and the export filename. -->
    <label class="sr-only" for="folder-name">{{ t('stage.nameLabel') }}</label>
    <input
      id="folder-name"
      v-model="store.project.name"
      :placeholder="t('stage.namePlaceholder')"
      spellcheck="false"
      autocomplete="off"
      class="field-sizing-content max-w-full min-w-[6ch] rounded-md bg-transparent px-2 py-0.5 text-center text-2xl font-medium tracking-tight outline-none placeholder:opacity-40 hover:bg-black/5 focus:bg-folder focus:text-folder-ink focus-visible:outline-none dark:hover:bg-white/8"
    />
  </section>
</template>

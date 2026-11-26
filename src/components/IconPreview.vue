<script setup lang="ts">
import { computed, ref } from 'vue'
import { renderSvg } from '@/render/renderSvg'
import { useProjectStore } from '@/stores/project'
import type { Rect } from '@/types'

const props = defineProps<{ editArea: boolean; background: 'checker' | 'light' | 'dark' }>()
const store = useProjectStore()

const svg = computed(() => renderSvg(store.project, store.assets, { size: 512, idPrefix: 'main' }))

const box = ref<HTMLElement>()
type Drag =
  | { kind: 'icon'; x: number; y: number; ox: number; oy: number }
  | { kind: 'area-move' | 'area-resize'; x: number; y: number; start: Rect }
const drag = ref<Drag | null>(null)

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

function onIconDown(e: PointerEvent) {
  if (props.editArea || !store.project.icon) return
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
    const sx = e.shiftKey ? 0 : dx
    const sy = e.shiftKey ? 0 : dy
    p.style.offsetX = clamp(Math.round((d.ox + sx / p.iconArea.w) * 100) / 100, -1, 1)
    p.style.offsetY = clamp(Math.round((d.oy + sy / p.iconArea.h) * 100) / 100, -1, 1)
  } else if (d.kind === 'area-move') {
    p.iconArea = {
      ...d.start,
      x: clamp(d.start.x + dx, 0, 1 - d.start.w),
      y: clamp(d.start.y + dy, 0, 1 - d.start.h),
    }
  } else {
    p.iconArea = {
      ...d.start,
      w: clamp(d.start.w + dx, 0.05, 1 - d.start.x),
      h: clamp(d.start.h + dy, 0.05, 1 - d.start.y),
    }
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

const bgClass = computed(
  () =>
    ({
      checker: 'checker bg-card',
      light: 'bg-[#f6f5f4]',
      dark: 'bg-[#1e1e22]',
    })[props.background],
)
</script>

<template>
  <div :class="['relative grid place-items-center rounded-2xl border p-6 transition-colors', bgClass]">
    <div
      ref="box"
      class="relative aspect-square w-full max-w-[420px] touch-none select-none"
      :class="!editArea && store.project.icon ? (drag ? 'cursor-grabbing' : 'cursor-grab') : ''"
      @pointerdown="onIconDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
    >
      <div class="size-full [&>svg]:size-full" v-html="svg" />
      <div
        v-if="editArea"
        class="absolute cursor-move rounded-sm border-2 border-dashed border-pink-500 bg-pink-500/10"
        :style="areaStyle"
        @pointerdown="onAreaDown($event, 'area-move')"
      >
        <span class="absolute -top-6 left-0 rounded bg-pink-500 px-1.5 py-0.5 text-[10px] font-medium text-white">
          Icon-Bereich
        </span>
        <span
          class="absolute -right-2 -bottom-2 size-4 cursor-nwse-resize rounded-full border-2 border-white bg-pink-500 shadow"
          @pointerdown="onAreaDown($event, 'area-resize')"
        />
      </div>
    </div>
  </div>
</template>

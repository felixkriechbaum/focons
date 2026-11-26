<script setup lang="ts">
import { computed } from 'vue'
import { FlipHorizontal2, FlipVertical2, RotateCcw, RotateCw } from '@lucide/vue'
import ColorRow from '@/components/ColorRow.vue'
import SliderRow from '@/components/SliderRow.vue'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { autoColor } from '@/render/renderSvg'
import { useProjectStore } from '@/stores/project'
import type { StyleMode } from '@/types'

const store = useProjectStore()
const s = computed(() => store.project.style)
const isUpload = computed(() => store.project.icon?.kind === 'upload')
const isLucide = computed(() => store.project.icon?.kind === 'lucide')

const modes = computed(() => {
  const m: { value: StyleMode; label: string }[] = [
    { value: 'stamp', label: 'Gestempelt' },
    { value: 'emboss', label: 'Erhaben' },
    { value: 'flat', label: 'Flach' },
  ]
  if (isUpload.value) m.push({ value: 'original', label: 'Original' })
  return m
})

const mode = computed({
  get: () => s.value.mode,
  set: (v) => {
    if (!v) return
    store.project.style.mode = v as StyleMode
    // a raised look needs some depth to be visible at all
    if (v === 'emboss' && store.project.style.depth === 0) store.project.style.depth = 0.5
  },
})
const rotate = (d: number) => (store.project.style.rotation = (((s.value.rotation + d + 180) % 360) + 360) % 360 - 180)
const pct = (v: number) => `${Math.round(v * 100)} %`
</script>

<template>
  <section class="grid gap-5">
    <div class="flex items-center justify-between">
      <h3 class="text-sm font-semibold">Anpassen</h3>
      <Button variant="ghost" size="xs" @click="store.resetStyle()"><RotateCcw /> Zurücksetzen</Button>
    </div>

    <div class="grid gap-2">
      <span class="text-sm text-muted-foreground">Effekt</span>
      <ToggleGroup v-model="mode" type="single" variant="outline" class="w-full">
        <ToggleGroupItem v-for="m in modes" :key="m.value" :value="m.value" class="flex-1">{{ m.label }}</ToggleGroupItem>
      </ToggleGroup>
    </div>

    <div v-if="s.mode !== 'original'" class="grid gap-2">
      <span class="text-sm text-muted-foreground">Farbe</span>
      <ColorRow v-model="store.project.style.color" auto :auto-color="autoColor(store.project)" />
    </div>

    <div v-if="isUpload && s.mode !== 'original'" class="grid gap-2">
      <span class="text-sm text-muted-foreground">Form erkennen über</span>
      <ToggleGroup v-model="store.project.style.maskMode" type="single" variant="outline" class="w-full">
        <ToggleGroupItem value="alpha" class="flex-1">Transparenz</ToggleGroupItem>
        <ToggleGroupItem value="luminance" class="flex-1">Helligkeit (dunkel = Icon)</ToggleGroupItem>
      </ToggleGroup>
    </div>

    <div class="grid gap-5 sm:grid-cols-2">
      <SliderRow v-model="store.project.style.scale" label="Größe" :min="0.15" :max="2" :format="pct" />
      <SliderRow v-model="store.project.style.opacity" label="Deckkraft" :min="0.1" :max="1" :format="pct" />
      <SliderRow
        v-if="s.mode === 'stamp' || s.mode === 'emboss'"
        v-model="store.project.style.depth"
        label="Tiefe"
        :min="0"
        :max="1"
        :format="pct"
      />
      <SliderRow v-if="isLucide" v-model="store.project.style.strokeWidth" label="Linienstärke" :min="0.75" :max="3.5" :step="0.25" :format="(v) => v.toFixed(2)" />
      <SliderRow v-model="store.project.style.offsetX" label="Position X" :min="-1" :max="1" :format="pct" />
      <SliderRow v-model="store.project.style.offsetY" label="Position Y" :min="-1" :max="1" :format="pct" />
      <SliderRow v-model="store.project.style.rotation" label="Rotation" :min="-180" :max="180" :step="1" unit="°" />
    </div>

    <div class="flex flex-wrap gap-2">
      <Button variant="outline" size="sm" @click="rotate(-90)"><RotateCcw /> −90°</Button>
      <Button variant="outline" size="sm" @click="rotate(90)"><RotateCw /> +90°</Button>
      <Button
        :variant="s.flipX ? 'default' : 'outline'"
        size="sm"
        @click="store.project.style.flipX = !s.flipX"
      ><FlipHorizontal2 /> Horizontal spiegeln</Button>
      <Button
        :variant="s.flipY ? 'default' : 'outline'"
        size="sm"
        @click="store.project.style.flipY = !s.flipY"
      ><FlipVertical2 /> Vertikal spiegeln</Button>
    </div>
    <p class="text-xs text-muted-foreground">Tipp: Das Icon lässt sich in der Vorschau direkt mit der Maus verschieben.</p>
  </section>
</template>

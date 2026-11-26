<script setup lang="ts">
import { computed } from 'vue'
import { FlipHorizontal2, FlipVertical2, RotateCcw, RotateCw } from '@lucide/vue'
import ColorRow from '@/components/ColorRow.vue'
import Section from '@/components/Section.vue'
import SliderRow from '@/components/SliderRow.vue'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { t } from '@/i18n'
import { autoColor } from '@/render/renderSvg'
import { useProjectStore } from '@/stores/project'
import type { StyleMode } from '@/types'

const store = useProjectStore()
const s = computed(() => store.project.style)
const isUpload = computed(() => store.project.icon?.kind === 'upload')
const isLucide = computed(() => store.project.icon?.kind === 'lucide')

const modes = computed(() => {
  const m: { value: StyleMode; label: string }[] = [
    { value: 'stamp', label: t('style.stamp') },
    { value: 'emboss', label: t('style.emboss') },
    { value: 'flat', label: t('style.flat') },
  ]
  if (isUpload.value) m.push({ value: 'original', label: t('style.original') })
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
const rotate = (d: number) => (store.project.style.rotation = ((((s.value.rotation + d + 180) % 360) + 360) % 360) - 180)
const pct = (v: number) => `${Math.round(v * 100)} %`
</script>

<template>
  <div class="grid grid-cols-[minmax(0,1fr)] gap-8">
    <Section :title="t('style.effect')">
      <template #action>
        <Button variant="ghost" size="xs" @click="store.resetStyle()">{{ t('style.reset') }}</Button>
      </template>
      <ToggleGroup v-model="mode" type="single" variant="outline" class="w-full">
        <ToggleGroupItem v-for="m in modes" :key="m.value" :value="m.value" class="flex-1">{{ m.label }}</ToggleGroupItem>
      </ToggleGroup>
    </Section>

    <Section v-if="s.mode !== 'original'" :title="t('style.color')" :hint="s.color === 'auto' ? t('style.colorAutoHint') : undefined">
      <ColorRow v-model="store.project.style.color" auto :auto-color="autoColor(store.project)" />
    </Section>

    <Section v-if="isUpload && s.mode !== 'original'" :title="t('style.shape')" :hint="t('style.shapeHint')">
      <ToggleGroup v-model="store.project.style.maskMode" type="single" variant="outline" class="w-full">
        <ToggleGroupItem value="alpha" class="flex-1">{{ t('style.shapeAlpha') }}</ToggleGroupItem>
        <ToggleGroupItem value="luminance" class="flex-1">{{ t('style.shapeLuminance') }}</ToggleGroupItem>
      </ToggleGroup>
    </Section>

    <Section :title="t('style.adjust')" :hint="t('stage.dragHint')">
      <div class="grid gap-x-6 gap-y-5 sm:grid-cols-2">
        <SliderRow v-model="store.project.style.scale" :label="t('style.size')" :min="0.15" :max="2" :format="pct" />
        <SliderRow v-model="store.project.style.opacity" :label="t('style.opacity')" :min="0.1" :max="1" :format="pct" />
        <SliderRow
          v-if="s.mode === 'stamp' || s.mode === 'emboss'"
          v-model="store.project.style.depth"
          :label="t('style.depth')"
          :min="0"
          :max="1"
          :format="pct"
        />
        <SliderRow
          v-if="isLucide"
          v-model="store.project.style.strokeWidth"
          :label="t('style.stroke')"
          :min="0.75"
          :max="3.5"
          :step="0.25"
          :format="(v) => v.toFixed(2)"
        />
        <SliderRow v-model="store.project.style.offsetX" :label="t('style.x')" :min="-1" :max="1" :format="pct" />
        <SliderRow v-model="store.project.style.offsetY" :label="t('style.y')" :min="-1" :max="1" :format="pct" />
        <SliderRow v-model="store.project.style.rotation" :label="t('style.rotation')" :min="-180" :max="180" :step="1" unit="°" />
      </div>
      <div class="flex flex-wrap gap-2 pt-1">
        <Button variant="outline" size="sm" :aria-label="t('style.rotateLeft')" @click="rotate(-90)"><RotateCcw /> 90°</Button>
        <Button variant="outline" size="sm" :aria-label="t('style.rotateRight')" @click="rotate(90)"><RotateCw /> 90°</Button>
        <Button :variant="s.flipX ? 'default' : 'outline'" size="sm" :aria-pressed="s.flipX" @click="store.project.style.flipX = !s.flipX">
          <FlipHorizontal2 /> {{ t('style.flipX') }}
        </Button>
        <Button :variant="s.flipY ? 'default' : 'outline'" size="sm" :aria-pressed="s.flipY" @click="store.project.style.flipY = !s.flipY">
          <FlipVertical2 /> {{ t('style.flipY') }}
        </Button>
      </div>
    </Section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Slider } from '@/components/ui/slider'

const props = withDefaults(
  defineProps<{ label: string; min: number; max: number; step?: number; unit?: string; format?: (v: number) => string }>(),
  { step: 0.01, unit: '' },
)
const model = defineModel<number>({ required: true })
const arr = computed({
  get: () => [model.value],
  set: (v: number[] | undefined) => {
    if (v && typeof v[0] === 'number') model.value = v[0]
  },
})
const shown = computed(() => (props.format ? props.format(model.value) : `${Math.round(model.value)}${props.unit}`))
</script>

<template>
  <div class="grid gap-2.5">
    <div class="flex items-baseline justify-between text-[13px]">
      <span>{{ label }}</span>
      <span class="text-muted-foreground tabular-nums">{{ shown }}</span>
    </div>
    <Slider v-model="arr" :min="min" :max="max" :step="step" :aria-label="label" />
  </div>
</template>

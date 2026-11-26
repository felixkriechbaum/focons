<script setup lang="ts">
import { COLOR_PRESETS } from '@/templates'
import { cn } from '@/lib/utils'

defineProps<{ auto?: boolean; autoColor?: string }>()
const model = defineModel<string>({ required: true })

const pickerValue = (v: string) => (v.startsWith('#') ? v : '#888888')
</script>

<template>
  <div class="flex flex-wrap items-center gap-1.5">
    <button
      v-if="auto"
      type="button"
      :title="'Automatisch aus Ordnerfarbe'"
      :class="cn(
        'h-7 rounded-full border px-2.5 text-xs font-medium transition-shadow',
        model === 'auto' ? 'ring-2 ring-primary ring-offset-2 ring-offset-background' : 'hover:bg-accent',
      )"
      @click="model = 'auto'"
    >
      <span class="mr-1 inline-block size-2.5 rounded-full align-middle" :style="{ background: autoColor }" />Auto
    </button>
    <button
      v-for="c in COLOR_PRESETS"
      :key="c.value"
      type="button"
      :title="c.name"
      :aria-label="c.name"
      :class="cn(
        'size-7 rounded-full border border-black/10 transition-transform hover:scale-110',
        model.toLowerCase() === c.value ? 'ring-2 ring-primary ring-offset-2 ring-offset-background' : '',
      )"
      :style="{ background: c.value }"
      @click="model = c.value"
    />
    <label
      class="relative size-7 cursor-pointer overflow-hidden rounded-full border"
      title="Eigene Farbe"
      style="background: conic-gradient(red, yellow, lime, aqua, blue, magenta, red)"
    >
      <input
        type="color"
        class="absolute inset-0 size-full cursor-pointer opacity-0"
        :value="pickerValue(model)"
        @input="model = ($event.target as HTMLInputElement).value"
      />
    </label>
    <span v-if="model !== 'auto'" class="ml-1 font-mono text-xs text-muted-foreground">{{ model }}</span>
  </div>
</template>

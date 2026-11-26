<script setup lang="ts">
import { t, type MessageKey } from '@/i18n'
import { cn } from '@/lib/utils'
import { COLOR_PRESETS } from '@/templates'

defineProps<{ auto?: boolean; autoColor?: string }>()
const model = defineModel<string>({ required: true })

const pickerValue = (v: string) => (v.startsWith('#') ? v : '#888888')
const isPreset = (v: string) => COLOR_PRESETS.some((c) => c.value === v.toLowerCase())
const ring = 'ring-2 ring-foreground ring-offset-2 ring-offset-background'
</script>

<template>
  <div class="flex flex-wrap items-center gap-2" role="radiogroup">
    <button
      v-if="auto"
      type="button"
      role="radio"
      :aria-checked="model === 'auto'"
      :title="t('color.autoHint')"
      :class="cn('flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium', model === 'auto' ? ring : 'hover:bg-accent')"
      @click="model = 'auto'"
    >
      <span class="size-3 rounded-full" :style="{ background: autoColor }" />{{ t('color.auto') }}
    </button>
    <button
      v-for="c in COLOR_PRESETS"
      :key="c.value"
      type="button"
      role="radio"
      :aria-checked="model.toLowerCase() === c.value"
      :title="t(`color.${c.id}` as MessageKey)"
      :aria-label="t(`color.${c.id}` as MessageKey)"
      :class="cn('size-7 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)]', model.toLowerCase() === c.value && ring)"
      :style="{ background: c.value }"
      @click="model = c.value"
    />
    <label
      :class="cn('relative size-7 cursor-pointer overflow-hidden rounded-full', model !== 'auto' && !isPreset(model) && ring)"
      :title="t('color.custom')"
      :style="{
        background:
          model !== 'auto' && !isPreset(model) ? model : 'conic-gradient(#e62d42, #f6bf2e, #3a944a, #2190a4, #3584e4, #9141ac, #e62d42)',
      }"
    >
      <span class="sr-only">{{ t('color.custom') }}</span>
      <input
        type="color"
        class="absolute inset-0 size-full cursor-pointer opacity-0"
        :value="pickerValue(model)"
        @input="model = ($event.target as HTMLInputElement).value"
      />
    </label>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { renderSvg } from '@/render/renderSvg'
import { useProjectStore } from '@/stores/project'

const store = useProjectStore()
const SIZES = [16, 24, 32, 48, 64]

const svgs = computed(() =>
  SIZES.map((s) => ({ s, svg: renderSvg(store.project, store.assets, { size: s, idPrefix: `sp${s}` }) })),
)
const label = computed(() => store.project.name || 'Ordner')
const big = computed(() => renderSvg(store.project, store.assets, { size: 96, idPrefix: 'fm' }))
</script>

<template>
  <div class="grid gap-3 sm:grid-cols-2">
    <div
      v-for="theme in ['light', 'dark'] as const"
      :key="theme"
      :class="[
        'flex flex-col gap-4 rounded-xl border p-4',
        theme === 'light' ? 'bg-[#fafafa] text-[#2e3436]' : 'bg-[#242428] text-[#eeeeec]',
      ]"
    >
      <div class="flex flex-wrap items-end gap-3">
        <div v-for="x in svgs" :key="x.s" class="flex flex-col items-center gap-1">
          <div :style="{ width: x.s + 'px', height: x.s + 'px' }" v-html="x.svg" />
          <span class="text-[10px] opacity-50">{{ x.s }}</span>
        </div>
      </div>
      <div class="flex items-start gap-6">
        <div class="flex w-24 flex-col items-center gap-1">
          <div class="size-[72px] [&>svg]:size-full" v-html="big" />
          <span class="max-w-full truncate rounded px-1 text-sm">{{ label }}</span>
        </div>
        <div class="flex w-24 flex-col items-center gap-1 opacity-90">
          <div class="size-[72px] [&>svg]:size-full" v-html="big" />
          <span
            class="max-w-full truncate rounded px-1 text-sm text-white"
            :class="theme === 'light' ? 'bg-[#3584e4]' : 'bg-[#3584e4]'"
          >{{ label }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

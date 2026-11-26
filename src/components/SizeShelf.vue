<script setup lang="ts">
import { computed } from 'vue'
import { t } from '@/i18n'
import { renderSvg } from '@/render/renderSvg'
import { useProjectStore } from '@/stores/project'

const store = useProjectStore()
const SIZES = [16, 24, 32, 48, 64]

const icons = computed(() =>
  SIZES.map((s) => ({ s, svg: renderSvg(store.project, store.assets, { size: s, idPrefix: `shelf${s}` }) })),
)
</script>

<template>
  <!-- Real pixel sizes on a light and a dark file manager background, side by side. -->
  <div class="grid shrink-0 grid-cols-2 border-t" :aria-label="t('shelf.label')">
    <div
      v-for="theme in ['light', 'dark'] as const"
      :key="theme"
      :class="['flex items-end justify-center gap-5 px-4 pt-4 pb-3', theme === 'light' ? 'bg-[#fafafa] text-[#5e6670]' : 'bg-[#242428] text-[#a3a9b1]']"
    >
      <figure v-for="x in icons" :key="x.s" class="flex flex-col items-center gap-1.5">
        <div :style="{ width: x.s + 'px', height: x.s + 'px' }" v-html="x.svg" />
        <figcaption class="text-[11px]">{{ x.s }}</figcaption>
      </figure>
    </div>
  </div>
</template>

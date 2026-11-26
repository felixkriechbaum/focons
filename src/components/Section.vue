<script setup lang="ts">
defineProps<{ title: string; hint?: string }>()
</script>

<template>
  <section class="grid grid-cols-[minmax(0,1fr)] gap-3">
    <header class="flex items-baseline justify-between gap-3">
      <h2 class="text-sm font-semibold">{{ title }}</h2>
      <slot name="action" />
    </header>
    <p v-if="hint" class="-mt-1.5 text-[13px] leading-snug text-muted-foreground">{{ hint }}</p>
    <slot />
  </section>
</template>

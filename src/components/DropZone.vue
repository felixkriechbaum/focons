<script setup lang="ts">
import { ref } from 'vue'
import { Upload } from '@lucide/vue'

defineProps<{ accept: string; title: string; hint: string }>()
const emit = defineEmits<{ file: [File] }>()
const over = ref(false)
const input = ref<HTMLInputElement>()

function onDrop(e: DragEvent) {
  over.value = false
  const f = e.dataTransfer?.files?.[0]
  if (f) emit('file', f)
}
function onPick(e: Event) {
  const el = e.target as HTMLInputElement
  const f = el.files?.[0]
  if (f) emit('file', f)
  el.value = ''
}
</script>

<template>
  <button
    type="button"
    :class="[
      'flex w-full items-center gap-3 rounded-lg border border-dashed px-4 py-3.5 text-left transition-colors',
      over ? 'border-folder bg-accent' : 'hover:border-foreground/30 hover:bg-accent/60',
    ]"
    @click="input?.click()"
    @dragover.prevent="over = true"
    @dragleave="over = false"
    @drop.prevent="onDrop"
  >
    <Upload class="size-4 shrink-0 text-muted-foreground" />
    <span class="grid gap-0.5">
      <span class="text-sm font-medium">{{ title }}</span>
      <span class="text-xs text-muted-foreground">{{ hint }}</span>
    </span>
    <input ref="input" type="file" class="hidden" :accept="accept" @change="onPick" />
  </button>
</template>
